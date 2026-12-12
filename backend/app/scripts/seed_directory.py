"""
Seed Script: Tamil Nadu Advocate Directory + Platform Taxonomy

Populates:
1. Districts (38 Tamil Nadu districts + Pondicherry)
2. Courts (major courts per district)
3. Practice Areas (standard legal taxonomy)
4. Services (professional services)
5. Sample directory records (when real CSV data is unavailable, uses Faker)

Run with:  python -m app.scripts.seed_directory
"""

import asyncio
import csv
import json
import os
import re
from pathlib import Path
from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import AsyncSessionLocal, engine, Base
from app.models.user import (
    District, Court, PracticeArea, Service, DirectoryRecord, RecordStatus,
    User, ProfessionalProfile, ProfilePracticeArea, ProfileCourt, ProfileServiceOffered, UserRole,
)


DISTRICTS = [
    "Chennai", "Coimbatore", "Madurai", "Salem", "Tiruchirappalli",
    "Tirunelveli", "Vellore", "Erode", "Tiruppur", "Thoothukudi",
    "Kancheepuram", "Namakkal", "Dindigul", "Cuddalore", "Nagapattinam",
    "Villupuram", "Thanjavur", "Pudukkottai", "Ramanathapuram", "Sivaganga",
    "Virudhunagar", "Krishnagiri", "Dharmapuri", "The Nilgiris",
    "Perambalur", "Ariyalur", "Karur", "Thiruvarur", "Nilgiris",
    "Tiruvannamalai", "Ranipet", "Chengalpattu", "Kallakurichi",
    "Tenkasi", "Mayiladuthurai", "Tirupattur",
]

COURTS_DATA = [
    # (name, court_type, district_name)
    ("Madras High Court", "High Court", None),
    ("Principal District Court, Chennai", "District", "Chennai"),
    ("Principal Sessions Court, Chennai", "Sessions", "Chennai"),
    ("City Civil Court, Chennai", "Civil", "Chennai"),
    ("Principal District Court, Coimbatore", "District", "Coimbatore"),
    ("Principal Sessions Court, Coimbatore", "Sessions", "Coimbatore"),
    ("Principal District Court, Madurai", "District", "Madurai"),
    ("Principal Sessions Court, Madurai", "Sessions", "Madurai"),
    ("Madurai Bench of Madras High Court", "High Court Bench", "Madurai"),
    ("Principal District Court, Salem", "District", "Salem"),
    ("Principal Sessions Court, Salem", "Sessions", "Salem"),
    ("Principal District Court, Tiruchirappalli", "District", "Tiruchirappalli"),
    ("Principal Sessions Court, Tiruchirappalli", "Sessions", "Tiruchirappalli"),
    ("Principal District Court, Tirunelveli", "District", "Tirunelveli"),
    ("Principal Sessions Court, Tirunelveli", "Sessions", "Tirunelveli"),
    ("Principal District Court, Vellore", "District", "Vellore"),
    ("Principal Sessions Court, Vellore", "Sessions", "Vellore"),
    ("Principal District Court, Erode", "District", "Erode"),
    ("Principal District Court, Tiruppur", "District", "Tiruppur"),
    ("National Consumer Disputes Redressal Commission, Tamil Nadu", "Tribunal", "Chennai"),
    ("Income Tax Appellate Tribunal, Chennai", "Tribunal", "Chennai"),
    ("National Company Law Tribunal, Chennai", "Tribunal", "Chennai"),
]

PRACTICE_AREAS = [
    ("criminal-law", "Criminal Law", "Trial, appeals, bail, FIR matters, POCSO, NDPS"),
    ("civil-litigation", "Civil Litigation", "Suits, injunctions, decree execution, appeals"),
    ("constitutional-law", "Constitutional Law", "Fundamental rights, writ petitions, PILs"),
    ("corporate-law", "Corporate Law", "Companies Act, M&A, governance, compliance"),
    ("family-law", "Family Law", "Divorce, custody, maintenance, domestic violence"),
    ("property-law", "Property Law", "Real estate disputes, land acquisition, revenue matters"),
    ("labour-law", "Labour Law", "Industrial disputes, ESIC, PF, employment law"),
    ("tax-law", "Tax Law", "Direct and indirect taxation, GST, customs, income tax"),
    ("intellectual-property", "Intellectual Property", "Patents, trademarks, copyrights, designs"),
    ("arbitration", "Arbitration", "Domestic and international commercial arbitration"),
    ("administrative-law", "Administrative Law", "Service matters, government disputes"),
    ("banking-law", "Banking Law", "DRT, SARFAESI, NPA recovery, banking disputes"),
    ("motor-accident-claims", "Motor Accident Claims", "MACT tribunals, insurance claims"),
    ("consumer-law", "Consumer Law", "Consumer disputes, product liability"),
    ("immigration-law", "Immigration Law", "Visa, OCI, citizenship matters"),
    ("environmental-law", "Environmental Law", "NGT, pollution matters, forest rights"),
    ("mediation", "Mediation", "Court-annexed and commercial mediation"),
]

SERVICES = [
    ("court-appearance", "Court Appearance", "Litigation"),
    ("local-counsel", "Local Counsel", "Litigation"),
    ("legal-research", "Legal Research", "Advisory"),
    ("legal-drafting", "Legal Drafting", "Advisory"),
    ("legal-opinion", "Legal Opinion", "Advisory"),
    ("consultation", "Consultation", "Advisory"),
    ("arbitration-service", "Arbitration", "Dispute Resolution"),
    ("mediation-service", "Mediation", "Dispute Resolution"),
    ("compliance", "Compliance Advisory", "Corporate"),
    ("due-diligence", "Due Diligence", "Corporate"),
    ("document-review", "Document Review", "Advisory"),
    ("notary", "Notary / Oath Commissioner", "Attestation"),
]

SAMPLE_ADVOCATES = [
    ("TN/01001/2010", "S. Ramanathan", "M", "Salem Bar Association", "Salem"),
    ("TN/01002/2012", "P. Meenakshi", "F", "Madurai Bar Association", "Madurai"),
    ("TN/01003/2008", "K. Venkatesh", "M", "Madras Bar Association", "Chennai"),
    ("TN/01004/2015", "R. Kavitha", "F", "Coimbatore Bar Association", "Coimbatore"),
    ("TN/01005/2005", "M. Sundaresan", "M", "Salem Bar Association", "Salem"),
    ("TN/01006/2018", "A. Priya", "F", "Vellore Bar Association", "Vellore"),
    ("TN/01007/2011", "B. Krishnaswamy", "M", "Tiruchirappalli Bar Association", "Tiruchirappalli"),
    ("TN/01008/2009", "S. Lakshmi", "F", "Madras Bar Association", "Chennai"),
    ("TN/01009/2013", "V. Arumugam", "M", "Erode Bar Association", "Erode"),
    ("TN/01010/2016", "T. Selvi", "F", "Tirunelveli Bar Association", "Tirunelveli"),
    ("TN/01011/2003", "N. Balasubramanian", "M", "Madras Bar Association", "Chennai"),
    ("TN/01012/2019", "G. Nithya", "F", "Coimbatore Bar Association", "Coimbatore"),
    ("TN/01013/2007", "C. Murugesan", "M", "Madurai Bar Association", "Madurai"),
    ("TN/01014/2014", "D. Jayalakshmi", "F", "Salem Bar Association", "Salem"),
    ("TN/01015/2006", "E. Senthilkumar", "M", "Tiruppur Bar Association", "Tiruppur"),
    ("TN/01016/2020", "F. Saranya", "F", "Namakkal Bar Association", "Namakkal"),
    ("TN/01017/2004", "H. Natarajan", "M", "Madras Bar Association", "Chennai"),
    ("TN/01018/2017", "I. Malarvizhi", "F", "Thanjavur Bar Association", "Thanjavur"),
    ("TN/01019/2002", "J. Palaniswamy", "M", "Dindigul Bar Association", "Dindigul"),
    ("TN/01020/2021", "L. Suganya", "F", "Madurai Bar Association", "Madurai"),
]


async def seed_districts(db: AsyncSession) -> dict[str, District]:
    district_map = {}
    from sqlalchemy import select
    for name in DISTRICTS:
        result = await db.execute(select(District).where(District.name == name))
        existing = result.scalar_one_or_none()
        if not existing:
            d = District(name=name, state="Tamil Nadu", is_active=True)
            db.add(d)
            await db.flush()
            district_map[name] = d
        else:
            district_map[name] = existing
    print(f"✓ Seeded {len(DISTRICTS)} districts")
    return district_map


async def seed_courts(db: AsyncSession, district_map: dict) -> None:
    from sqlalchemy import select
    for name, court_type, district_name in COURTS_DATA:
        result = await db.execute(select(Court).where(Court.name == name))
        if not result.scalar_one_or_none():
            district = district_map.get(district_name) if district_name else None
            c = Court(
                name=name,
                court_type=court_type,
                district_id=district.id if district else None,
            )
            db.add(c)
    await db.flush()
    print(f"✓ Seeded {len(COURTS_DATA)} courts")


async def seed_practice_areas(db: AsyncSession) -> None:
    from sqlalchemy import select
    for slug, name, description in PRACTICE_AREAS:
        result = await db.execute(select(PracticeArea).where(PracticeArea.slug == slug))
        if not result.scalar_one_or_none():
            db.add(PracticeArea(slug=slug, name=name, description=description))
    await db.flush()
    print(f"✓ Seeded {len(PRACTICE_AREAS)} practice areas")


async def seed_services(db: AsyncSession) -> None:
    from sqlalchemy import select
    for slug, title, category in SERVICES:
        result = await db.execute(select(Service).where(Service.slug == slug))
        if not result.scalar_one_or_none():
            db.add(Service(slug=slug, title=title, category=category))
    await db.flush()
    print(f"✓ Seeded {len(SERVICES)} services")


async def seed_directory_records(db: AsyncSession, data_path: Optional[str] = None) -> None:
    records = []

    resolved_path: Optional[Path] = None
    if data_path and Path(data_path).exists():
        resolved_path = Path(data_path)
    else:
        default_json = Path(__file__).resolve().parents[3] / "docs" / "tn_advocates.json"
        if default_json.exists():
            resolved_path = default_json

    if resolved_path and resolved_path.suffix.lower() == ".json":
        print(f"Loading directory records from JSON: {resolved_path}")
        with open(resolved_path, encoding="utf-8") as f:
            raw_items = json.load(f)
        for row in raw_items:
            enrollment = (row.get("enrollment_number") or "").strip()
            name = re.sub(r"^Adv\.?\s+", "", (row.get("full_name") or "").strip(), flags=re.IGNORECASE)
            if not enrollment or not name:
                continue
            records.append((
                enrollment,
                name,
                (row.get("gender") or "").strip(),
                (row.get("bar_association_name") or row.get("bar_association") or "").strip(),
                (row.get("district_name") or row.get("district") or "").strip(),
                (row.get("source_name") or "Tamil Nadu Advocate Directory 2024").strip(),
            ))
    elif resolved_path and resolved_path.suffix.lower() == ".csv":
        print(f"Loading directory records from CSV: {resolved_path}")
        with open(resolved_path, newline="", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                enrollment = (row.get("enrollment_number") or "").strip()
                name = re.sub(r"^Adv\.?\s+", "", (row.get("full_name") or "").strip(), flags=re.IGNORECASE)
                if not enrollment or not name:
                    continue
                records.append((
                    enrollment,
                    name,
                    (row.get("gender") or "").strip(),
                    (row.get("bar_association_name") or row.get("bar_association") or "").strip(),
                    (row.get("district_name") or row.get("district") or "").strip(),
                    (row.get("source_name") or "Tamil Nadu Advocate Directory 2024").strip(),
                ))
    else:
        records = [
            (e, n, g, b, d, "Tamil Nadu Advocate Directory 2024")
            for e, n, g, b, d in SAMPLE_ADVOCATES
        ]

    # Pre-load existing enrollment numbers for fast bulk deduplication (case/space insensitive)
    existing_res = await db.execute(select(DirectoryRecord.enrollment_number))
    existing_enrollments = {
        (e or "").strip().upper().replace(" ", "") for e in existing_res.scalars().all()
    }

    # Auto-add any new district names from imported data
    existing_dist_res = await db.execute(select(District.name))
    existing_districts = {d.lower() for d in existing_dist_res.scalars().all()}
    new_districts = []
    for _, _, _, _, district, _ in records:
        if district and district.lower() not in existing_districts:
            existing_districts.add(district.lower())
            new_districts.append(District(name=district, state="Tamil Nadu", is_active=True))
    if new_districts:
        db.add_all(new_districts)
        await db.flush()
        print(f"✓ Auto-added {len(new_districts)} additional districts from dataset")

    batch: list[DirectoryRecord] = []
    inserted = 0
    for enrollment, name, gender, bar_assoc, district, source_name in records:
        norm_en = enrollment.strip().upper().replace(" ", "")
        if norm_en in existing_enrollments:
            continue
        existing_enrollments.add(norm_en)
        batch.append(DirectoryRecord(
            enrollment_number=enrollment,
            full_name=name,
            gender=gender or None,
            bar_association_name=bar_assoc or None,
            district_name=district or "Tamil Nadu",
            source_name=source_name,
            record_status=RecordStatus.UNCLAIMED,
            source_provenance={"source": source_name, "import_version": "1.0"},
        ))
        inserted += 1

        if len(batch) >= 2000:
            db.add_all(batch)
            await db.flush()
            batch.clear()
            print(f"  → {inserted} records inserted so far...", flush=True)

    if batch:
        db.add_all(batch)
        await db.flush()

    print(f"✓ Seeded {inserted} directory records (total in DB: {len(existing_enrollments)})")


async def seed_sample_published_profiles(db: AsyncSession, district_map: dict):
    # Check if sample profile already exists
    existing = await db.execute(select(User).where(User.email == "ramanathan.salem@legalnet.in"))
    if existing.scalar_one_or_none():
        return

    # Fetch taxonomy references
    pa_res = await db.execute(select(PracticeArea))
    pa_map = {pa.slug: pa for pa in pa_res.scalars().all()}

    court_res = await db.execute(select(Court))
    court_map = {c.name: c for c in court_res.scalars().all()}

    svc_res = await db.execute(select(Service))
    svc_map = {s.slug: s for s in svc_res.scalars().all()}

    # 1. Adv. S. Ramanathan (Salem Criminal Lawyer)
    u1 = User(
        email="ramanathan.salem@legalnet.in",
        password_hash="$2b$12$e8kPqZ9X5V9L3y8t0zK8.uF1iR3rZ5P9l7u0y2x4v6b8n0m", # dummy bcrypt
        role=UserRole.ADVOCATE_VERIFIED,
        is_verified=True,
    )
    db.add(u1)
    await db.flush()

    salem_district = district_map.get("Salem")
    p1 = ProfessionalProfile(
        user_id=u1.id,
        full_name="S. Ramanathan",
        enrollment_number="TN/01001/2010",
        designation="Advocate",
        years_of_experience=14,
        district_id=salem_district.id if salem_district else None,
        headline="Senior Criminal Defense Advocate, Salem",
        bio="Practicing trial and appellate advocate before the Principal Sessions Court, Salem and Madras High Court with 14 years of defense experience.",
        phone_number="+91 94431 82910",
        languages=["Tamil", "English"],
        is_profile_published=True,
    )
    db.add(p1)
    await db.flush()

    if "criminal-law" in pa_map:
        db.add(ProfilePracticeArea(profile_id=p1.id, practice_area_id=pa_map["criminal-law"].id, is_primary=True, years_focused=14))
    if "Principal Sessions Court, Salem" in court_map:
        db.add(ProfileCourt(profile_id=p1.id, court_id=court_map["Principal Sessions Court, Salem"].id, is_regular=True))
    if "court-appearance" in svc_map:
        db.add(ProfileServiceOffered(profile_id=p1.id, service_id=svc_map["court-appearance"].id, is_active=True))
    if "local-counsel" in svc_map:
        db.add(ProfileServiceOffered(profile_id=p1.id, service_id=svc_map["local-counsel"].id, is_active=True))

    # 2. Adv. P. Meenakshi (Madurai Civil & High Court Lawyer)
    u2 = User(
        email="meenakshi.madurai@legalnet.in",
        password_hash="$2b$12$e8kPqZ9X5V9L3y8t0zK8.uF1iR3rZ5P9l7u0y2x4v6b8n0m",
        role=UserRole.ADVOCATE_VERIFIED,
        is_verified=True,
    )
    db.add(u2)
    await db.flush()

    madurai_district = district_map.get("Madurai")
    p2 = ProfessionalProfile(
        user_id=u2.id,
        full_name="P. Meenakshi",
        enrollment_number="TN/01002/2012",
        designation="Advocate",
        years_of_experience=12,
        district_id=madurai_district.id if madurai_district else None,
        headline="Civil Litigation & Appellate Counsel, Madurai Bench",
        bio="Specializing in civil appeals, writ petitions, and land disputes before the Madurai Bench of Madras High Court.",
        phone_number="+91 98421 54321",
        languages=["Tamil", "English"],
        is_profile_published=True,
    )
    db.add(p2)
    await db.flush()

    if "civil-litigation" in pa_map:
        db.add(ProfilePracticeArea(profile_id=p2.id, practice_area_id=pa_map["civil-litigation"].id, is_primary=True, years_focused=12))
    if "constitutional-law" in pa_map:
        db.add(ProfilePracticeArea(profile_id=p2.id, practice_area_id=pa_map["constitutional-law"].id, is_primary=False, years_focused=8))
    if "Madurai Bench of Madras High Court" in court_map:
        db.add(ProfileCourt(profile_id=p2.id, court_id=court_map["Madurai Bench of Madras High Court"].id, is_regular=True))
    if "court-appearance" in svc_map:
        db.add(ProfileServiceOffered(profile_id=p2.id, service_id=svc_map["court-appearance"].id, is_active=True))

    await db.flush()
    print("✓ Seeded sample published verified advocate profiles")


async def run_seed(csv_path: Optional[str] = None):
    print("🌱 Starting Legal Professionals Network seed process...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("✓ Tables initialized.")

    async with AsyncSessionLocal() as db:
        try:
            district_map = await seed_districts(db)
            await seed_courts(db, district_map)
            await seed_practice_areas(db)
            await seed_services(db)
            await seed_directory_records(db, csv_path)
            await seed_sample_published_profiles(db, district_map)
            await db.commit()
            print("✅ Seed completed successfully!")
        except Exception as e:
            await db.rollback()
            print(f"❌ Seed failed: {e}")
            raise


if __name__ == "__main__":
    import sys
    csv_file = sys.argv[1] if len(sys.argv) > 1 else None
    asyncio.run(run_seed(csv_file))
