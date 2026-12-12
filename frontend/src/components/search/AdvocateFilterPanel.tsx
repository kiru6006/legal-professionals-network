import React, { useEffect, useState } from 'react'
import { Filter, ChevronDown, ChevronUp, X, Search } from 'lucide-react'
import { api } from '@/lib/api'

export interface AdvocateFilters {
  districts: string[]
  barAssociations: string[]
  years: number[]
}

interface FacetCount {
  name: string
  count: number
}

interface YearCount {
  year: number
  count: number
}

interface AdvocateFilterPanelProps {
  filters: AdvocateFilters
  onChange: (next: AdvocateFilters) => void
}

export const AdvocateFilterPanel: React.FC<AdvocateFilterPanelProps> = ({
  filters,
  onChange,
}) => {
  const [districts, setDistricts] = useState<FacetCount[]>([])
  const [barAssociations, setBarAssociations] = useState<FacetCount[]>([])
  const [years, setYears] = useState<YearCount[]>([])
  const [loading, setLoading] = useState(true)

  const [districtSearch, setDistrictSearch] = useState('')
  const [barSearch, setBarSearch] = useState('')
  const [yearSearch, setYearSearch] = useState('')
  const [showAllBars, setShowAllBars] = useState(false)

  const [mobileExpanded, setMobileExpanded] = useState(false)
  const [openSections, setOpenSections] = useState({
    districts: true,
    bars: true,
    years: true,
  })

  useEffect(() => {
    let active = true
    const fetchFacets = async () => {
      try {
        setLoading(true)
        const params: Record<string, string> = {}
        if (filters.districts.length > 0) {
          params.districts = filters.districts.join(',')
        }
        const res = await api.get('/directory/facets', { params })
        if (!active) return
        setDistricts(res.data.districts || [])
        setBarAssociations(res.data.bar_associations || [])
        setYears(res.data.years || [])
      } catch (err) {
        console.error('Failed to load filter facets', err)
      } finally {
        if (active) setLoading(false)
      }
    }
    fetchFacets()
    return () => {
      active = false
    }
  }, [filters.districts.join(',')])

  const activeCount =
    filters.districts.length + filters.barAssociations.length + filters.years.length

  const toggleDistrict = (name: string) => {
    const exists = filters.districts.includes(name)
    const next = exists
      ? filters.districts.filter((d) => d !== name)
      : [...filters.districts, name]
    onChange({ ...filters, districts: next })
  }

  const toggleBar = (name: string) => {
    const exists = filters.barAssociations.includes(name)
    const next = exists
      ? filters.barAssociations.filter((b) => b !== name)
      : [...filters.barAssociations, name]
    onChange({ ...filters, barAssociations: next })
  }

  const toggleYear = (yr: number) => {
    const exists = filters.years.includes(yr)
    const next = exists
      ? filters.years.filter((y) => y !== yr)
      : [...filters.years, yr]
    onChange({ ...filters, years: next })
  }

  const clearAll = () => {
    onChange({ districts: [], barAssociations: [], years: [] })
  }

  const filteredDistricts = districts.filter((d) =>
    d.name.toLowerCase().includes(districtSearch.toLowerCase())
  )
  const filteredBars = barAssociations.filter((b) =>
    b.name.toLowerCase().includes(barSearch.toLowerCase())
  )
  const visibleBars = barSearch.trim() || showAllBars ? filteredBars : filteredBars.slice(0, 100)
  const filteredYears = years.filter((y) =>
    String(y.year).includes(yearSearch.trim())
  )

  return (
    <aside className="bg-white rounded-2xl border border-[#DADCE0] shadow-xs overflow-hidden">
      {/* Header (acts as collapsible toggle on mobile) */}
      <div className="px-3.5 py-2.5 border-b border-[#DADCE0] flex items-center justify-between bg-[#F8F9FA]">
        <button
          type="button"
          onClick={() => setMobileExpanded((v) => !v)}
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#202124] lg:pointer-events-none"
        >
          <Filter className="w-3.5 h-3.5 text-[#C70234]" />
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="bg-[#C70234] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {activeCount}
            </span>
          )}
          <span className="lg:hidden text-[#5F6368] ml-1">
            {mobileExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="text-[11px] font-semibold text-[#C70234] hover:underline flex items-center gap-0.5"
          >
            <X className="w-3 h-3" />
            Clear All
          </button>
        )}
      </div>

      {/* Filter Sections */}
      <div className={`${mobileExpanded ? 'block' : 'hidden lg:block'} divide-y divide-[#DADCE0]`}>
        {/* 1. District Checkboxes */}
        <div className="p-2.5 space-y-2">
          <button
            type="button"
            onClick={() => setOpenSections((s) => ({ ...s, districts: !s.districts }))}
            className="w-full flex items-center justify-between text-xs font-bold text-[#202124]"
          >
            <span>District ({filters.districts.length || districts.length})</span>
            {openSections.districts ? <ChevronUp className="w-3.5 h-3.5 text-[#5F6368]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#5F6368]" />}
          </button>

          {openSections.districts && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#80868B] absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={districtSearch}
                  onChange={(e) => setDistrictSearch(e.target.value)}
                  placeholder="Find district..."
                  className="w-full pl-7 pr-2 py-1.5 text-xs border border-[#DADCE0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
                />
              </div>
              <div className="max-h-36 overflow-y-auto space-y-0.5 pr-1">
                {loading && districts.length === 0 ? (
                  <p className="text-[11px] text-[#80868B] py-1">Loading districts...</p>
                ) : filteredDistricts.length === 0 ? (
                  <p className="text-[11px] text-[#80868B] py-1">No matching districts</p>
                ) : (
                  filteredDistricts.map((d) => (
                    <label
                      key={d.name}
                      className="flex items-center justify-between gap-2 text-xs text-[#202124] hover:bg-[#F5F7FB] px-1.5 py-1 rounded cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={filters.districts.includes(d.name)}
                          onChange={() => toggleDistrict(d.name)}
                          className="rounded border-[#DADCE0] text-[#C70234] focus:ring-[#C70234] shrink-0"
                        />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <span className="text-[10px] font-mono text-[#80868B] shrink-0">{d.count}</span>
                    </label>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {/* 2. Bar Association Checkboxes */}
        <div className="p-2.5 space-y-2">
          <button
            type="button"
            onClick={() => setOpenSections((s) => ({ ...s, bars: !s.bars }))}
            className="w-full flex items-center justify-between text-xs font-bold text-[#202124]"
          >
            <span>Bar Association ({filters.barAssociations.length || barAssociations.length})</span>
            {openSections.bars ? <ChevronUp className="w-3.5 h-3.5 text-[#5F6368]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#5F6368]" />}
          </button>

          {openSections.bars && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#80868B] absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={barSearch}
                  onChange={(e) => setBarSearch(e.target.value)}
                  placeholder="Find bar association..."
                  className="w-full pl-7 pr-2 py-1.5 text-xs border border-[#DADCE0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
                />
              </div>
              <div className="max-h-40 overflow-y-auto space-y-0.5 pr-1">
                {loading && barAssociations.length === 0 ? (
                  <p className="text-[11px] text-[#80868B] py-1">Loading associations...</p>
                ) : filteredBars.length === 0 ? (
                  <p className="text-[11px] text-[#80868B] py-1">No matching bar associations</p>
                ) : (
                  visibleBars.map((b) => (
                    <label
                      key={b.name}
                      className="flex items-center justify-between gap-2 text-xs text-[#202124] hover:bg-[#F5F7FB] px-1.5 py-1 rounded cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={filters.barAssociations.includes(b.name)}
                          onChange={() => toggleBar(b.name)}
                          className="rounded border-[#DADCE0] text-[#C70234] focus:ring-[#C70234] shrink-0"
                        />
                        <span className="truncate" title={b.name}>{b.name}</span>
                      </span>
                      <span className="text-[10px] font-mono text-[#80868B] shrink-0">{b.count}</span>
                    </label>
                  ))
                )}
                {!barSearch.trim() && filteredBars.length > 100 && (
                  <button
                    type="button"
                    onClick={() => setShowAllBars((v) => !v)}
                    className="w-full text-center text-[11px] font-semibold text-[#1A73E8] hover:underline py-1.5"
                  >
                    {showAllBars
                      ? 'Show top 100'
                      : `Show all ${filteredBars.length} bar associations`}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* 3. Enrollment Year Checkboxes */}
        <div className="p-2.5 space-y-2">
          <button
            type="button"
            onClick={() => setOpenSections((s) => ({ ...s, years: !s.years }))}
            className="w-full flex items-center justify-between text-xs font-bold text-[#202124]"
          >
            <span>Enrollment Year ({filters.years.length || years.length})</span>
            {openSections.years ? <ChevronUp className="w-3.5 h-3.5 text-[#5F6368]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#5F6368]" />}
          </button>

          {openSections.years && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#80868B] absolute left-2.5 top-2" />
                <input
                  type="text"
                  value={yearSearch}
                  onChange={(e) => setYearSearch(e.target.value)}
                  placeholder="Find year (e.g. 2020)..."
                  className="w-full pl-7 pr-2 py-1.5 text-xs border border-[#DADCE0] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#1A73E8]"
                />
              </div>
              <div className="max-h-32 overflow-y-auto space-y-0.5 pr-1">
                {loading && years.length === 0 ? (
                  <p className="text-[11px] text-[#80868B] py-1">Loading years...</p>
                ) : filteredYears.length === 0 ? (
                  <p className="text-[11px] text-[#80868B] py-1">No matching years</p>
                ) : (
                  filteredYears.map((y) => (
                    <label
                      key={y.year}
                      className="flex items-center justify-between gap-2 text-xs text-[#202124] hover:bg-[#F5F7FB] px-1.5 py-1 rounded cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={filters.years.includes(y.year)}
                          onChange={() => toggleYear(y.year)}
                          className="rounded border-[#DADCE0] text-[#C70234] focus:ring-[#C70234] shrink-0"
                        />
                        <span className="font-mono">{y.year}</span>
                      </span>
                      <span className="text-[10px] font-mono text-[#80868B]">{y.count}</span>
                    </label>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  )
}
