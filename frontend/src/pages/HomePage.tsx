import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  Sparkles,
  Scale,
  Users,
  Briefcase,
  MessageSquare,
  Activity,
  User,
  FileText,
  BookOpen,
  ChevronRight,
  Building2,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import legalTaxonomy from '@/data/legalTaxonomy.json'
import { DATASET_STATS, type DatasetStats } from '@/lib/datasetStats'
import { api } from '@/lib/api'

export const HomePage: React.FC = () => {
  const navigate = useNavigate()
  const [naturalQuery, setNaturalQuery] = useState('')
  const [claimQuery, setClaimQuery] = useState('')
  const [liveStats, setLiveStats] = useState<DatasetStats>(DATASET_STATS)

  useEffect(() => {
    let active = true
    api
      .get('/directory/facets')
      .then((res) => {
        if (!active || !res.data) return
        const districts = res.data.districts || []
        const bars = res.data.bar_associations || []
        const years = res.data.years || []
        const totalAdv = districts.reduce((sum: number, d: { count: number }) => sum + (d.count || 0), 0)
        if (totalAdv > 0) {
          setLiveStats({
            total_advocates: totalAdv,
            total_districts: districts.length,
            total_bars: bars.length,
            total_years: years.length,
          })
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!naturalQuery.trim()) return
    navigate(`/search?q=${encodeURIComponent(naturalQuery.trim())}`)
  }

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = claimQuery.trim()
    navigate(q ? `/directory?q=${encodeURIComponent(q)}` : '/directory')
  }

  const quickQueries = [
    'Criminal lawyer in Salem',
    'Madras High Court',
    'POCSO Sessions Court',
    'Family law Coimbatore',
    'NCLT Corporate Chennai',
  ]

  const stats = [
    { label: 'Bar Council Advocates', value: liveStats.total_advocates.toLocaleString(), to: '/directory' },
    { label: 'Districts', value: liveStats.total_districts.toLocaleString(), to: '/directory' },
    { label: 'Bar Associations', value: liveStats.total_bars.toLocaleString(), to: '/directory' },
    { label: 'Practice Areas', value: String(legalTaxonomy.practice_areas.length), to: '/network' },
    {
      label: 'Courts & Forums',
      value: String(legalTaxonomy.courts_and_forums.reduce((a, c) => a + c.forums.length, 0)),
      to: '/services',
    },
  ]

  const platformCategories = [
    {
      title: 'Discovery & Registry',
      badge: 'FIND',
      accent: 'text-[#C70234] bg-[#FCE8EF]',
      items: [
        {
          label: 'Live Advocate Search',
          desc: 'Natural-language search with District, Bar & Year filters',
          path: '/search',
          icon: Search,
        },
        {
          label: 'Tamil Nadu Bar Directory',
          desc: 'Official Bar rolls · 1,000/page, claim & verify',
          path: '/directory',
          icon: Scale,
        },
        {
          label: 'My Network & Circles',
          desc: 'Colleagues, pending invites & practice circles',
          path: '/network',
          icon: Users,
        },
      ],
    },
    {
      title: 'Services & Counsel',
      badge: 'ENGAGE',
      accent: 'text-[#1A73E8] bg-[#E8F0FE]',
      items: [
        {
          label: 'Legal Services Hub',
          desc: 'Court appearance, opinion, drafting, RERA & Pro Bono',
          path: '/services',
          icon: Briefcase,
        },
        {
          label: '1-on-1 Peer Messaging',
          desc: 'Direct consultation threads & referral briefings',
          path: '/messages',
          icon: MessageSquare,
        },
        {
          label: 'AI Profile Setup',
          desc: 'Extract practice areas & courts from bio or CV',
          path: '/profile/ai-assist',
          icon: FileText,
        },
      ],
    },
    {
      title: 'Community & Governance',
      badge: 'TRUST',
      accent: 'text-[#188038] bg-[#E6F4EA]',
      items: [
        {
          label: 'Practice Discussions',
          desc: 'Peer case-law forums & on-demand AI summaries',
          path: '/community',
          icon: BookOpen,
        },
        {
          label: 'Activity, Requests & AI Audit',
          desc: 'Latest service requests, notifications & AI logs',
          path: '/activity',
          icon: Activity,
        },
        {
          label: 'My Profile & Privacy',
          desc: 'Bar enrollment, contact masking & AI preferences',
          path: '/profile',
          icon: User,
        },
      ],
    },
  ]

  const keyForums = [
    'High Court (Principal Seat / Bench)',
    'District & Sessions Court',
    'Special Court (POCSO)',
    'Special Court (NDPS)',
    'Family Court',
    'Commercial Court',
    'National Company Law Tribunal (NCLT)',
    'Debt Recovery Tribunal (DRT)',
    'Real Estate Regulatory Authority (RERA)',
    'Income Tax Appellate Tribunal (ITAT)',
    'National Green Tribunal (NGT)',
    'Labour Court & Industrial Tribunal',
  ]

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* 1. COMPACT COMMAND CENTER HERO */}
      <section className="bg-white rounded-2xl border border-[#DADCE0] border-t-4 border-t-[#C70234] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#202124] tracking-tight">
              Welcome, Kirubakaran
            </h1>
            <p className="text-[11px] text-[#5F6368]">
              Senior Advocate · Tamil Nadu Bar Council (<span className="font-mono">TN/2015/12345</span>)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to="/directory">
              <Button variant="secondary" size="sm" className="h-8 text-xs">
                <Scale className="w-3.5 h-3.5 mr-1 text-[#C70234]" />
                Bar Directory
              </Button>
            </Link>
            <Link to="/services">
              <Button variant="brand" size="sm" className="h-8 text-xs">
                <Briefcase className="w-3.5 h-3.5 mr-1" />
                Request Service
              </Button>
            </Link>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="w-4 h-4 text-[#80868B] absolute left-3.5 top-3" />
          <input
            type="text"
            value={naturalQuery}
            onChange={(e) => setNaturalQuery(e.target.value)}
            placeholder={`Describe what you need or search ${liveStats.total_advocates.toLocaleString()} advocates by name, district, court, or roll no...`}
            className="w-full pl-10 pr-28 py-2.5 text-xs sm:text-sm bg-[#F8F9FA] focus:bg-white border border-[#DADCE0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8] text-[#202124] placeholder-[#80868B]"
          />
          <Button
            type="submit"
            variant="primary"
            className="absolute right-1.5 top-1.5 h-8 px-4 text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            Search
          </Button>
        </form>

        <div className="flex items-center flex-wrap gap-1.5 text-[11px]">
          <span className="text-[#80868B] font-semibold mr-1">Quick:</span>
          {quickQueries.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => navigate(`/search?q=${encodeURIComponent(q)}`)}
              className="px-2.5 py-1 rounded-full bg-[#F5F7FB] hover:bg-[#E8F0FE] text-[#5F6368] hover:text-[#1A73E8] border border-[#DADCE0] transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* 2. CLAIM YOUR BAR COUNCIL PROFILE BANNER */}
      <section className="bg-[#E6F4EA]/70 border border-[#34A853]/30 rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#188038] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-[#134E26]">
              Claim &amp; Verify Your Bar Council Profile
            </h2>
            <p className="text-[11px] text-[#1E6F3A]">
              Already enrolled in the Tamil Nadu Bar Council? Look up your name or roll number across {liveStats.total_advocates.toLocaleString()} records to claim your verified badge.
            </p>
          </div>
        </div>

        <form onSubmit={handleClaimSubmit} className="flex items-center gap-2 shrink-0 w-full md:w-auto">
          <input
            type="text"
            value={claimQuery}
            onChange={(e) => setClaimQuery(e.target.value)}
            placeholder="Name or Roll No (e.g. TN/9/1988)"
            className="flex-1 md:w-60 px-3 py-1.5 text-xs bg-white border border-[#34A853]/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#188038] text-[#202124]"
          />
          <Button
            type="submit"
            size="sm"
            className="h-8 px-3.5 text-xs bg-[#188038] hover:bg-emerald-700 text-white shrink-0"
          >
            Claim Profile →
          </Button>
        </form>
      </section>

      {/* 3. LIVE NETWORK PULSE STRIP */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {stats.map((st) => (
          <Link
            key={st.label}
            to={st.to}
            className="bg-white rounded-xl border border-[#DADCE0] px-3.5 py-2.5 hover:border-[#1A73E8] transition-colors flex flex-col"
          >
            <span className="text-base sm:text-lg font-bold font-mono text-[#202124]">
              {st.value}
            </span>
            <span className="text-[11px] text-[#5F6368]">{st.label}</span>
          </Link>
        ))}
      </section>

      {/* 3. CATEGORIZED PLATFORM HUB */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {platformCategories.map((cat) => (
          <div
            key={cat.title}
            className="bg-white rounded-2xl border border-[#DADCE0] p-4 shadow-xs space-y-2.5"
          >
            <div className="flex items-center justify-between border-b border-[#F1F3F4] pb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#202124]">
                {cat.title}
              </h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cat.accent}`}>
                {cat.badge}
              </span>
            </div>

            <div className="space-y-1">
              {cat.items.map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className="flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-[#F5F7FB] transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#F8F9FA] border border-[#DADCE0] flex items-center justify-center text-[#5F6368] group-hover:text-[#C70234] group-hover:border-[#C70234]/30 shrink-0 transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#202124] group-hover:text-[#1A73E8] truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[#80868B] truncate">{item.desc}</div>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-[#80868B] group-hover:text-[#1A73E8] shrink-0" />
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </section>

      {/* 4. SERVICES & KEY COURTS QUICK JUMP */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DADCE0] p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#202124] flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#1A73E8]" />
              Available Services ({legalTaxonomy.service_types.length})
            </h2>
            <Link to="/services" className="text-[11px] font-semibold text-[#1A73E8] hover:underline">
              Open Hub →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {legalTaxonomy.service_types.map((svc) => (
              <Link
                key={svc.id}
                to="/services"
                className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-[#E8F0FE]/50 hover:bg-[#E8F0FE] text-[#1A73E8] border border-[#1A73E8]/20 truncate transition-colors"
              >
                {svc.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#DADCE0] p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#202124] flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#A142F4]" />
              Jump by Court or Special Forum
            </h2>
            <Link to="/services" className="text-[11px] font-semibold text-[#1A73E8] hover:underline">
              All 38 Forums →
            </Link>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {keyForums.map((forum) => (
              <Link
                key={forum}
                to={`/search?q=${encodeURIComponent(forum)}`}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-[#F3E8FD]/60 hover:bg-[#F3E8FD] text-[#7B1FA2] border border-[#A142F4]/20 transition-colors"
              >
                {forum}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
