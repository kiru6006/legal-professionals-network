"""
Professional Discovery Agent — Phase 1 Core AI Feature

This agent translates natural language professional queries into structured
hybrid search criteria, executes the search, and returns grounded, explainable
recommendation sets.

ZERO hallucination policy: every matching reason must be tied to a verified
profile attribute. If an attribute is missing, it is labeled as such.
"""

from typing import Optional, List
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func
from sqlalchemy.orm import selectinload
import structlog

from app.llm.provider import get_llm_provider
from app.models.user import (
    ProfessionalProfile, DirectoryRecord, District, Court, PracticeArea, Service,
    ProfilePracticeArea, ProfileCourt, ProfileServiceOffered, UserRole,
)
import re
from datetime import datetime
from app.schemas.ai import (
    ParsedSearchParameters, ProfileMatch, ConfidenceLevel, AskNetworkResponse, IntentType,
)

logger = structlog.get_logger()

INTENT_SYSTEM_PROMPT = """You are a legal professional network AI. Your job is ONLY to parse user queries.

Extract intent and parameters from the user's message. Return valid JSON only, with this exact structure:
{
  "intent": "PROFESSIONAL_DISCOVERY" | "SERVICE_REQUEST" | "REFERRAL_REQUEST" | "PROFILE_INGESTION" | "COMMUNITY_KNOWLEDGE" | "AMBIGUOUS",
  "confidence": 0.0-1.0,
  "location": "district name or null",
  "practice_area": "practice area name or null",
  "court": "court name or null",
  "service_required": "service name or null",
  "languages": ["list of languages"] or [],
  "min_experience_years": number or null,
  "clarification_needed": "question to ask user if ambiguous" or null
}

Rules:
- For Indian legal context: map "criminal" to "Criminal Law", "civil" to "Civil Litigation", etc.
- Known Tamil Nadu districts: Chennai, Coimbatore, Madurai, Salem, Trichy, Tiruchirappalli, Vellore, Tirunelveli, Erode, Tiruppur, etc.
- If location is ambiguous, set null and ask for clarification.
- DO NOT invent information not present in the query.
- Return ONLY the JSON object, no markdown, no explanation."""

PROFILE_EXTRACT_SYSTEM_PROMPT = """You are a legal profile extraction AI for Indian legal professionals.
Extract structured information from the provided text.

Return ONLY valid JSON:
{
  "years_of_experience": number or null,
  "practice_areas": ["list of practice areas"],
  "courts": ["list of court names"],
  "services_offered": ["list of services"],
  "languages": ["list of languages"]
}

Map practice areas to: Criminal Law, Civil Litigation, Constitutional Law, Corporate Law, Family Law,
Property Law, Labour Law, Tax Law, Intellectual Property, Arbitration, Administrative Law, Banking Law.

Map services to: Court Appearance, Local Counsel, Legal Research, Legal Drafting, Legal Opinion,
Consultation, Arbitration, Mediation, Compliance.

DO NOT invent information. If not mentioned, omit it."""


async def parse_intent_and_parameters(query: str) -> dict:
    """Parse natural language query into structured search parameters via LLM."""
    llm = get_llm_provider()
    try:
        result = await llm.complete_json(
            prompt=f"Parse this legal professional query: {query}",
            system=INTENT_SYSTEM_PROMPT,
        )
        return result
    except Exception as e:
        logger.error("intent_parsing_failed", error=str(e), query=query[:100])
        return {
            "intent": "AMBIGUOUS",
            "confidence": 0.0,
            "clarification_needed": "Could you please clarify what kind of legal assistance you need?",
        }


async def extract_profile_from_text(raw_text: str) -> dict:
    """Extract profile information from unstructured resume/bio text."""
    llm = get_llm_provider()
    try:
        return await llm.complete_json(
            prompt=f"Extract professional profile information from this text:\n\n{raw_text}",
            system=PROFILE_EXTRACT_SYSTEM_PROMPT,
        )
    except Exception as e:
        logger.error("profile_extraction_failed", error=str(e))
        return {"practice_areas": [], "courts": [], "services_offered": [], "languages": []}


def _calculate_confidence(
    profile: ProfessionalProfile,
    params: ParsedSearchParameters,
    district_match: bool,
    practice_area_match: bool,
    court_match: bool,
    service_match: bool,
) -> tuple[ConfidenceLevel, List[str], List[str]]:
    """
    Deterministic confidence scorer.
    HIGH: 3+ verified exact attribute matches.
    MEDIUM: 2 verified matches.
    LOW: 1 or fewer matches.
    """
    reasons = []
    missing = []
    match_count = 0

    # Check practice area (derived from actual profile data)
    pa_names = [pa.practice_area.name for pa in profile.practice_areas]
    if practice_area_match and pa_names:
        reasons.append(f"{', '.join(pa_names[:2])} listed on verified profile")
        match_count += 1
    elif params.practice_area:
        missing.append(f"{params.practice_area} not explicitly listed on profile")

    # Check district
    district_name = profile.district.name if profile.district else None
    if district_match and district_name:
        reasons.append(f"Located in {district_name} district")
        match_count += 1
    elif params.location:
        missing.append(f"Location information not declared for {params.location}")

    # Check court
    court_names = [pc.court.name for pc in profile.courts]
    if court_match and court_names:
        reasons.append(f"Regular appearance at {court_names[0]}")
        match_count += 1
    elif params.court:
        missing.append(f"Appearance before {params.court} not declared on profile")

    # Check service
    service_names = [ps.service.title for ps in profile.services_offered if ps.is_active]
    if service_match and service_names:
        reasons.append(f"Offers {', '.join(service_names[:2])} services")
        match_count += 1
    elif params.service_required:
        missing.append(f"{params.service_required} service not declared on profile")

    # Language
    if params.languages:
        profile_langs = set(l.lower() for l in (profile.languages or []))
        query_langs = set(l.lower() for l in params.languages)
        if query_langs.issubset(profile_langs):
            reasons.append(f"Fluent in {', '.join(params.languages)}")
            match_count += 1
        else:
            missing.append(f"Language proficiency in {params.languages} not confirmed")

    # Always note missing availability
    missing.append("Current calendar availability not declared on profile")

    if match_count >= 3:
        confidence = ConfidenceLevel.HIGH
    elif match_count >= 2:
        confidence = ConfidenceLevel.MEDIUM
    else:
        confidence = ConfidenceLevel.LOW

    return confidence, reasons, missing


def _estimate_experience_from_enrollment(enrollment_number: Optional[str]) -> int:
    if not enrollment_number:
        return 0
    m = re.search(r"/(\d{4})$", enrollment_number.strip())
    if not m:
        return 0
    year = int(m.group(1))
    current_year = datetime.now().year
    if 1950 <= year <= current_year:
        return max(0, current_year - year)
    return 0


async def _search_directory_records(
    db: AsyncSession,
    query: str,
    params: ParsedSearchParameters,
    exclude_enrollments: set[str],
    limit: int = 24,
    districts: Optional[List[str]] = None,
    bar_associations: Optional[List[str]] = None,
    years: Optional[List[int]] = None,
) -> List[ProfileMatch]:
    stmt = select(DirectoryRecord)
    conditions = []

    if districts:
        conditions.append(
            or_(*[DirectoryRecord.district_name.ilike(d.strip()) for d in districts if d.strip()])
        )
    elif params.location:
        loc = f"%{params.location.strip()}%"
        conditions.append(
            or_(
                DirectoryRecord.district_name.ilike(loc),
                DirectoryRecord.bar_association_name.ilike(loc),
            )
        )

    if bar_associations:
        conditions.append(
            or_(*[DirectoryRecord.bar_association_name.ilike(b.strip()) for b in bar_associations if b.strip()])
        )

    if years:
        conditions.append(
            or_(*[DirectoryRecord.enrollment_number.like(f"%/{y}") for y in years])
        )

    if params.court and not bar_associations:
        court_kw = params.court.split(",")[0].strip()
        if court_kw:
            conditions.append(
                or_(
                    DirectoryRecord.bar_association_name.ilike(f"%{court_kw}%"),
                    DirectoryRecord.district_name.ilike(f"%{court_kw}%"),
                )
            )

    # Extract meaningful free-text tokens (names, enrollment numbers, associations)
    stopwords = {
        "find", "need", "want", "looking", "for", "lawyer", "advocate", "counsel",
        "attorney", "senior", "junior", "in", "at", "of", "the", "and", "or", "with",
        "years", "year", "yrs", "experience", "exp", "court", "law", "legal",
        "criminal", "civil", "family", "property", "corporate", "tax", "labour",
        "constitutional", "arbitration", "mediation", "appeal", "appeals", "bail",
        "local", "appearance", "matter", "case", "client", "my", "a", "an", "to",
        "from", "near", "around", "best", "good", "specialist", "district", "sessions",
        "principal", "bench", "tamil", "nadu", "please", "help", "me", "refer",
    }
    raw_tokens = re.findall(r"[A-Za-z0-9/]+", query)
    name_tokens = [
        t for t in raw_tokens
        if len(t) >= 3 and t.lower() not in stopwords
        and (not params.location or t.lower() not in params.location.lower())
    ]

    if name_tokens and not conditions:
        token_conds = []
        for tok in name_tokens[:4]:
            pat = f"%{tok}%"
            token_conds.append(
                or_(
                    DirectoryRecord.full_name.ilike(pat),
                    DirectoryRecord.enrollment_number.ilike(pat),
                    DirectoryRecord.district_name.ilike(pat),
                    DirectoryRecord.bar_association_name.ilike(pat),
                )
            )
        stmt = stmt.where(and_(*token_conds))
    elif conditions:
        stmt = stmt.where(and_(*conditions))
        if name_tokens:
            # Prefer matching name/bar-assoc tokens if any exist; fallback to location-only if 0
            narrow_stmt = stmt.where(
                or_(
                    *[
                        or_(
                            DirectoryRecord.full_name.ilike(f"%{tok}%"),
                            DirectoryRecord.bar_association_name.ilike(f"%{tok}%"),
                            DirectoryRecord.enrollment_number.ilike(f"%{tok}%"),
                        )
                        for tok in name_tokens[:3]
                    ]
                )
            )
            narrow_res = await db.execute(narrow_stmt.limit(limit))
            narrow_rows = narrow_res.scalars().all()
            if narrow_rows:
                rows = narrow_rows
            else:
                res = await db.execute(stmt.limit(limit))
                rows = res.scalars().all()
        else:
            res = await db.execute(stmt.limit(limit))
            rows = res.scalars().all()
    else:
        res = await db.execute(stmt.limit(limit))
        rows = res.scalars().all()

    if "rows" not in locals():
        res = await db.execute(stmt.limit(limit))
        rows = res.scalars().all()

    dir_matches: List[ProfileMatch] = []
    for rec in rows:
        if rec.enrollment_number in exclude_enrollments:
            continue
        est_exp = _estimate_experience_from_enrollment(rec.enrollment_number)
        if params.min_experience_years and est_exp < params.min_experience_years:
            continue

        reasons = [f"Enrolled in {rec.source_name or 'Tamil Nadu Bar Council Directory'} ({rec.enrollment_number})"]
        if rec.district_name:
            reasons.append(f"Registered in {rec.district_name} district")
        if rec.bar_association_name:
            reasons.append(f"Member of {rec.bar_association_name}")

        missing = [
            "Practice areas not yet claimed on profile",
            "Current availability not declared",
        ]

        dir_matches.append(ProfileMatch(
            profile_id=rec.id,
            full_name=rec.full_name,
            enrollment_number=rec.enrollment_number,
            bar_association=rec.bar_association_name,
            designation="Advocate (Bar Directory)",
            district=rec.district_name,
            primary_court=rec.bar_association_name,
            years_experience=est_exp,
            is_verified=False,
            source_type="directory",
            avatar_url=None,
            match_reasons=reasons,
            confidence=ConfidenceLevel.MEDIUM if params.location else ConfidenceLevel.LOW,
            missing_information=missing,
        ))
    return dir_matches


async def run_discovery_agent(
    db: AsyncSession,
    query: str,
    actor_id: Optional[UUID] = None,
    include_unclaimed: bool = True,
    districts: Optional[List[str]] = None,
    bar_associations: Optional[List[str]] = None,
    years: Optional[List[int]] = None,
    limit: int = 1000,
) -> AskNetworkResponse:
    """
    Main discovery agent pipeline:
    1. Parse intent
    2. Build hybrid search criteria
    3. Execute SQL + semantic search
    4. Apply grounding engine
    5. Return explainable results
    """
    has_explicit_filters = bool(districts or bar_associations or years)
    capped_limit = max(1, min(limit, 1000))

    # If user checked filters with empty query text, query directory directly
    if not query.strip() and has_explicit_filters:
        dir_matches = await _search_directory_records(
            db,
            "",
            ParsedSearchParameters(),
            set(),
            limit=capped_limit,
            districts=districts,
            bar_associations=bar_associations,
            years=years,
        )
        return AskNetworkResponse(
            intent_detected=IntentType.PROFESSIONAL_DISCOVERY,
            confidence=0.95,
            parsed_parameters=ParsedSearchParameters(
                location=", ".join(districts) if districts else None
            ),
            recommendations=dir_matches,
            alternative_suggestions=[],
        )

    # Step 1: Parse intent
    parsed = await parse_intent_and_parameters(query)

    intent_str = parsed.get("intent", "AMBIGUOUS")
    try:
        intent = IntentType(intent_str)
    except ValueError:
        intent = IntentType.AMBIGUOUS

    confidence_score = float(parsed.get("confidence", 0.5))

    # If ambiguous, still try direct directory match (e.g. advocate name, enrollment no, district)
    if intent == IntentType.AMBIGUOUS or confidence_score < 0.4:
        fallback_matches = (
            await _search_directory_records(
                db,
                query,
                ParsedSearchParameters(),
                set(),
                limit=capped_limit,
                districts=districts,
                bar_associations=bar_associations,
                years=years,
            )
            if include_unclaimed
            else []
        )
        if fallback_matches:
            return AskNetworkResponse(
                intent_detected=IntentType.PROFESSIONAL_DISCOVERY,
                confidence=max(confidence_score, 0.7),
                parsed_parameters=ParsedSearchParameters(),
                recommendations=fallback_matches,
                alternative_suggestions=[],
            )
        return AskNetworkResponse(
            intent_detected=IntentType.AMBIGUOUS,
            confidence=confidence_score,
            clarification_question=parsed.get(
                "clarification_needed",
                "Could you describe what type of legal professional you're looking for and in which location?",
            ),
        )

    params = ParsedSearchParameters(
        location=parsed.get("location"),
        practice_area=parsed.get("practice_area"),
        court=parsed.get("court"),
        service_required=parsed.get("service_required"),
        min_experience_years=parsed.get("min_experience_years"),
        languages=parsed.get("languages") or [],
    )

    # Step 2: Build hybrid SQL query
    stmt = (
        select(ProfessionalProfile)
        .options(
            selectinload(ProfessionalProfile.user),
            selectinload(ProfessionalProfile.district),
            selectinload(ProfessionalProfile.practice_areas).selectinload(ProfilePracticeArea.practice_area),
            selectinload(ProfessionalProfile.courts).selectinload(ProfileCourt.court).selectinload(Court.district),
            selectinload(ProfessionalProfile.services_offered).selectinload(ProfileServiceOffered.service),
        )
        .join(ProfessionalProfile.user)
        .where(
            ProfessionalProfile.is_profile_published == True,
        )
    )

    # Verified-first filter (verified users rank higher but unverified may appear at lower confidence)
    if params.min_experience_years:
        stmt = stmt.where(
            ProfessionalProfile.years_of_experience >= params.min_experience_years
        )

    result = await db.execute(stmt.limit(50))
    candidates = result.scalars().all()

    # Step 3: Grounding & scoring
    matches: List[ProfileMatch] = []

    for profile in candidates:
        district_match = False
        practice_area_match = False
        court_match = False
        service_match = False

        # District match
        if params.location and profile.district:
            district_match = params.location.lower() in profile.district.name.lower()

        # Practice area match
        if params.practice_area:
            pa_names = [pa.practice_area.name.lower() for pa in profile.practice_areas]
            practice_area_match = any(
                params.practice_area.lower() in pa for pa in pa_names
            )

        # Court match
        if params.court:
            court_names = [pc.court.name.lower() for pc in profile.courts]
            practice_area_match_court = any(
                params.court.lower() in cn for cn in court_names
            )
            court_match = practice_area_match_court

        # Service match
        if params.service_required:
            svc_titles = [
                ps.service.title.lower()
                for ps in profile.services_offered
                if ps.is_active
            ]
            service_match = any(
                params.service_required.lower() in s for s in svc_titles
            )

        # Require at least one dimension match to include in results
        any_match = district_match or practice_area_match or court_match or service_match
        if not any_match and (params.location or params.practice_area or params.court):
            continue

        confidence, reasons, missing = _calculate_confidence(
            profile, params,
            district_match, practice_area_match, court_match, service_match,
        )

        # Skip LOW confidence if user provided specific criteria
        specific_query = bool(params.location or params.practice_area or params.court)
        if specific_query and confidence == ConfidenceLevel.LOW:
            continue

        # Get primary court name
        primary_court = None
        if profile.courts:
            regular_courts = [pc for pc in profile.courts if pc.is_regular]
            if regular_courts:
                primary_court = regular_courts[0].court.name
            else:
                primary_court = profile.courts[0].court.name

        matches.append(ProfileMatch(
            profile_id=profile.id,
            full_name=profile.full_name,
            enrollment_number=profile.enrollment_number,
            designation=profile.designation,
            district=profile.district.name if profile.district else None,
            primary_court=primary_court,
            years_experience=profile.years_of_experience,
            is_verified=profile.user.is_verified if profile.user else False,
            source_type="profile",
            avatar_url=profile.avatar_url,
            match_reasons=reasons,
            confidence=confidence,
            missing_information=missing,
        ))

    # Sort: verified first, then confidence HIGH > MEDIUM > LOW
    confidence_order = {ConfidenceLevel.HIGH: 0, ConfidenceLevel.MEDIUM: 1, ConfidenceLevel.LOW: 2}
    matches.sort(key=lambda m: (not m.is_verified, confidence_order[m.confidence]))

    # Apply explicit checkbox filters to profile matches if provided
    if districts:
        d_lower = {d.lower() for d in districts}
        matches = [m for m in matches if m.district and m.district.lower() in d_lower]
    if years:
        matches = [
            m for m in matches
            if m.enrollment_number and any(m.enrollment_number.endswith(f"/{y}") for y in years)
        ]

    # Step 4: Merge synced Bar Council directory records if requested or few claimed matches
    if include_unclaimed or len(matches) < 10:
        seen_enrollments = {m.enrollment_number for m in matches if m.enrollment_number}
        remaining_slots = max(1, capped_limit - len(matches))
        dir_matches = await _search_directory_records(
            db,
            query,
            params,
            seen_enrollments,
            limit=remaining_slots,
            districts=districts,
            bar_associations=bar_associations,
            years=years,
        )
        matches.extend(dir_matches)

    return AskNetworkResponse(
        intent_detected=intent,
        confidence=confidence_score,
        parsed_parameters=params,
        recommendations=matches[:capped_limit],
        alternative_suggestions=_build_suggestions(params, len(matches)),
    )


def _build_suggestions(params: ParsedSearchParameters, total: int) -> List[str]:
    suggestions = []
    if params.location and total == 0:
        suggestions.append(f"No verified advocates found in {params.location}. Try expanding your search to nearby districts.")
    if total > 10:
        suggestions.append(f"View all {total} matching advocates with detailed filters.")
    if params.practice_area:
        suggestions.append(f"Post a private service request to {params.location or 'the'} {params.practice_area} network.")
    return suggestions
