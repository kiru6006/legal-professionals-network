import React, { useEffect, useState } from 'react'
import {
  MapPin,
  ShieldCheck,
  Briefcase,
  Building2,
  Scale,
  User,
  MessageSquare,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { AdvocateProfileModal, AdvocatePopupInput } from '@/components/profile/AdvocateProfileModal'
import legalTaxonomy from '@/data/legalTaxonomy.json'
import { api } from '@/lib/api'
import { cleanAdvocateName } from '@/lib/utils'

interface MappedAdvocate {
  id?: string
  full_name: string
  enrollment_number: string
  designation: string
  district: string
  bar_association: string
  years_of_experience: number
  is_verified: boolean
  practice_area_ids: string[]
  case_types: string[]
  courts: string[]
  services: string[]
  bio: string
}

const MAPPED_ADVOCATES: MappedAdvocate[] = [
  {
    id: '7dc0cfaa-e116-4263-850a-074b827662b0',
    full_name: 'S. Ramanathan',
    enrollment_number: 'TN/01001/2010',
    designation: 'Senior Advocate',
    district: 'Salem',
    bar_association: 'Salem Bar Association',
    years_of_experience: 16,
    is_verified: true,
    practice_area_ids: ['criminal_law', 'constitutional_writ'],
    case_types: ['Bail & Anticipatory Bail', 'POCSO Act Cases', 'NDPS Act Cases', 'Criminal Trials (BNS / IPC)', 'Criminal Appeals & Revisions'],
    courts: ['District & Sessions Court', 'Special Court (POCSO)', 'Special Court (NDPS)', 'High Court (Principal Seat / Bench)'],
    services: ['Litigation & Court Representation', 'Legal Consultation & Written Opinion'],
    bio: 'Trial and appellate defense advocate appearing before Principal Sessions Court, Special POCSO & NDPS Courts in Salem and Madras High Court.',
  },
  {
    id: '2aeea649-6e65-4c7a-9e12-9b7c600a2068',
    full_name: 'P. Meenakshi',
    enrollment_number: 'TN/01002/2012',
    designation: 'Advocate',
    district: 'Madurai',
    bar_association: 'Madurai Bench High Court Advocates Association',
    years_of_experience: 14,
    is_verified: true,
    practice_area_ids: ['civil_litigation', 'property_real_estate', 'constitutional_writ'],
    case_types: ['Land Partition & Possession Suits', 'Injunctions & Stay Orders', 'Writ Petitions (Article 226 & 32)', 'Title Verification & Due Diligence'],
    courts: ['High Court (Principal Seat / Bench)', 'City Civil Court / Principal Civil Court', 'Revenue Courts (Tahsildar / RDO / Collector)'],
    services: ['Litigation & Court Representation', 'Title Search & Due Diligence', 'Drafting & Conveyancing (Notices, Deeds, Wills, Contracts)'],
    bio: 'Civil litigation, writ jurisdiction, and property title counsel practicing at the Madurai Bench of Madras High Court.',
  },
  {
    full_name: 'Ramesh Kumar',
    enrollment_number: 'TN/01003/2008',
    designation: 'Senior Advocate',
    district: 'Chennai',
    bar_association: 'Madras Bar Association',
    years_of_experience: 18,
    is_verified: true,
    practice_area_ids: ['corporate_commercial', 'banking_finance', 'arbitration_adr'],
    case_types: ['Insolvency & Bankruptcy (IBC)', 'Debt Recovery (DRT)', 'SARFAESI Act Proceedings', 'Domestic Commercial Arbitration', 'Mergers & Acquisitions (M&A)'],
    courts: ['National Company Law Tribunal (NCLT)', 'Debt Recovery Tribunal (DRT)', 'Commercial Court', 'High Court (Principal Seat / Bench)'],
    services: ['Litigation & Court Representation', 'Legal Consultation & Written Opinion', 'Registration & Regulatory Compliance'],
    bio: 'Corporate, insolvency (IBC), and commercial arbitration counsel representing banks, MSMEs, and corporate boards before NCLT & DRT Chennai.',
  },
  {
    full_name: 'Priya Sharma',
    enrollment_number: 'TN/01004/2015',
    designation: 'Advocate',
    district: 'Coimbatore',
    bar_association: 'Coimbatore Bar Association',
    years_of_experience: 11,
    is_verified: true,
    practice_area_ids: ['family_matrimonial_law', 'consumer_protection', 'nri_legal_services'],
    case_types: ['Mutual Consent Divorce', 'Contested Divorce', 'Child Custody & Guardianship', 'Domestic Violence (PWDVA)', 'Cross-Border Divorce & Custody'],
    courts: ['Family Court', 'Mahila Court', 'District Consumer Disputes Redressal Commission (DCDRC)'],
    services: ['Litigation & Court Representation', 'Legal Consultation & Written Opinion', 'Pro Bono / Legal Aid (NALSA / SLSA)'],
    bio: 'Family court and matrimonial dispute specialist handling custody, maintenance, PWDVA, and NRI family settlements across Coimbatore and Chennai.',
  },
  {
    full_name: 'Harsh Mittal',
    enrollment_number: 'TN/01008/2009',
    designation: 'Advocate',
    district: 'Chennai',
    bar_association: 'Madras High Court Advocates Association',
    years_of_experience: 17,
    is_verified: true,
    practice_area_ids: ['taxation_law', 'corporate_commercial'],
    case_types: ['Income Tax Assessments & Appeals', 'GST Compliance & Litigation', 'Customs & Excise', 'Transfer Pricing'],
    courts: ['Income Tax Appellate Tribunal (ITAT)', 'GST Appellate Tribunal (GSTAT)', 'Customs, Excise & Service Tax Appellate Tribunal (CESTAT)'],
    services: ['Legal Consultation & Written Opinion', 'Registration & Regulatory Compliance', 'Litigation & Court Representation'],
    bio: 'Direct and indirect taxation counsel representing assessees before ITAT, CESTAT, GSTAT, and High Court tax benches.',
  },
  {
    full_name: 'Sunita Mishra',
    enrollment_number: 'TN/01010/2013',
    designation: 'Advocate',
    district: 'Madurai',
    bar_association: 'Madurai Bar Association',
    years_of_experience: 13,
    is_verified: true,
    practice_area_ids: ['labour_service_law', 'motor_accident_insurance', 'environmental_law'],
    case_types: ['Industrial Disputes', 'Wrongful Termination & Retrenchment', 'POSH Compliance & Inquiries', 'Motor Accident Claims (MACT)', 'NGT Petitions'],
    courts: ['Labour Court & Industrial Tribunal', 'Motor Accident Claims Tribunal (MACT)', 'Central Administrative Tribunal (CAT)', 'National Green Tribunal (NGT)'],
    services: ['Litigation & Court Representation', 'Drafting & Conveyancing (Notices, Deeds, Wills, Contracts)'],
    bio: 'Labour, employment, service tribunal, and MACT practitioner across southern Tamil Nadu.',
  },
  {
    full_name: 'Anand Reddy',
    enrollment_number: 'TN/01012/2016',
    designation: 'Advocate',
    district: 'Chennai',
    bar_association: 'Madras Bar Association',
    years_of_experience: 10,
    is_verified: true,
    practice_area_ids: ['ipr', 'cyber_tech_law', 'property_real_estate'],
    case_types: ['Trademarks', 'Patents', 'Data Privacy & Protection (DPDP Act)', 'IT Act Offences', 'Builder-Buyer Disputes (RERA)'],
    courts: ['Commercial Court', 'Real Estate Regulatory Authority (RERA)', 'High Court (Principal Seat / Bench)'],
    services: ['Registration & Regulatory Compliance', 'Drafting & Conveyancing (Notices, Deeds, Wills, Contracts)', 'Legal Consultation & Written Opinion'],
    bio: 'IP, technology compliance (DPDP Act), and RERA disputes counsel advising startups and enterprises in Chennai.',
  },
]

export const NetworkPage: React.FC = () => {
  const [selectedAreaId, setSelectedAreaId] = useState<string>(legalTaxonomy.practice_areas[0].id)
  const [selectedCaseType, setSelectedCaseType] = useState<string>('')
  const [selectedForumCategory, setSelectedForumCategory] = useState<string>(
    legalTaxonomy.courts_and_forums[1].id
  )
  const [liveDirectoryRows, setLiveDirectoryRows] = useState<any[]>([])
  const [viewingProfile, setViewingProfile] = useState<AdvocatePopupInput | null>(null)

  const activeArea =
    legalTaxonomy.practice_areas.find((p) => p.id === selectedAreaId) ||
    legalTaxonomy.practice_areas[0]

  const activeForumGroup =
    legalTaxonomy.courts_and_forums.find((c) => c.id === selectedForumCategory) ||
    legalTaxonomy.courts_and_forums[0]

  // Fetch sample live directory advocates for current practice area keyword
  useEffect(() => {
    let active = true
    const keyword =
      selectedAreaId === 'criminal_law'
        ? 'Criminal'
        : selectedAreaId === 'family_matrimonial_law'
        ? 'Women'
        : selectedAreaId === 'constitutional_writ'
        ? 'High Court'
        : ''
    api
      .get('/directory', { params: { q: keyword || undefined, limit: 6 } })
      .then((res) => {
        if (active) setLiveDirectoryRows(res.data || [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [selectedAreaId])

  const mappedForArea = MAPPED_ADVOCATES.filter((adv) => {
    const areaMatch = adv.practice_area_ids.includes(selectedAreaId)
    if (!areaMatch) return false
    if (!selectedCaseType) return true
    return adv.case_types.includes(selectedCaseType)
  })

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="border-b border-[#DADCE0] pb-5">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#C70234] bg-[#FCE8EF] px-2 py-0.5 rounded border border-[#C70234]/20">
            LEGAL DIRECTORY · ADVOCATE MAPPING
          </span>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#80868B]">
            PRACTICE AREAS · COURTS · CASE TYPES
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-editorial text-[#202124] font-normal tracking-tight">
          Professional <span className="italic font-serif text-[#C70234]">Network</span> by Field of Practice
        </h1>
        <p className="text-xs text-[#5F6368] mt-1">
          Browse verified advocates mapped by Practice Area, Case Types (including POCSO, NDPS, Bail, Divorce, RERA, IBC, Writ), and Courts &amp; Forums.
        </p>
      </div>

      {/* 1. PRACTICE AREAS SELECTOR */}
      <section className="bg-white rounded-2xl border border-[#DADCE0] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-widest text-[#202124] flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-[#C70234]" />
            Practice Areas ({legalTaxonomy.practice_areas.length})
          </h2>
          {selectedCaseType && (
            <button
              type="button"
              onClick={() => setSelectedCaseType('')}
              className="text-xs font-semibold text-[#1A73E8] hover:underline"
            >
              Clear Case Type
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {legalTaxonomy.practice_areas.map((pa) => {
            const isSelected = pa.id === selectedAreaId
            return (
              <button
                key={pa.id}
                type="button"
                onClick={() => {
                  setSelectedAreaId(pa.id)
                  setSelectedCaseType('')
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  isSelected
                    ? 'bg-[#C70234] text-white border-[#C70234] shadow-xs'
                    : 'bg-[#F8F9FA] text-[#5F6368] border-[#DADCE0] hover:bg-[#FCE8EF] hover:text-[#C70234]'
                }`}
              >
                {pa.name}
              </button>
            )
          })}
        </div>

        {/* Case Types under selected Practice Area */}
        <div className="pt-3 border-t border-[#F1F3F4] space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#80868B] block">
            Case Types in {activeArea.name} ({activeArea.case_types.length})
          </span>
          <div className="flex flex-wrap gap-1.5">
            {activeArea.case_types.map((ct) => {
              const isSelected = selectedCaseType === ct.name
              return (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => setSelectedCaseType(isSelected ? '' : ct.name)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    isSelected
                      ? 'bg-[#1A73E8] text-white border-[#1A73E8]'
                      : 'bg-white text-[#202124] border-[#DADCE0] hover:border-[#1A73E8] hover:text-[#1A73E8]'
                  }`}
                >
                  {ct.name}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* 2. ADVOCATES MAPPED TO SELECTED PRACTICE AREA */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#202124]">
            Advocates Mapped under {activeArea.name}
            {selectedCaseType ? ` · ${selectedCaseType}` : ''} ({mappedForArea.length})
          </h2>
          <Link to={`/search?q=${encodeURIComponent(selectedCaseType || activeArea.name)}`}>
            <Button variant="secondary" size="sm" className="h-8 text-xs">
              Search All in DB →
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mappedForArea.map((adv) => (
            <div
              key={adv.enrollment_number}
              className="bg-white rounded-2xl border border-[#DADCE0] p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#E8F0FE] text-[#1A73E8] font-bold flex items-center justify-center text-sm shrink-0">
                      {cleanAdvocateName(adv.full_name).charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#202124] flex items-center gap-1.5 truncate">
                        {cleanAdvocateName(adv.full_name)}
                        {adv.is_verified && (
                          <ShieldCheck className="w-4 h-4 text-[#34A853] shrink-0" />
                        )}
                      </h3>
                      <p className="text-xs text-[#5F6368]">
                        {adv.designation} · <span className="font-mono">{adv.enrollment_number}</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#5F6368]">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C70234]" />
                    {adv.district}
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-[#1A73E8]" />
                    {adv.years_of_experience} yrs exp
                  </span>
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-[#5F6368]" />
                    {adv.bar_association}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {adv.case_types.slice(0, 4).map((ct) => (
                    <span
                      key={ct}
                      className="text-[11px] bg-[#FCE8EF] text-[#C70234] px-2 py-0.5 rounded-md font-medium"
                    >
                      {ct}
                    </span>
                  ))}
                  {adv.courts.slice(0, 2).map((c) => (
                    <span
                      key={c}
                      className="text-[11px] bg-[#F3E8FD] text-[#A142F4] px-2 py-0.5 rounded-md font-medium"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-[#F1F3F4]">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setViewingProfile({
                      id: adv.id,
                      full_name: cleanAdvocateName(adv.full_name),
                      enrollment_number: adv.enrollment_number,
                      designation: adv.designation,
                      district: adv.district,
                      bar_association: adv.bar_association,
                      years_of_experience: adv.years_of_experience,
                      is_verified: adv.is_verified,
                      practice_areas: adv.practice_area_ids.map(
                        (id) => legalTaxonomy.practice_areas.find((p) => p.id === id)?.name || id
                      ),
                      case_types: adv.case_types,
                      courts: adv.courts,
                      services: adv.services,
                      bio: adv.bio,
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
                    Connect
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Live Bar Directory Members related to category */}
        {liveDirectoryRows.length > 0 && (
          <div className="bg-white rounded-2xl border border-[#DADCE0] p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#5F6368]">
              Bar Council Directory Members ({activeArea.name})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {liveDirectoryRows.map((row) => (
                <div
                  key={row.id}
                  className="p-3.5 rounded-xl border border-[#DADCE0] bg-[#F8F9FA] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#202124] truncate">
                      {cleanAdvocateName(row.full_name)}
                    </p>
                    <p className="text-[11px] font-mono text-[#5F6368]">{row.enrollment_number}</p>
                    <p className="text-[11px] text-[#80868B] truncate">
                      {row.district_name} · {row.bar_association_name}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setViewingProfile({
                        id: row.id,
                        full_name: cleanAdvocateName(row.full_name),
                        enrollment_number: row.enrollment_number,
                        district: row.district_name,
                        bar_association: row.bar_association_name,
                        is_verified: Boolean(row.is_claimed),
                      })
                    }
                    className="h-7 text-[11px] shrink-0"
                  >
                    View Profile
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. COURTS AND FORUMS DIRECTORY */}
      <section className="bg-white rounded-2xl border border-[#DADCE0] p-5 shadow-xs space-y-4">
        <h2 className="text-xs font-bold uppercase tracking-widest text-[#202124]">
          Courts &amp; Forums Mapping ({legalTaxonomy.courts_and_forums.reduce((a, c) => a + c.forums.length, 0)} Forums)
        </h2>

        <div className="flex flex-wrap gap-2">
          {legalTaxonomy.courts_and_forums.map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => setSelectedForumCategory(grp.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedForumCategory === grp.id
                  ? 'bg-[#1A73E8] text-white border-[#1A73E8]'
                  : 'bg-[#F8F9FA] text-[#5F6368] border-[#DADCE0] hover:bg-[#E8F0FE] hover:text-[#1A73E8]'
              }`}
            >
              {grp.category} ({grp.forums.length})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {activeForumGroup.forums.map((forum) => (
            <Link
              key={forum.id}
              to={`/search?q=${encodeURIComponent(forum.name)}`}
              className="p-3 rounded-xl border border-[#DADCE0] bg-[#F8F9FA] hover:border-[#1A73E8] hover:bg-[#E8F0FE]/40 transition-colors text-xs font-medium text-[#202124] flex items-center justify-between"
            >
              <span className="truncate">{forum.name}</span>
              <span className="text-[11px] text-[#1A73E8] font-semibold ml-2 shrink-0">Find →</span>
            </Link>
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
