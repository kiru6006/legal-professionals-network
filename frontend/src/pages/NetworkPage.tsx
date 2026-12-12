import React, { useEffect, useState } from 'react'
import {
  MapPin,
  ShieldCheck,
  Briefcase,
  User,
  MessageSquare,
  Users,
  UserPlus,
  UserCheck,
  Check,
  X,
  Scale,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { AdvocateProfileModal, AdvocatePopupInput } from '@/components/profile/AdvocateProfileModal'
import legalTaxonomy from '@/data/legalTaxonomy.json'
import { api } from '@/lib/api'
import { DATASET_STATS } from '@/lib/datasetStats'
import { cleanAdvocateName } from '@/lib/utils'

interface PeerAdvocate {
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
  mutual_count?: number
  note?: string
}

const INITIAL_CONNECTIONS: PeerAdvocate[] = [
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
    case_types: ['Bail & Anticipatory Bail', 'POCSO Act Cases', 'NDPS Act Cases', 'Criminal Trials (BNS / IPC)'],
    courts: ['District & Sessions Court', 'Special Court (POCSO)', 'Special Court (NDPS)'],
    services: ['Litigation & Court Representation', 'Legal Consultation & Written Opinion'],
    bio: 'Trial and appellate defense advocate appearing before Principal Sessions Court, Special POCSO & NDPS Courts in Salem.',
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
    case_types: ['Land Partition & Possession Suits', 'Injunctions & Stay Orders', 'Writ Petitions (Article 226 & 32)'],
    courts: ['High Court (Principal Seat / Bench)', 'City Civil Court / Principal Civil Court'],
    services: ['Litigation & Court Representation', 'Title Search & Due Diligence'],
    bio: 'Civil litigation, writ jurisdiction, and property title counsel at Madurai Bench of Madras High Court.',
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
    case_types: ['Insolvency & Bankruptcy (IBC)', 'Debt Recovery (DRT)', 'Domestic Commercial Arbitration'],
    courts: ['National Company Law Tribunal (NCLT)', 'Debt Recovery Tribunal (DRT)', 'Commercial Court'],
    services: ['Litigation & Court Representation', 'Legal Consultation & Written Opinion'],
    bio: 'Corporate, insolvency (IBC), and commercial arbitration counsel before NCLT & DRT Chennai.',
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
    case_types: ['Mutual Consent Divorce', 'Child Custody & Guardianship', 'Domestic Violence (PWDVA)'],
    courts: ['Family Court', 'Mahila Court', 'District Consumer Disputes Redressal Commission (DCDRC)'],
    services: ['Litigation & Court Representation', 'Legal Consultation & Written Opinion'],
    bio: 'Family court and matrimonial dispute specialist handling custody, maintenance, and NRI settlements.',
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
    case_types: ['Income Tax Assessments & Appeals', 'GST Compliance & Litigation', 'Customs & Excise'],
    courts: ['Income Tax Appellate Tribunal (ITAT)', 'GST Appellate Tribunal (GSTAT)'],
    services: ['Legal Consultation & Written Opinion', 'Registration & Regulatory Compliance'],
    bio: 'Direct and indirect taxation counsel representing assessees before ITAT, CESTAT, and GSTAT.',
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
    case_types: ['Industrial Disputes', 'POSH Compliance & Inquiries', 'Motor Accident Claims (MACT)', 'NGT Petitions'],
    courts: ['Labour Court & Industrial Tribunal', 'Motor Accident Claims Tribunal (MACT)', 'National Green Tribunal (NGT)'],
    services: ['Litigation & Court Representation', 'Drafting & Conveyancing (Notices, Deeds, Wills, Contracts)'],
    bio: 'Labour, employment, service tribunal, and MACT practitioner across southern Tamil Nadu.',
  },
]

const INITIAL_PENDING: PeerAdvocate[] = [
  {
    full_name: 'Vikram Patel',
    enrollment_number: 'TN/02411/2014',
    designation: 'Advocate',
    district: 'Salem',
    bar_association: 'Salem District Criminal Bar Association',
    years_of_experience: 12,
    is_verified: true,
    practice_area_ids: ['criminal_law'],
    case_types: ['Bail & Anticipatory Bail', 'POCSO Act Cases', 'FIR Quashing'],
    courts: ['District & Sessions Court', 'Special Court (POCSO)'],
    services: ['Litigation & Court Representation'],
    bio: 'Criminal trial & bail counsel appearing regularly in Salem Sessions & POCSO courts.',
    mutual_count: 4,
    note: 'Co-appeared in Salem Sessions Court · Looking to connect for High Court criminal appeals.',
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
    case_types: ['Trademarks', 'Data Privacy & Protection (DPDP Act)', 'Builder-Buyer Disputes (RERA)'],
    courts: ['Commercial Court', 'Real Estate Regulatory Authority (RERA)'],
    services: ['Registration & Regulatory Compliance', 'Drafting & Conveyancing (Notices, Deeds, Wills, Contracts)'],
    bio: 'IP, DPDP compliance, and RERA disputes counsel advising startups and enterprises in Chennai.',
    mutual_count: 3,
    note: 'Referred by Ramesh Kumar for local counsel collaboration.',
  },
]

export const NetworkPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'connections' | 'pending' | 'circles'>('connections')
  const [connections, setConnections] = useState<PeerAdvocate[]>(INITIAL_CONNECTIONS)
  const [pending, setPending] = useState<PeerAdvocate[]>(INITIAL_PENDING)
  const [joinedCircles, setJoinedCircles] = useState<string[]>(['criminal_law', 'constitutional_writ'])
  const [selectedCircleId, setSelectedCircleId] = useState<string>('criminal_law')
  const [filterArea, setFilterArea] = useState<string>('all')
  const [circleDirectory, setCircleDirectory] = useState<any[]>([])
  const [loadingCircle, setLoadingCircle] = useState(false)
  const [viewingProfile, setViewingProfile] = useState<AdvocatePopupInput | null>(null)

  useEffect(() => {
    let active = true
    const loadCircleDirectory = async () => {
      try {
        setLoadingCircle(true)
        const res = await api.get('/directory', { params: { limit: 1000, offset: 0 } })
        if (active) setCircleDirectory(res.data || [])
      } catch (err) {
        console.error('Failed to load circle directory', err)
      } finally {
        if (active) setLoadingCircle(false)
      }
    }
    loadCircleDirectory()
    return () => {
      active = false
    }
  }, [selectedCircleId])

  const handleAccept = (adv: PeerAdvocate) => {
    setPending((p) => p.filter((x) => x.enrollment_number !== adv.enrollment_number))
    setConnections((c) => [adv, ...c])
  }

  const handleDecline = (en: string) => {
    setPending((p) => p.filter((x) => x.enrollment_number !== en))
  }

  const handleRemoveConnection = (en: string) => {
    setConnections((c) => c.filter((x) => x.enrollment_number !== en))
  }

  const toggleJoinCircle = (id: string) => {
    setJoinedCircles((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const openProfile = (adv: PeerAdvocate) => {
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

  const filteredConnections =
    filterArea === 'all'
      ? connections
      : connections.filter((c) => c.practice_area_ids.includes(filterArea))

  const activeCircle =
    legalTaxonomy.practice_areas.find((p) => p.id === selectedCircleId) ||
    legalTaxonomy.practice_areas[0]

  const peersInActiveCircle = [...connections, ...pending].filter((a) =>
    a.practice_area_ids.includes(selectedCircleId)
  )

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {/* Compact Header + Tab Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DADCE0] pb-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-editorial text-[#202124] font-normal tracking-tight">
            My <span className="italic font-serif text-[#C70234]">Network</span> &amp; Practice Circles
          </h1>
          <p className="text-xs text-[#5F6368]">
            Manage direct colleague connections, incoming referral invitations, and field-of-practice peer circles.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#DADCE0] self-start">
          <button
            type="button"
            onClick={() => setActiveTab('connections')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'connections'
                ? 'bg-[#C70234] text-white'
                : 'text-[#5F6368] hover:bg-[#F5F7FB]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            Connections ({connections.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'pending'
                ? 'bg-[#C70234] text-white'
                : 'text-[#5F6368] hover:bg-[#F5F7FB]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Invitations ({pending.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('circles')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'circles'
                ? 'bg-[#C70234] text-white'
                : 'text-[#5F6368] hover:bg-[#F5F7FB]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Practice Circles ({legalTaxonomy.practice_areas.length})
          </button>
        </div>
      </div>

      {/* TAB 1: MY CONNECTIONS */}
      {activeTab === 'connections' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2 bg-white px-3.5 py-2.5 rounded-xl border border-[#DADCE0]">
            <div className="flex items-center flex-wrap gap-1.5 text-xs">
              <span className="text-[#80868B] font-semibold mr-1">Filter field:</span>
              <button
                type="button"
                onClick={() => setFilterArea('all')}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  filterArea === 'all'
                    ? 'bg-[#1A73E8] text-white'
                    : 'bg-[#F5F7FB] text-[#5F6368] hover:bg-[#E8F0FE]'
                }`}
              >
                All ({connections.length})
              </button>
              {legalTaxonomy.practice_areas.slice(0, 8).map((pa) => (
                <button
                  key={pa.id}
                  type="button"
                  onClick={() => setFilterArea(pa.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium ${
                    filterArea === pa.id
                      ? 'bg-[#1A73E8] text-white'
                      : 'bg-[#F5F7FB] text-[#5F6368] hover:bg-[#E8F0FE]'
                  }`}
                >
                  {pa.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredConnections.map((adv) => (
              <div
                key={adv.enrollment_number}
                className="bg-white rounded-xl border border-[#DADCE0] p-4 shadow-2xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#E8F0FE] text-[#1A73E8] font-bold text-xs flex items-center justify-center shrink-0">
                        {cleanAdvocateName(adv.full_name).charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-[#202124] flex items-center gap-1 truncate">
                          {cleanAdvocateName(adv.full_name)}
                          {adv.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-[#34A853] shrink-0" />}
                        </h3>
                        <p className="text-[11px] text-[#5F6368] truncate">
                          {adv.designation} · <span className="font-mono">{adv.enrollment_number}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveConnection(adv.enrollment_number)}
                      className="text-[10px] text-[#80868B] hover:text-[#C70234] px-1.5 py-0.5 rounded"
                      title="Remove connection"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] text-[#5F6368]">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#C70234]" />
                      {adv.district}
                    </span>
                    <span className="flex items-center gap-1">
                      <Briefcase className="w-3 h-3 text-[#1A73E8]" />
                      {adv.years_of_experience} yrs
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {adv.case_types.slice(0, 3).map((ct) => (
                      <span
                        key={ct}
                        className="text-[10px] bg-[#FCE8EF] text-[#C70234] px-2 py-0.5 rounded font-medium"
                      >
                        {ct}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2.5 border-t border-[#F1F3F4]">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openProfile(adv)}
                    className="flex-1 h-7 text-[11px]"
                  >
                    <User className="w-3 h-3 mr-1" />
                    View Profile
                  </Button>
                  <Link to="/messages" className="flex-1">
                    <Button variant="brand" size="sm" className="w-full h-7 text-[11px]">
                      <MessageSquare className="w-3 h-3 mr-1" />
                      Message
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: PENDING INVITATIONS */}
      {activeTab === 'pending' && (
        <div className="space-y-3">
          {pending.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#DADCE0] p-8 text-center text-xs text-[#5F6368]">
              No pending colleague invitations.
            </div>
          ) : (
            pending.map((adv) => (
              <div
                key={adv.enrollment_number}
                className="bg-white rounded-xl border border-[#DADCE0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#202124]">
                      {cleanAdvocateName(adv.full_name)}
                    </span>
                    <span className="font-mono text-[11px] bg-[#F1F3F4] px-2 py-0.5 rounded">
                      {adv.enrollment_number}
                    </span>
                    {adv.mutual_count && (
                      <span className="text-[11px] text-[#1A73E8] font-medium">
                        {adv.mutual_count} mutual peers
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5F6368]">
                    {adv.district} · {adv.bar_association} · {adv.years_of_experience} yrs exp
                  </p>
                  {adv.note && (
                    <p className="text-xs text-[#202124] bg-[#F8F9FA] px-2.5 py-1.5 rounded-lg border border-[#DADCE0]">
                      &ldquo;{adv.note}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="secondary" size="sm" onClick={() => openProfile(adv)} className="h-8 text-xs">
                    View Profile
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleAccept(adv)}
                    className="h-8 text-xs bg-[#188038] hover:bg-emerald-700 text-white"
                  >
                    <Check className="w-3.5 h-3.5 mr-1" />
                    Accept
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDecline(adv.enrollment_number)}
                    className="h-8 text-xs text-[#C70234]"
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: PRACTICE CIRCLES (ADVOCATES MAPPED BY FIELD OF PRACTICE) */}
      {activeTab === 'circles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Practice Circles List */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-[#DADCE0] overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#DADCE0] bg-[#F8F9FA] text-xs font-bold uppercase tracking-wider text-[#202124] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-[#C70234]" />
              Fields of Practice ({legalTaxonomy.practice_areas.length})
            </div>
            <div className="divide-y divide-[#F1F3F4] max-h-[520px] overflow-y-auto">
              {legalTaxonomy.practice_areas.map((pa) => {
                const isSelected = pa.id === selectedCircleId
                const isJoined = joinedCircles.includes(pa.id)
                return (
                  <button
                    key={pa.id}
                    type="button"
                    onClick={() => setSelectedCircleId(pa.id)}
                    className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                      isSelected
                        ? 'bg-[#FCE8EF] text-[#C70234] font-bold border-l-4 border-l-[#C70234]'
                        : 'hover:bg-[#F8F9FA] text-[#202124]'
                    }`}
                  >
                    <span className="truncate">{pa.name}</span>
                    {isJoined && (
                      <span className="text-[10px] font-semibold bg-[#E6F4EA] text-[#188038] px-1.5 py-0.5 rounded-full shrink-0">
                        Joined
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right: Active Circle Details + Mapped Advocates */}
          <div className="lg:col-span-8 space-y-3">
            <div className="bg-white rounded-xl border border-[#DADCE0] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#202124]">{activeCircle.name} Circle</h2>
                  <p className="text-xs text-[#5F6368]">
                    {activeCircle.case_types.length} specialized case types · {peersInActiveCircle.length} direct peers · {circleDirectory.length.toLocaleString()} Bar Council advocates loaded
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={joinedCircles.includes(activeCircle.id) ? 'secondary' : 'brand'}
                    size="sm"
                    onClick={() => toggleJoinCircle(activeCircle.id)}
                    className="h-8 text-xs"
                  >
                    {joinedCircles.includes(activeCircle.id) ? '✓ Joined Circle' : '+ Join Circle'}
                  </Button>
                  <Link to={`/search?q=${encodeURIComponent(activeCircle.name)}`}>
                    <Button variant="secondary" size="sm" className="h-8 text-xs">
                      Find All in DB →
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#F1F3F4]">
                {activeCircle.case_types.map((ct) => (
                  <Link
                    key={ct.id}
                    to={`/search?q=${encodeURIComponent(ct.name)}`}
                    className="text-[11px] bg-[#F8F9FA] hover:bg-[#E8F0FE] text-[#202124] hover:text-[#1A73E8] border border-[#DADCE0] px-2.5 py-1 rounded-full transition-colors"
                  >
                    {ct.name}
                  </Link>
                ))}
              </div>
            </div>

            {peersInActiveCircle.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#DADCE0] p-6 text-center text-xs text-[#5F6368]">
                No direct connections mapped to {activeCircle.name} yet.{' '}
                <Link
                  to={`/search?q=${encodeURIComponent(activeCircle.name)}`}
                  className="text-[#1A73E8] font-semibold hover:underline"
                >
                  Search {DATASET_STATS.total_advocates.toLocaleString()} Bar Council advocates →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {peersInActiveCircle.map((adv) => (
                  <div
                    key={adv.enrollment_number}
                    className="bg-white rounded-xl border border-[#DADCE0] p-4 flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <h3 className="text-xs font-bold text-[#202124] flex items-center gap-1">
                        {cleanAdvocateName(adv.full_name)}
                        {adv.is_verified && <ShieldCheck className="w-3.5 h-3.5 text-[#34A853]" />}
                      </h3>
                      <p className="text-[11px] text-[#5F6368]">
                        {adv.district} · {adv.bar_association} · {adv.years_of_experience} yrs
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" size="sm" onClick={() => openProfile(adv)} className="flex-1 h-7 text-[11px]">
                        View Profile
                      </Button>
                      <Link to="/messages" className="flex-1">
                        <Button variant="brand" size="sm" className="w-full h-7 text-[11px]">
                          Message
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 1,000 Live Bar Council Advocates for Selected Practice Circle */}
            <div className="bg-white rounded-xl border border-[#DADCE0] overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#DADCE0] bg-[#F8F9FA] flex items-center justify-between text-xs">
                <span className="font-bold text-[#202124]">
                  Bar Council Advocates — {activeCircle.name} ({circleDirectory.length.toLocaleString()} loaded)
                </span>
                {loadingCircle && <span className="text-[11px] text-[#5F6368]">Loading 1,000...</span>}
              </div>
              <div className="divide-y divide-[#F1F3F4] max-h-[520px] overflow-y-auto">
                {circleDirectory.map((row) => (
                  <div
                    key={row.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F8F9FA] text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#202124] truncate block">
                        {cleanAdvocateName(row.full_name)}
                      </span>
                      <span className="text-[11px] text-[#5F6368] block truncate">
                        <span className="font-mono">{row.enrollment_number}</span> · {row.district_name || row.district} · {row.bar_association_name}
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setViewingProfile({
                          id: row.id,
                          full_name: cleanAdvocateName(row.full_name),
                          enrollment_number: row.enrollment_number,
                          district: row.district_name || row.district,
                          bar_association: row.bar_association_name,
                          practice_areas: [activeCircle.name],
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
          </div>
        </div>
      )}

      <AdvocateProfileModal
        advocate={viewingProfile}
        onClose={() => setViewingProfile(null)}
      />
    </div>
  )
}
