import React, { useEffect, useState } from 'react'
import {
  Sparkles,
  Scale,
  Briefcase,
  MapPin,
  Loader2,
  User,
  MessageSquare,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { AdvocateProfileModal, AdvocatePopupInput } from '@/components/profile/AdvocateProfileModal'
import legalTaxonomy from '@/data/legalTaxonomy.json'
import { api } from '@/lib/api'
import { cleanAdvocateName } from '@/lib/utils'

export const ServicesPage: React.FC = () => {
  const [selectedServiceType, setSelectedServiceType] = useState(legalTaxonomy.service_types[0].id)
  const [selectedPracticeArea, setSelectedPracticeArea] = useState(legalTaxonomy.practice_areas[0].id)
  const [selectedCaseType, setSelectedCaseType] = useState('')
  const [selectedForumCategory, setSelectedForumCategory] = useState(legalTaxonomy.courts_and_forums[1].id)
  const [selectedForum, setSelectedForum] = useState('')
  const [selectedDesignation, setSelectedDesignation] = useState(legalTaxonomy.designations[0].id)
  const [selectedCaseStage, setSelectedCaseStage] = useState(legalTaxonomy.case_stages[1].id)
  const [selectedClientType, setSelectedClientType] = useState(legalTaxonomy.client_types[0].id)
  const [selectedConsultMode, setSelectedConsultMode] = useState(legalTaxonomy.consultation_modes[0].id)
  const [districtInput, setDistrictInput] = useState('')
  const [naturalNeed, setNaturalNeed] = useState('')

  const [loadingMatch, setLoadingMatch] = useState(false)
  const [matchedResults, setMatchedResults] = useState<any[] | null>(null)
  const [viewingProfile, setViewingProfile] = useState<AdvocatePopupInput | null>(null)

  const [serviceRequests, setServiceRequests] = useState([
    {
      id: 'sr1',
      advocate: 'Sanjay Kumar',
      service: 'Litigation & Court Representation',
      details: 'Criminal matter in Salem Sessions Court (Bail & trial argument)',
      date: 'Monday, 15 December',
      status: 'awaiting',
    },
    {
      id: 'sr2',
      advocate: 'Priya Sharma (referred by Ramesh)',
      service: 'Legal Consultation & Written Opinion',
      details: 'Constitutional law precedents on electronic record admissibility',
      date: 'Within 5 business days',
      status: 'awaiting',
    },
  ])

  const activePracticeArea =
    legalTaxonomy.practice_areas.find((p) => p.id === selectedPracticeArea) ||
    legalTaxonomy.practice_areas[0]

  const activeForumGroup =
    legalTaxonomy.courts_and_forums.find((c) => c.id === selectedForumCategory) ||
    legalTaxonomy.courts_and_forums[0]

  const fetchServiceMatches = async (showSpinner = true) => {
    if (showSpinner) setLoadingMatch(true)
    try {
      const svcName =
        legalTaxonomy.service_types.find((s) => s.id === selectedServiceType)?.name || ''
      const queryParts = [
        naturalNeed.trim(),
        activePracticeArea.name,
        selectedCaseType,
        selectedForum,
        svcName,
        districtInput.trim(),
      ].filter(Boolean)

      const res = await api.post('/ai/ask-network', {
        query: queryParts.join(' '),
        include_unclaimed: true,
        limit: 1000,
        districts: districtInput.trim() ? [districtInput.trim()] : undefined,
      })

      const recs = res.data.recommendations || []
      if (recs.length > 0) {
        setMatchedResults(recs)
      } else {
        const dirRes = await api.get('/directory', {
          params: {
            limit: 1000,
            district: districtInput.trim() || undefined,
          },
        })
        setMatchedResults(
          (dirRes.data || []).map((r: any) => ({
            profile_id: r.id,
            full_name: r.full_name,
            enrollment_number: r.enrollment_number,
            district: r.district_name || r.district,
            bar_association: r.bar_association_name,
            primary_court: r.bar_association_name,
            is_verified: Boolean(r.is_claimed),
            match_reasons: [`Registered in ${r.district_name || 'Tamil Nadu'} (${r.enrollment_number})`],
          }))
        )
      }
    } catch (err) {
      console.error('Service matching failed', err)
      setMatchedResults([])
    } finally {
      setLoadingMatch(false)
    }
  }

  useEffect(() => {
    fetchServiceMatches(true)
  }, [selectedServiceType, selectedPracticeArea])

  const handleFindMatches = async (e: React.FormEvent) => {
    e.preventDefault()
    await fetchServiceMatches(true)
  }

  const handleAction = (id: string, action: 'accepted' | 'declined') => {
    setServiceRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status: action } : req))
    )
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="border-b border-[#DADCE0] pb-5">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C70234] bg-[#FCE8EF] px-2 py-0.5 rounded border border-[#C70234]/20">
            SERVICES · INDIA LEGAL TAXONOMY v{legalTaxonomy.version}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-editorial text-[#202124] font-normal tracking-tight">
          Legal <span className="italic font-serif text-[#C70234]">Services</span> &amp; Case Mapping
        </h1>
        <p className="text-xs text-[#5F6368] mt-1">
          Configure Service Type, Practice Area, Case Type, Court/Forum, Case Stage, Client Type, and Consultation Mode to match advocates from the live database.
        </p>
      </div>

      {/* 1. SERVICE BUILDER & TAXONOMY MAPPER */}
      <form
        onSubmit={handleFindMatches}
        className="bg-white rounded-2xl border border-[#DADCE0] border-t-4 border-t-[#C70234] p-5 sm:p-6 shadow-sm space-y-6"
      >
        {/* Service Types */}
        <div className="space-y-2.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[#202124] flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-[#C70234]" />
            1. Service Type
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {legalTaxonomy.service_types.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => setSelectedServiceType(svc.id)}
                className={`p-3 rounded-xl border text-left text-xs font-medium transition-colors ${
                  selectedServiceType === svc.id
                    ? 'bg-[#FCE8EF] border-[#C70234] text-[#C70234] font-semibold'
                    : 'bg-[#F8F9FA] border-[#DADCE0] text-[#202124] hover:border-[#C70234]/50'
                }`}
              >
                {svc.name}
              </button>
            ))}
          </div>
        </div>

        {/* Practice Area + Case Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#202124] block">
              2. Practice Area ({legalTaxonomy.practice_areas.length})
            </label>
            <select
              value={selectedPracticeArea}
              onChange={(e) => {
                setSelectedPracticeArea(e.target.value)
                setSelectedCaseType('')
              }}
              className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#DADCE0] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            >
              {legalTaxonomy.practice_areas.map((pa) => (
                <option key={pa.id} value={pa.id}>
                  {pa.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#202124] block">
              3. Case Type ({activePracticeArea.case_types.length})
            </label>
            <select
              value={selectedCaseType}
              onChange={(e) => setSelectedCaseType(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#DADCE0] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            >
              <option value="">All {activePracticeArea.name} Case Types</option>
              {activePracticeArea.case_types.map((ct) => (
                <option key={ct.id} value={ct.name}>
                  {ct.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Courts & Forums */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#202124] block">
              4. Court / Forum Category
            </label>
            <select
              value={selectedForumCategory}
              onChange={(e) => {
                setSelectedForumCategory(e.target.value)
                setSelectedForum('')
              }}
              className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#DADCE0] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            >
              {legalTaxonomy.courts_and_forums.map((grp) => (
                <option key={grp.id} value={grp.id}>
                  {grp.category}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#202124] block">
              5. Specific Court / Tribunal ({activeForumGroup.forums.length})
            </label>
            <select
              value={selectedForum}
              onChange={(e) => setSelectedForum(e.target.value)}
              className="w-full px-3 py-2.5 text-xs sm:text-sm border border-[#DADCE0] rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
            >
              <option value="">Any {activeForumGroup.category}</option>
              {activeForumGroup.forums.map((f) => (
                <option key={f.id} value={f.name}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Designation, Case Stage, Client Type, Consultation Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase text-[#5F6368] block">Designation</label>
            <select
              value={selectedDesignation}
              onChange={(e) => setSelectedDesignation(e.target.value)}
              className="w-full px-2.5 py-2 text-xs border border-[#DADCE0] rounded-lg bg-white"
            >
              {legalTaxonomy.designations.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase text-[#5F6368] block">Case Stage</label>
            <select
              value={selectedCaseStage}
              onChange={(e) => setSelectedCaseStage(e.target.value)}
              className="w-full px-2.5 py-2 text-xs border border-[#DADCE0] rounded-lg bg-white"
            >
              {legalTaxonomy.case_stages.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase text-[#5F6368] block">Client Type</label>
            <select
              value={selectedClientType}
              onChange={(e) => setSelectedClientType(e.target.value)}
              className="w-full px-2.5 py-2 text-xs border border-[#DADCE0] rounded-lg bg-white"
            >
              {legalTaxonomy.client_types.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase text-[#5F6368] block">Consultation Mode</label>
            <select
              value={selectedConsultMode}
              onChange={(e) => setSelectedConsultMode(e.target.value)}
              className="w-full px-2.5 py-2 text-xs border border-[#DADCE0] rounded-lg bg-white"
            >
              {legalTaxonomy.consultation_modes.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* District + Free-text requirement */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[#F1F3F4]">
          <input
            type="text"
            value={districtInput}
            onChange={(e) => setDistrictInput(e.target.value)}
            placeholder="District (e.g. Salem, Chennai, Madurai)"
            className="px-3 py-2.5 text-xs sm:text-sm border border-[#DADCE0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
          />
          <input
            type="text"
            value={naturalNeed}
            onChange={(e) => setNaturalNeed(e.target.value)}
            placeholder="Optional notes (e.g. urgent anticipatory bail hearing on Monday)..."
            className="md:col-span-2 px-3 py-2.5 text-xs sm:text-sm border border-[#DADCE0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" variant="brand" disabled={loadingMatch} className="px-6">
            {loadingMatch ? (
              <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                Matching Advocates...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-1.5" />
                Find Matching Advocates
              </>
            )}
          </Button>
        </div>
      </form>

      {/* 2. MATCHED ADVOCATES FROM LIVE DB */}
      {matchedResults && (
        <section className="bg-white rounded-2xl border border-[#1A73E8]/40 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DADCE0] pb-3">
            <h2 className="text-sm font-bold text-[#1A73E8] flex items-center gap-1.5">
              <Scale className="w-4 h-4" />
              Matched Advocates ({matchedResults.length})
            </h2>
            <span className="text-[11px] text-[#5F6368]">
              {activePracticeArea.name}
              {selectedCaseType ? ` · ${selectedCaseType}` : ''}
              {selectedForum ? ` · ${selectedForum}` : ''}
            </span>
          </div>

          {matchedResults.length === 0 ? (
            <p className="text-xs text-[#5F6368] py-6 text-center">
              No matching advocates found for this combination. Try clearing the district filter.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchedResults.map((m) => (
                <div
                  key={m.profile_id}
                  className="p-4 rounded-xl border border-[#DADCE0] bg-[#F8F9FA] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#202124] truncate">
                        {cleanAdvocateName(m.full_name)}
                      </h3>
                      {m.enrollment_number && (
                        <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-[#DADCE0]">
                          {m.enrollment_number}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5F6368] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#C70234]" />
                      {m.district || 'Tamil Nadu'}
                      {m.primary_court ? ` · ${m.primary_court}` : ''}
                    </p>
                    {m.match_reasons?.length > 0 && (
                      <ul className="text-[11px] text-[#5F6368] space-y-0.5 pt-1">
                        {m.match_reasons.slice(0, 3).map((r: string, idx: number) => (
                          <li key={idx}>✓ {r}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#DADCE0]">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setViewingProfile({
                          id: m.profile_id,
                          full_name: cleanAdvocateName(m.full_name),
                          enrollment_number: m.enrollment_number,
                          district: m.district,
                          bar_association: m.bar_association || m.primary_court,
                          years_of_experience: m.years_experience,
                          is_verified: Boolean(m.is_verified),
                          practice_areas: [activePracticeArea.name],
                          case_types: selectedCaseType ? [selectedCaseType] : [],
                          courts: selectedForum ? [selectedForum] : [],
                        })
                      }
                      className="flex-1 h-8 text-xs"
                    >
                      <User className="w-3.5 h-3.5 mr-1" />
                      View Profile
                    </Button>
                    <Link to="/messages" className="flex-1">
                      <Button variant="brand" size="sm" className="w-full h-8 text-xs">
                        <MessageSquare className="w-3.5 h-3.5 mr-1" />
                        Request
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. INCOMING SERVICE REQUESTS */}
      <section className="bg-white rounded-2xl border border-[#DADCE0] p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#202124]">
            Your Service Requests
          </h2>
          <p className="text-xs text-[#5F6368]">
            Recent engagement requests received from colleagues:
          </p>
        </div>

        <div className="space-y-3">
          {serviceRequests.map((req) => (
            <div
              key={req.id}
              className="border border-[#DADCE0] rounded-xl p-4 bg-[#F8F9FA] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#202124]">{cleanAdvocateName(req.advocate)}</span>
                  <span className="font-medium text-[#1A73E8] bg-[#E8F0FE] px-2 py-0.5 rounded-full">
                    {req.service}
                  </span>
                </div>
                <p className="text-[#5F6368]">{req.details}</p>
                <p className="text-[11px] text-[#80868B]">
                  Timeline: <b className="text-[#202124]">{req.date}</b>
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {req.status === 'awaiting' ? (
                  <>
                    <Button
                      size="sm"
                      onClick={() => handleAction(req.id, 'accepted')}
                      className="h-8 text-xs bg-[#188038] hover:bg-emerald-700 text-white"
                    >
                      Accept
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleAction(req.id, 'declined')}
                      className="h-8 text-xs"
                    >
                      Decline
                    </Button>
                  </>
                ) : req.status === 'accepted' ? (
                  <span className="text-xs font-semibold text-[#188038]">✓ Accepted</span>
                ) : (
                  <span className="text-xs font-semibold text-[#C70234]">Declined</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* View Profile Popup */}
      <AdvocateProfileModal
        advocate={viewingProfile}
        onClose={() => setViewingProfile(null)}
      />
    </div>
  )
}
