import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  X,
  ShieldCheck,
  MapPin,
  Briefcase,
  Scale,
  MessageSquare,
  Phone,
  Mail,
  Info,
  Loader2,
  Building2,
  Calendar,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { api } from '@/lib/api'
import { cleanAdvocateName, parseEnrollmentYear } from '@/lib/utils'

export interface AdvocatePopupInput {
  id?: string
  full_name: string
  enrollment_number?: string
  designation?: string
  district?: string
  bar_association?: string
  years_of_experience?: number
  is_verified?: boolean
  headline?: string
  bio?: string
  languages?: string[]
  practice_areas?: string[]
  case_types?: string[]
  courts?: string[]
  services?: string[]
}

interface ProfileApiResponse {
  id: string
  full_name: string
  designation: string
  enrollment_number: string
  is_verified: boolean
  years_of_experience: number
  headline?: string
  bio?: string
  district?: { id: string; name: string; state: string }
  languages?: string[]
  practice_areas?: {
    practice_area: { id: string; name: string; description?: string }
    is_primary: boolean
    years_focused: number
  }[]
  courts?: {
    court: { id: string; name: string; court_type: string }
    is_regular: boolean
  }[]
  services?: {
    service: { id: string; title: string; category: string; slug: string }
    details?: string
    is_active: boolean
  }[]
  contact_info?: {
    phone?: string
    email?: string
    is_masked: boolean
    unmask_instructions?: string
  }
}

interface AdvocateProfileModalProps {
  advocate: AdvocatePopupInput | null
  onClose: () => void
}

export const AdvocateProfileModal: React.FC<AdvocateProfileModalProps> = ({
  advocate,
  onClose,
}) => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<ProfileApiResponse | null>(null)

  useEffect(() => {
    if (!advocate) {
      setDetail(null)
      return
    }
    const id = advocate.id
    if (!id) {
      setDetail(null)
      return
    }
    let active = true
    const load = async () => {
      try {
        setLoading(true)
        const res = await api.get(`/profiles/${id}`)
        if (active) setDetail(res.data)
      } catch {
        if (active) setDetail(null)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [advocate?.id])

  if (!advocate) return null

  const displayName = cleanAdvocateName(detail?.full_name || advocate.full_name)
  const enrollmentNo = detail?.enrollment_number || advocate.enrollment_number || ''
  const parsed = parseEnrollmentYear(enrollmentNo)
  const yearsExp =
    detail?.years_of_experience ??
    advocate.years_of_experience ??
    parsed.experience ??
    null
  const districtName = detail?.district?.name || advocate.district || 'Tamil Nadu'
  const isVerified = detail?.is_verified ?? advocate.is_verified ?? false
  const designation = detail?.designation || advocate.designation || 'Advocate'
  const headline =
    detail?.headline ||
    advocate.headline ||
    advocate.bar_association ||
    `${designation} · ${districtName}`
  const bio =
    detail?.bio ||
    advocate.bio ||
    `Practicing advocate registered in ${districtName}, Tamil Nadu${
      advocate.bar_association ? ` (${advocate.bar_association})` : ''
    }.`
  const languages =
    detail?.languages && detail.languages.length > 0
      ? detail.languages
      : advocate.languages || ['Tamil', 'English']

  const practiceAreas =
    detail?.practice_areas && detail.practice_areas.length > 0
      ? detail.practice_areas.map((p) => p.practice_area.name)
      : advocate.practice_areas || []

  const courts =
    detail?.courts && detail.courts.length > 0
      ? detail.courts.map((c) => c.court.name)
      : advocate.courts || []

  const services =
    detail?.services && detail.services.length > 0
      ? detail.services.map((s) => s.service.title)
      : advocate.services || []

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#202124]/60 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-[#DADCE0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#DADCE0] flex items-center justify-between bg-[#F8F9FA]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#C70234] text-white flex items-center justify-center font-bold text-base shrink-0">
              {displayName.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-[#202124] truncate">
                  {displayName}
                </h2>
                {isVerified ? (
                  <span className="inline-flex items-center text-[11px] font-semibold text-[#188038] bg-[#E6F4EA] px-2 py-0.5 rounded-full border border-[#34A853]/30">
                    <ShieldCheck className="w-3.5 h-3.5 mr-1 text-[#34A853]" />
                    Verified Bar Member
                  </span>
                ) : (
                  <span className="inline-flex items-center text-[11px] font-semibold text-[#1A73E8] bg-[#E8F0FE] px-2 py-0.5 rounded-full border border-[#1A73E8]/20">
                    Bar Directory Record
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5F6368] mt-0.5 flex flex-wrap items-center gap-2">
                <span>{designation}</span>
                {enrollmentNo && (
                  <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-[#DADCE0] text-[#202124]">
                    {enrollmentNo}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-[#5F6368] hover:text-[#202124] p-1.5 rounded-lg hover:bg-[#E8EAED] transition-colors shrink-0"
            aria-label="Close profile popup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-[#5F6368]">
              <Loader2 className="w-7 h-7 animate-spin text-[#1A73E8] mb-2" />
              <span>Loading advocate profile details...</span>
            </div>
          ) : (
            <>
              {/* Overview & Bio */}
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#80868B] mb-1.5">
                  Professional Overview
                </h3>
                <p className="text-sm font-semibold text-[#202124] mb-1.5">{headline}</p>
                <p className="text-xs text-[#5F6368] leading-relaxed bg-[#F8F9FA] p-3.5 rounded-xl border border-[#DADCE0]">
                  {bio}
                </p>
              </div>

              {/* Key Credentials Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-[#F8F9FA] rounded-xl border border-[#DADCE0]">
                  <span className="text-[10px] text-[#80868B] uppercase block mb-0.5">District</span>
                  <span className="font-semibold text-[#202124] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C70234] shrink-0" />
                    <span className="truncate">{districtName}</span>
                  </span>
                </div>
                <div className="p-3 bg-[#F8F9FA] rounded-xl border border-[#DADCE0]">
                  <span className="text-[10px] text-[#80868B] uppercase block mb-0.5">Experience</span>
                  <span className="font-semibold text-[#202124] flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-[#1A73E8] shrink-0" />
                    {yearsExp !== null ? `${yearsExp} yrs` : 'Not specified'}
                  </span>
                </div>
                <div className="p-3 bg-[#F8F9FA] rounded-xl border border-[#DADCE0]">
                  <span className="text-[10px] text-[#80868B] uppercase block mb-0.5">Enrolled Year</span>
                  <span className="font-semibold text-[#202124] font-mono flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#34A853] shrink-0" />
                    {parsed.year || '—'}
                  </span>
                </div>
                <div className="p-3 bg-[#F8F9FA] rounded-xl border border-[#DADCE0]">
                  <span className="text-[10px] text-[#80868B] uppercase block mb-0.5">Languages</span>
                  <span className="font-semibold text-[#202124] truncate block">
                    {languages.join(', ')}
                  </span>
                </div>
              </div>

              {/* Bar Association */}
              {advocate.bar_association && (
                <div className="p-3 bg-white rounded-xl border border-[#DADCE0] flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-[#C70234] shrink-0" />
                  <div>
                    <span className="text-[10px] text-[#80868B] uppercase block">Bar Association</span>
                    <span className="font-semibold text-[#202124]">{advocate.bar_association}</span>
                  </div>
                </div>
              )}

              {/* Practice Areas */}
              {practiceAreas.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#80868B] mb-2">
                    Practice Areas
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {practiceAreas.map((pa, idx) => (
                      <span
                        key={idx}
                        className="bg-[#E8F0FE] text-[#1A73E8] border border-[#1A73E8]/20 px-2.5 py-1 rounded-lg font-semibold"
                      >
                        {pa}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Case Types */}
              {advocate.case_types && advocate.case_types.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#80868B] mb-2">
                    Case Types Handled
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {advocate.case_types.map((ct, idx) => (
                      <span
                        key={idx}
                        className="bg-[#FCE8EF] text-[#C70234] border border-[#C70234]/20 px-2.5 py-1 rounded-lg font-medium"
                      >
                        {ct}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Courts & Forums */}
              {courts.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#80868B] mb-2">
                    Courts &amp; Forums
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {courts.map((c, idx) => (
                      <span
                        key={idx}
                        className="bg-[#F3E8FD] text-[#A142F4] border border-[#A142F4]/20 px-2.5 py-1 rounded-lg font-medium"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Services Offered */}
              {services.length > 0 && (
                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#80868B] mb-2">
                    Services Offered
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {services.map((s, idx) => (
                      <span
                        key={idx}
                        className="bg-[#E6F4EA] text-[#188038] border border-[#34A853]/30 px-2.5 py-1 rounded-lg font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Contact & Privacy */}
              <div className="bg-[#E8F0FE]/60 border border-[#1A73E8]/20 rounded-xl p-3.5 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#1A73E8] shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-[#202124] block mb-0.5">
                    Contact &amp; Privacy Notice
                  </span>
                  <p className="text-[#5F6368]">
                    {detail?.contact_info?.unmask_instructions ||
                      'Contact details are masked until you initiate a connection or service request.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 mt-2 font-mono text-[#202124]">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-[#5F6368]" />
                      {detail?.contact_info?.phone || '+91 ••••• ••••'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-[#5F6368]" />
                      {detail?.contact_info?.email || '••••••@legalnet.in'}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#DADCE0] bg-[#F8F9FA] flex flex-wrap items-center justify-between gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                onClose()
                navigate('/messages')
              }}
            >
              <MessageSquare className="w-3.5 h-3.5 mr-1.5 text-[#1A73E8]" />
              Connect
            </Button>
            <Button
              variant="brand"
              size="sm"
              onClick={() => {
                onClose()
                navigate('/services')
              }}
            >
              <Scale className="w-3.5 h-3.5 mr-1.5" />
              Request Service
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
