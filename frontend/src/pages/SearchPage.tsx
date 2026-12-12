import React, { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Sparkles,
  AlertCircle,
  Loader2,
  Search as SearchIcon,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { CandidateResultCard } from '@/components/search/CandidateResultCard'
import { AdvocateFilterPanel, AdvocateFilters } from '@/components/search/AdvocateFilterPanel'
import { DiscoveryResponse, RecommendedCandidate } from '@/types'
import { api } from '@/lib/api'

export const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const initialQuery = searchParams.get('q') || ''

  const [query, setQuery] = useState(initialQuery)
  const [appliedQuery, setAppliedQuery] = useState(initialQuery)
  const [filters, setFilters] = useState<AdvocateFilters>({
    districts: [],
    barAssociations: [],
    years: [],
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DiscoveryResponse | null>(null)

  const executeSearch = useCallback(
    async (qText: string, activeFilters: AdvocateFilters) => {
      const q = qText.trim()
      const hasFilters =
        activeFilters.districts.length > 0 ||
        activeFilters.barAssociations.length > 0 ||
        activeFilters.years.length > 0

      if (!q && !hasFilters) {
        // Load default 1000 live advocates from DB when no query/filter is entered
        setLoading(true)
        setError(null)
        try {
          const dirRes = await api.get('/directory', { params: { limit: 1000, offset: 0 } })
          const rows = dirRes.data || []
          const candidates: RecommendedCandidate[] = rows.map((rec: any) => ({
            profile_id: rec.id,
            full_name: rec.full_name,
            enrollment_number: rec.enrollment_number,
            primary_district: rec.district_name || rec.district,
            years_of_experience: undefined,
            confidence_score: 0.9,
            confidence_tier: 'HIGH',
            matching_practice_areas: [],
            matching_courts: rec.bar_association_name ? [rec.bar_association_name] : [],
            matching_services: [],
            grounding_reasons: [
              {
                claim: `Enrolled in Tamil Nadu Bar Council (${rec.enrollment_number})`,
                source_field: 'directory',
                verified: Boolean(rec.is_claimed),
              },
            ],
            information_gaps: [],
            is_bar_verified: Boolean(rec.is_claimed),
          }))
          setResult({
            query: '',
            interpreted_intent: {
              raw_query: '',
              practice_areas: [],
              court_names: [],
              districts: [],
              service_names: [],
              urgency_tier: 'NORMAL',
              reasoning_summary: 'Showing 1,000 live Bar Council advocates (type or check filters to narrow)',
            },
            total_matches: candidates.length,
            candidates,
            search_mode: 'deterministic_grounded',
          })
        } catch (err) {
          console.error(err)
          setError('Could not fetch advocates from database.')
        } finally {
          setLoading(false)
        }
        return
      }

      setLoading(true)
      setError(null)

      try {
        const response = await api.post('/ai/ask-network', {
          query: q,
          include_unclaimed: true,
          limit: 1000,
          districts: activeFilters.districts.length > 0 ? activeFilters.districts : undefined,
          bar_associations:
            activeFilters.barAssociations.length > 0 ? activeFilters.barAssociations : undefined,
          years: activeFilters.years.length > 0 ? activeFilters.years : undefined,
        })
        const data = response.data

        const parsedPA = data.parsed_parameters?.practice_area || ''
        const parsedLoc =
          activeFilters.districts.length > 0
            ? activeFilters.districts.join(', ')
            : data.parsed_parameters?.location || ''
        const parsedSvc = data.parsed_parameters?.service_required || ''

        const transformedCandidates: RecommendedCandidate[] = (data.recommendations || []).map(
          (rec: any) => ({
            profile_id: rec.profile_id,
            full_name: rec.full_name,
            enrollment_number: rec.enrollment_number,
            primary_district: rec.district,
            years_of_experience: rec.years_experience,
            confidence_score: 0.9,
            confidence_tier: rec.confidence || 'HIGH',
            matching_practice_areas: parsedPA ? [parsedPA] : [],
            matching_courts: rec.primary_court
              ? [rec.primary_court]
              : rec.bar_association
              ? [rec.bar_association]
              : [],
            matching_services: parsedSvc ? [parsedSvc] : [],
            grounding_reasons: (rec.match_reasons || []).map((r: string) => ({
              claim: r,
              source_field: rec.source_type || 'profile',
              verified: Boolean(rec.is_verified),
            })),
            information_gaps: rec.missing_information || [],
            is_bar_verified: Boolean(rec.is_verified),
          })
        )

        setResult({
          query: q,
          interpreted_intent: {
            raw_query: q,
            practice_areas: parsedPA ? [parsedPA] : [],
            court_names: data.parsed_parameters?.court ? [data.parsed_parameters.court] : [],
            districts: parsedLoc ? [parsedLoc] : [],
            service_names: parsedSvc ? [parsedSvc] : [],
            urgency_tier: 'NORMAL',
            reasoning_summary: q
              ? `Matched database records for "${q}"`
              : 'Filtered live Bar Council database records',
          },
          total_matches: transformedCandidates.length,
          candidates: transformedCandidates,
          search_mode: 'deterministic_grounded',
        })
      } catch (err) {
        console.error(err)
        setError('Could not fetch advocates from database. Please ensure the backend is running.')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  // Fetch from DB on submit (appliedQuery) or when checkbox filters change
  useEffect(() => {
    executeSearch(appliedQuery, filters)
  }, [appliedQuery, filters, executeSearch])

  const sampleQueries = [
    'Find a criminal lawyer in Salem',
    'Abdul Hadhi',
    'Chennai Madras High Court',
    'Madurai Bar Association',
  ]

  const hasActiveFilters =
    filters.districts.length > 0 ||
    filters.barAssociations.length > 0 ||
    filters.years.length > 0

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Top Search Input Bar */}
      <div className="bg-white rounded-xl border border-[#DADCE0] border-t-4 border-t-[#C70234] p-4 shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const next = query.trim()
            if (next === appliedQuery) {
              executeSearch(next, filters)
            } else {
              setAppliedQuery(next)
            }
          }}
          className="space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#A142F4] bg-[#F3E8FD] px-2.5 py-1 rounded-full border border-[#A142F4]/20 flex items-center">
              <Sparkles className="w-3.5 h-3.5 mr-1.5 text-[#A142F4]" />
              Live Advocate Search &amp; Filters
            </span>
            {(query || appliedQuery || hasActiveFilters) && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setAppliedQuery('')
                  setFilters({ districts: [], barAssociations: [], years: [] })
                }}
                className="text-xs text-[#1A73E8] hover:underline font-semibold"
              >
                Reset All
              </button>
            )}
          </div>

          <div className="relative">
            <SearchIcon className="w-4 h-4 text-[#80868B] absolute left-3 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search advocates by name, enrollment no, district, court, or legal requirement..."
              className="w-full pl-9 pr-24 sm:pr-32 py-2.5 bg-white border border-[#DADCE0] rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#1A73E8] focus:border-[#1A73E8] text-[#202124] placeholder-[#80868B]"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="absolute right-1.5 top-1.5 h-8 px-4 text-xs font-semibold"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Searching...
                </>
              ) : (
                'Search'
              )}
            </Button>
          </div>

          {/* Sample Prompts */}
          <div className="flex items-center flex-wrap gap-1.5 text-xs">
            <span className="text-[#5F6368] font-medium mr-1">Try:</span>
            {sampleQueries.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setQuery(sample)
                  setAppliedQuery(sample)
                }}
                className="bg-[#F5F7FB] hover:bg-[#E8F0FE] text-[#5F6368] hover:text-[#1A73E8] px-2.5 py-1 rounded-lg border border-[#DADCE0] transition-colors"
              >
                &ldquo;{sample}&rdquo;
              </button>
            ))}
          </div>
        </form>
      </div>

      {/* Main Content: Checkbox Filter Sidebar + Live Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-3">
          <AdvocateFilterPanel filters={filters} searchQuery={appliedQuery} onChange={setFilters} />
        </div>

        <div className="lg:col-span-9 space-y-4">
          {/* Active Filter Chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#DADCE0] rounded-xl px-3.5 py-2.5 text-xs">
              <span className="text-[#5F6368] font-semibold mr-1">Active:</span>
              {filters.districts.map((d) => (
                <span
                  key={`d-${d}`}
                  className="inline-flex items-center gap-1 bg-[#E8F0FE] text-[#1A73E8] px-2.5 py-0.5 rounded-full font-medium"
                >
                  {d}
                  <button
                    type="button"
                    onClick={() =>
                      setFilters({ ...filters, districts: filters.districts.filter((x) => x !== d) })
                    }
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {filters.barAssociations.map((b) => (
                <span
                  key={`b-${b}`}
                  className="inline-flex items-center gap-1 bg-[#FCE8EF] text-[#C70234] px-2.5 py-0.5 rounded-full font-medium"
                >
                  {b}
                  <button
                    type="button"
                    onClick={() =>
                      setFilters({
                        ...filters,
                        barAssociations: filters.barAssociations.filter((x) => x !== b),
                      })
                    }
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {filters.years.map((y) => (
                <span
                  key={`y-${y}`}
                  className="inline-flex items-center gap-1 bg-[#E6F4EA] text-[#188038] px-2.5 py-0.5 rounded-full font-mono font-medium"
                >
                  {y}
                  <button
                    type="button"
                    onClick={() =>
                      setFilters({ ...filters, years: filters.years.filter((x) => x !== y) })
                    }
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-[#C62828] p-4 rounded-xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#C62828]" />
              <span>{error}</span>
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="bg-white rounded-2xl border border-[#DADCE0] p-10 text-center text-xs text-[#5F6368] flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#1A73E8]" />
              <span>Fetching matching advocates from database...</span>
            </div>
          )}

          {/* Results */}
          {!loading && result && (
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-[#DADCE0] px-4 py-3 flex items-center justify-between text-xs">
                <span className="text-[#5F6368]">{result.interpreted_intent.reasoning_summary}</span>
                <span className="font-bold text-[#1A73E8] shrink-0 ml-2">
                  {result.total_matches} advocates shown
                </span>
              </div>

              {result.candidates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.candidates.map((cand) => (
                    <CandidateResultCard key={cand.profile_id} candidate={cand} />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-[#DADCE0] p-10 text-center text-sm text-[#5F6368]">
                  No matching advocates found. Try adjusting your search text or checkbox filters.
                </div>
              )}
            </div>
          )}

          {/* Initial Empty Prompt */}
          {!loading && !result && !error && (
            <div className="bg-white rounded-2xl border border-[#DADCE0] p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#202124]">
                Search across 80,600+ Tamil Nadu Bar Council advocates
              </p>
              <p className="text-xs text-[#5F6368]">
                Type a name, enrollment number, or legal requirement above, or check District, Bar Association, or Enrollment Year filters on the left.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
