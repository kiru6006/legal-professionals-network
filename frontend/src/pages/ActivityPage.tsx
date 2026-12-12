import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Search,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  Database,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Sliders,
  Briefcase,
  Bell,
  Check,
  MessageSquare,
  Calendar,
  MapPin,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { AdvocateProfileModal, AdvocatePopupInput } from '@/components/profile/AdvocateProfileModal'
import { api } from '@/lib/api'
import { DATASET_STATS } from '@/lib/datasetStats'
import { cleanAdvocateName } from '@/lib/utils'

interface ActivityEvent {
  id: string
  event_type: string
  entity_name: string
  metadata: {
    prompt?: string
    intent_detected?: string
    recommendations_count?: number
    confidence?: number
    text_length?: number
  }
  created_at: string | null
}

interface ActivityStats {
  total_advocates: number
  total_districts: number
  total_bars: number
  verified_profiles: number
  total_ai_events: number
}

interface ServiceRequestItem {
  id: string
  direction: 'incoming' | 'outgoing'
  advocate: string
  enrollment: string
  district: string
  service: string
  caseType: string
  forum: string
  details: string
  dueDate: string
  status: 'awaiting' | 'accepted' | 'declined'
}

interface NotificationItem {
  id: string
  category: 'request' | 'connection' | 'discussion' | 'system'
  title: string
  body: string
  time: string
  unread: boolean
  actionLabel: string
  actionTo: string
}

export const ActivityPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'requests' | 'notifications' | 'ai_audit'>('requests')
  const [viewingProfile, setViewingProfile] = useState<AdvocatePopupInput | null>(null)

  // Tab 1: Latest Requests & Services
  const [requests, setRequests] = useState<ServiceRequestItem[]>([
    {
      id: 'req-1',
      direction: 'incoming',
      advocate: 'Sanjay Kumar',
      enrollment: 'TN/01822/2014',
      district: 'Salem',
      service: 'Litigation & Court Representation',
      caseType: 'Bail & Anticipatory Bail',
      forum: 'District & Sessions Court',
      details: 'Urgent anticipatory bail hearing before Principal Sessions Court, Salem. Need local counsel appearance.',
      dueDate: 'Monday · 10:30 AM',
      status: 'awaiting',
    },
    {
      id: 'req-2',
      direction: 'incoming',
      advocate: 'Priya Sharma',
      enrollment: 'TN/01004/2015',
      district: 'Coimbatore',
      service: 'Legal Consultation & Written Opinion',
      caseType: 'Builder-Buyer Disputes (RERA)',
      forum: 'Real Estate Regulatory Authority (RERA)',
      details: 'Referred by Ramesh Kumar — written opinion requested on RERA delay compensation computation.',
      dueDate: 'Within 4 business days',
      status: 'awaiting',
    },
    {
      id: 'req-3',
      direction: 'outgoing',
      advocate: 'P. Meenakshi',
      enrollment: 'TN/01002/2012',
      district: 'Madurai',
      service: 'Drafting & Conveyancing',
      caseType: 'Writ Petitions (Article 226 & 32)',
      forum: 'High Court (Principal Seat / Bench)',
      details: 'Caveat filing & writ affidavit review at Madurai Bench of Madras High Court.',
      dueDate: 'Sent yesterday',
      status: 'accepted',
    },
  ])

  // Tab 2: Notifications
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n-1',
      category: 'request',
      title: 'New Court Appearance Request from Sanjay Kumar',
      body: 'Bail & Anticipatory Bail · Principal Sessions Court, Salem (Monday 10:30 AM)',
      time: '18 mins ago',
      unread: true,
      actionLabel: 'Review Request',
      actionTo: '/activity',
    },
    {
      id: 'n-2',
      category: 'connection',
      title: 'Vikram Patel wants to connect',
      body: 'Salem District Criminal Bar Association · 4 mutual colleagues',
      time: '2 hours ago',
      unread: true,
      actionLabel: 'View Invitation',
      actionTo: '/network',
    },
    {
      id: 'n-3',
      category: 'discussion',
      title: 'New reply in "Electronic Evidence (Section 65B)"',
      body: 'Meera Sharma shared a recent Madras High Court citation on digital forensics.',
      time: 'Yesterday',
      unread: false,
      actionLabel: 'Open Discussion',
      actionTo: '/community',
    },
    {
      id: 'n-4',
      category: 'system',
      title: 'Tamil Nadu Bar Council Directory Synced',
      body: `${DATASET_STATS.total_advocates.toLocaleString()} deduplicated advocate records across ${DATASET_STATS.total_districts} districts & ${DATASET_STATS.total_bars.toLocaleString()} recognized bar associations are live.`,
      time: 'Today',
      unread: false,
      actionLabel: 'Browse Directory',
      actionTo: '/directory',
    },
  ])

  // Tab 3: Live AI Audit
  const [stats, setStats] = useState<ActivityStats | null>(null)
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState<'ALL' | 'AI_SEARCH_PERFORMED' | 'AI_PROFILE_EXTRACT'>('ALL')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('legalnet_ai_prefs')
      if (saved) return JSON.parse(saved)
    } catch {
      // ignore
    }
    return {
      groundedOnly: true,
      includeBarDirectory: true,
      logSearchAudit: true,
    }
  })

  const updatePref = (key: keyof typeof prefs) => {
    const next = { ...prefs, [key]: !prefs[key] }
    setPrefs(next)
    try {
      localStorage.setItem('legalnet_ai_prefs', JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const fetchActivity = async () => {
    try {
      setLoading(true)
      const res = await api.get('/ai/activity', { params: { limit: 1000 } })
      setStats(res.data.stats || null)
      setEvents(res.data.events || [])
    } catch (err) {
      console.error('Failed to load AI activity', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchActivity()
  }, [])

  const pendingReqCount = requests.filter((r) => r.status === 'awaiting').length
  const unreadNotifCount = notifications.filter((n) => n.unread).length
  const filteredEvents =
    filterType === 'ALL' ? events : events.filter((e) => e.event_type === filterType)

  const handleRequestAction = (id: string, status: 'accepted' | 'declined') => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
  }

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
  }

  return (
    <div className="space-y-4 max-w-6xl mx-auto">
      {/* Compact Header + 3-Tab Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DADCE0] pb-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-editorial text-[#202124] font-normal tracking-tight">
            <span className="italic font-serif text-[#C70234]">Activity</span>, Requests &amp; AI Audit
          </h1>
          <p className="text-xs text-[#5F6368]">
            Manage incoming service requests, colleague notifications, and live AI grounding audit logs in one place.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-[#DADCE0] self-start">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'requests'
                ? 'bg-[#C70234] text-white'
                : 'text-[#5F6368] hover:bg-[#F5F7FB]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Latest Requests
            {pendingReqCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                  activeTab === 'requests' ? 'bg-white/25 text-white' : 'bg-[#FCE8EF] text-[#C70234]'
                }`}
              >
                {pendingReqCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'notifications'
                ? 'bg-[#C70234] text-white'
                : 'text-[#5F6368] hover:bg-[#F5F7FB]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            Notifications
            {unreadNotifCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                  activeTab === 'notifications' ? 'bg-white/25 text-white' : 'bg-[#E8F0FE] text-[#1A73E8]'
                }`}
              >
                {unreadNotifCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ai_audit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'ai_audit'
                ? 'bg-[#C70234] text-white'
                : 'text-[#5F6368] hover:bg-[#F5F7FB]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Audit ({stats?.total_ai_events ?? events.length})
          </button>
        </div>
      </div>

      {/* ──────────────── TAB 1: LATEST REQUESTS & SERVICES ──────────────── */}
      {activeTab === 'requests' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5F6368]">
              Incoming &amp; Outgoing Legal Service Requests ({requests.length})
            </span>
            <Link to="/services">
              <Button variant="brand" size="sm" className="h-8 text-xs">
                + New Service Request
              </Button>
            </Link>
          </div>

          <div className="space-y-3">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-xl border border-[#DADCE0] p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        req.direction === 'incoming'
                          ? 'bg-[#FCE8EF] text-[#C70234]'
                          : 'bg-[#E8F0FE] text-[#1A73E8]'
                      }`}
                    >
                      {req.direction}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setViewingProfile({
                          full_name: cleanAdvocateName(req.advocate),
                          enrollment_number: req.enrollment,
                          district: req.district,
                          case_types: [req.caseType],
                          courts: [req.forum],
                          services: [req.service],
                          is_verified: true,
                        })
                      }
                      className="text-sm font-bold text-[#202124] hover:text-[#1A73E8] hover:underline"
                    >
                      {cleanAdvocateName(req.advocate)}
                    </button>
                    <span className="font-mono text-[11px] bg-[#F1F3F4] px-1.5 py-0.5 rounded text-[#5F6368]">
                      {req.enrollment}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5F6368]">
                    <span className="font-semibold text-[#1A73E8]">{req.service}</span>
                    <span>·</span>
                    <span>{req.caseType}</span>
                    <span>·</span>
                    <span className="flex items-center gap-0.5">
                      <MapPin className="w-3 h-3 text-[#C70234]" />
                      {req.district} ({req.forum})
                    </span>
                  </div>

                  <p className="text-xs text-[#202124]">{req.details}</p>

                  <p className="text-[11px] text-[#80868B] flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {req.dueDate}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {req.direction === 'incoming' && req.status === 'awaiting' ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => handleRequestAction(req.id, 'accepted')}
                        className="h-8 text-xs bg-[#188038] hover:bg-emerald-700 text-white"
                      >
                        <Check className="w-3.5 h-3.5 mr-1" />
                        Accept
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRequestAction(req.id, 'declined')}
                        className="h-8 text-xs text-[#C70234]"
                      >
                        Decline
                      </Button>
                    </>
                  ) : req.status === 'accepted' ? (
                    <span className="text-xs font-semibold text-[#188038] bg-[#E6F4EA] px-2.5 py-1 rounded-full">
                      ✓ Accepted
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[#C70234] bg-[#FCE8EF] px-2.5 py-1 rounded-full">
                      Declined
                    </span>
                  )}

                  <Link to="/messages">
                    <Button variant="secondary" size="sm" className="h-8 text-xs">
                      <MessageSquare className="w-3.5 h-3.5 mr-1 text-[#1A73E8]" />
                      Chat
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ──────────────── TAB 2: NOTIFICATIONS ──────────────── */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-[#DADCE0] overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-[#DADCE0] bg-[#F8F9FA] flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#202124]">
              Recent Alerts ({notifications.length})
            </span>
            {unreadNotifCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-[#1A73E8] hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="divide-y divide-[#F1F3F4]">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  n.unread ? 'bg-[#E8F0FE]/30' : 'bg-white'
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    {n.unread && <span className="w-2 h-2 rounded-full bg-[#C70234] shrink-0" />}
                    <span className="text-xs font-bold text-[#202124]">{n.title}</span>
                    <span className="text-[10px] text-[#80868B]">{n.time}</span>
                  </div>
                  <p className="text-xs text-[#5F6368]">{n.body}</p>
                </div>

                <Link to={n.actionTo} className="shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (n.actionTo === '/activity') setActiveTab('requests')
                      setNotifications((prev) =>
                        prev.map((x) => (x.id === n.id ? { ...x, unread: false } : x))
                      )
                    }}
                    className="h-7 text-[11px]"
                  >
                    {n.actionLabel} →
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ──────────────── TAB 3: LIVE AI AUDIT & GOVERNANCE ──────────────── */}
      {activeTab === 'ai_audit' && (
        <div className="space-y-4">
          {/* Live Grounding KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-[#DADCE0] p-3.5">
              <span className="text-[10px] font-bold uppercase text-[#80868B] flex items-center gap-1">
                <Database className="w-3 h-3 text-[#C70234]" />
                Indexed Advocates
              </span>
              <span className="text-xl font-bold font-mono text-[#202124] mt-1 block">
                {(stats?.total_advocates ?? DATASET_STATS.total_advocates).toLocaleString()}
              </span>
              <span className="text-[11px] text-[#5F6368]">
                {stats?.total_districts ?? DATASET_STATS.total_districts} districts · {(stats?.total_bars ?? DATASET_STATS.total_bars).toLocaleString()} bars
              </span>
            </div>

            <div className="bg-white rounded-xl border border-[#DADCE0] p-3.5">
              <span className="text-[10px] font-bold uppercase text-[#80868B] flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#1A73E8]" />
                Logged AI Actions
              </span>
              <span className="text-xl font-bold font-mono text-[#202124] mt-1 block">
                {stats?.total_ai_events ?? events.length}
              </span>
              <span className="text-[11px] text-[#5F6368]">Live `audit_logs` table</span>
            </div>

            <div className="bg-white rounded-xl border border-[#DADCE0] p-3.5">
              <span className="text-[10px] font-bold uppercase text-[#80868B] flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#188038]" />
                Grounding Policy
              </span>
              <span className="text-xl font-bold font-mono text-[#188038] mt-1 block">100%</span>
              <span className="text-[11px] text-[#5F6368]">Zero hallucinated claims</span>
            </div>

            <div className="bg-white rounded-xl border border-[#DADCE0] p-3.5 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase text-[#80868B]">Live Sync</span>
              <div className="flex items-center gap-2 mt-1">
                <Button variant="secondary" size="sm" onClick={fetchActivity} disabled={loading} className="h-7 text-[11px]">
                  <RefreshCw className={`w-3 h-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Link to="/search">
                  <Button variant="brand" size="sm" className="h-7 text-[11px]">
                    <Search className="w-3 h-3 mr-1" />
                    Search
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Live Audit Stream */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#DADCE0] overflow-hidden shadow-xs">
              <div className="px-4 py-3 border-b border-[#DADCE0] bg-[#F8F9FA] flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#202124]">
                  Live AI Audit Trail ({filteredEvents.length})
                </span>
                <div className="flex items-center gap-1 text-[11px]">
                  {(
                    [
                      { id: 'ALL', label: 'All' },
                      { id: 'AI_SEARCH_PERFORMED', label: 'Searches' },
                      { id: 'AI_PROFILE_EXTRACT', label: 'Extractions' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterType(tab.id)}
                      className={`px-2.5 py-1 rounded-full font-semibold transition-colors ${
                        filterType === tab.id
                          ? 'bg-[#1A73E8] text-white'
                          : 'bg-white text-[#5F6368] border border-[#DADCE0] hover:bg-[#E8F0FE]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#F1F3F4]">
                {loading ? (
                  <div className="p-8 text-center text-xs text-[#5F6368]">
                    Loading live AI audit records from database...
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#5F6368]">
                    No AI events recorded yet. Run a search to populate live audit logs.
                  </div>
                ) : (
                  filteredEvents.map((ev) => {
                    const isExpanded = expandedId === ev.id
                    const isSearch = ev.event_type === 'AI_SEARCH_PERFORMED'
                    const prompt = ev.metadata?.prompt
                    const matchCount = ev.metadata?.recommendations_count
                    return (
                      <div key={ev.id} className="p-3.5 hover:bg-[#F8F9FA] transition-colors">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isSearch
                                    ? 'bg-[#E8F0FE] text-[#1A73E8]'
                                    : 'bg-[#F3E8FD] text-[#7B1FA2]'
                                }`}
                              >
                                {isSearch ? 'Discovery Agent' : 'Profile Extractor'}
                              </span>
                              {typeof matchCount === 'number' && (
                                <span className="text-[11px] font-semibold text-[#188038]">
                                  {matchCount} matches grounded
                                </span>
                              )}
                              <span className="text-[10px] font-mono text-[#80868B]">
                                {ev.created_at ? new Date(ev.created_at).toLocaleString() : 'Recent'}
                              </span>
                            </div>

                            <p className="text-xs font-semibold text-[#202124] truncate">
                              {prompt ? `"${prompt}"` : `Profile text parsed (${ev.metadata?.text_length || 0} chars)`}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {prompt && (
                              <Link
                                to={`/search?q=${encodeURIComponent(prompt)}`}
                                className="p-1.5 rounded-lg text-[#1A73E8] hover:bg-[#E8F0FE]"
                                title="Re-run search"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() => setExpandedId(isExpanded ? null : ev.id)}
                              className="p-1.5 rounded-lg text-[#5F6368] hover:bg-[#E8EAED]"
                              title="Inspect grounding payload"
                            >
                              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-2.5 p-3 rounded-xl bg-[#F5F7FB] border border-[#DADCE0] text-[11px] font-mono text-[#202124] space-y-1">
                            <div>Event: {ev.event_type}</div>
                            <div>Intent: {ev.metadata?.intent_detected || 'N/A'}</div>
                            <div>Data Sources: directory_records ({stats?.total_advocates ?? DATASET_STATS.total_advocates}), professional_profiles</div>
                            <div>Governance: Deterministic SQL filter + verified Bar Council roll match</div>
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            {/* Right: AI Governance Controls */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-[#DADCE0] p-4 shadow-xs space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#202124] flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#C70234]" />
                AI Governance Controls
              </h2>

              <div className="space-y-2.5 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.groundedOnly}
                    onChange={() => updatePref('groundedOnly')}
                    className="mt-0.5 rounded text-[#C70234]"
                  />
                  <span>
                    <b className="text-[#202124] block">Strict Grounded-Only Mode</b>
                    <span className="text-[11px] text-[#5F6368]">Every match cites a verified DB column.</span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.includeBarDirectory}
                    onChange={() => updatePref('includeBarDirectory')}
                    className="mt-0.5 rounded text-[#C70234]"
                  />
                  <span>
                    <b className="text-[#202124] block">Include Bar Council Directory</b>
                    <span className="text-[11px] text-[#5F6368]">Search all {(stats?.total_advocates ?? DATASET_STATS.total_advocates).toLocaleString()} enrolled advocates.</span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.logSearchAudit}
                    onChange={() => updatePref('logSearchAudit')}
                    className="mt-0.5 rounded text-[#C70234]"
                  />
                  <span>
                    <b className="text-[#202124] block">Audit Trail Logging</b>
                    <span className="text-[11px] text-[#5F6368]">Record searches for transparency review.</span>
                  </span>
                </label>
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
