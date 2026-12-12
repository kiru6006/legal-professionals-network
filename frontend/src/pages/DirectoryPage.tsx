import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MapPin, CheckCircle, Award, Search, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { DirectoryRecord } from '@/types'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/Button'
import { CardHighlightedTable, ColumnDef } from '@/components/tables/CardHighlightedTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { AdvocateFilterPanel, AdvocateFilters } from '@/components/search/AdvocateFilterPanel'
import { AdvocateProfileModal, AdvocatePopupInput } from '@/components/profile/AdvocateProfileModal'
import { cleanAdvocateName } from '@/lib/utils'

const PAGE_SIZE = 1000

export const DirectoryPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const [records, setRecords] = useState<DirectoryRecord[]>([])
  const [loading, setLoading] = useState(true)
  const initialQ = searchParams.get('q') || ''
  const [searchQuery, setSearchQuery] = useState(initialQ)
  const [appliedQuery, setAppliedQuery] = useState(initialQ)
  const [filters, setFilters] = useState<AdvocateFilters>({
    districts: [],
    barAssociations: [],
    years: [],
  })
  const [page, setPage] = useState(0)
  const [selectedRecord, setSelectedRecord] = useState<DirectoryRecord | null>(null)
  const [viewingProfile, setViewingProfile] = useState<AdvocatePopupInput | null>(null)
  const [claimSuccess, setClaimSuccess] = useState(false)

  useEffect(() => {
    fetchDirectory(appliedQuery, filters, page)
  }, [appliedQuery, filters, page])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const next = searchQuery.trim()
    setPage(0)
    if (next === appliedQuery) {
      fetchDirectory(next, filters, 0)
    } else {
      setAppliedQuery(next)
    }
  }

  const fetchDirectory = async (q = '', activeFilters: AdvocateFilters = filters, pageNum = 0) => {
    try {
      setLoading(true)
      const params: Record<string, string | number> = {
        limit: PAGE_SIZE,
        offset: pageNum * PAGE_SIZE,
      }
      if (q.trim()) params.q = q.trim()
      if (activeFilters.districts.length > 0) params.districts = activeFilters.districts.join(',')
      if (activeFilters.barAssociations.length > 0) params.bar_associations = activeFilters.barAssociations.join(',')
      if (activeFilters.years.length > 0) params.years = activeFilters.years.join(',')
      const res = await api.get('/directory', { params })
      setRecords(res.data)
    } catch (err) {
      console.error('Error fetching directory records', err)
    } finally {
      setLoading(false)
    }
  }

  const handleClaim = (record: DirectoryRecord) => {
    setSelectedRecord(record)
  }

  const submitClaim = async () => {
    if (!selectedRecord) return
    try {
      await api.post(`/directory/${selectedRecord.id}/claim`, {
        full_name: selectedRecord.full_name,
        enrollment_number: selectedRecord.enrollment_number,
      })
      setClaimSuccess(true)
      setTimeout(() => {
        setClaimSuccess(false)
        setSelectedRecord(null)
        fetchDirectory()
      }, 2000)
    } catch (err) {
      console.error('Claim submission failed', err)
    }
  }

  const columns: ColumnDef<DirectoryRecord>[] = [
    {
      id: 'full_name',
      header: 'Advocate Name',
      sortable: true,
      cell: (row) => (
        <div className="flex items-center">
          <div className="w-8 h-8 rounded-lg bg-[#E8F0FE] text-[#1A73E8] font-bold flex items-center justify-center mr-3 text-xs border border-[#1A73E8]/20 shrink-0">
            {cleanAdvocateName(row.full_name).charAt(0)}
          </div>
          <div>
            <div className="font-semibold text-[#202124] text-xs flex items-center gap-1.5">
              {cleanAdvocateName(row.full_name)}
              {row.is_claimed && (
                <span title="Verified Bar Member">
                  <Award className="w-3.5 h-3.5 text-[#34A853]" />
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#5F6368]">{row.bar_association_name || 'Tamil Nadu Bar Council'}</div>
          </div>
        </div>
      ),
    },
    {
      id: 'enrollment_number',
      header: 'Enrollment No',
      sortable: true,
      cell: (row) => (
        <span className="font-mono text-xs font-semibold text-[#202124] bg-[#F1F3F4] px-2 py-0.5 rounded border border-[#DADCE0]">
          {row.enrollment_number}
        </span>
      ),
    },
    {
      id: 'district',
      header: 'District / Association',
      sortable: true,
      cell: (row) => (
        <div>
          <div className="flex items-center text-xs text-[#202124] font-medium">
            <MapPin className="w-3.5 h-3.5 mr-1 text-[#C70234]" />
            {row.district_name || row.district || 'Tamil Nadu'}
          </div>
          {row.bar_association_name && (
            <div className="text-[11px] text-[#80868B] mt-0.5">{row.bar_association_name}</div>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: (row) => (
        row.is_claimed ? (
          <StatusBadge color="green" dot>
            Claimed & Verified
          </StatusBadge>
        ) : (
          <StatusBadge color="blue" dot>
            Public Record
          </StatusBadge>
        )
      ),
    },
  ]

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Compact Header + Single Live Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DADCE0] pb-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#C70234] bg-[#FCE8EF] px-2 py-0.5 rounded border border-[#C70234]/20">
              BAR ROLLS
            </span>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#80868B]">
              80,600+ TAMIL NADU ADVOCATES
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-editorial text-[#202124] font-normal tracking-tight">
            Tamil Nadu Advocate <span className="italic font-serif text-[#C70234]">Directory</span>
          </h1>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-[440px] shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#80868B] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, enrollment no, district, bar..."
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-white border border-[#DADCE0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1A73E8] text-[#202124] shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setAppliedQuery('')
                  setPage(0)
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-2.5 text-[#80868B] hover:text-[#202124]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            className="h-9 px-4 text-xs font-semibold shrink-0"
          >
            {loading ? 'Searching...' : 'Search'}
          </Button>
        </form>
      </div>

      {/* Filter Checkboxes + Results Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-3">
          <AdvocateFilterPanel
            filters={filters}
            searchQuery={appliedQuery}
            onChange={(next) => {
              setPage(0)
              setFilters(next)
            }}
          />
        </div>

        <div className="lg:col-span-9 space-y-3">

      {/* Desktop Table */}
      <div className="hidden md:block">
        <CardHighlightedTable
          title="Bar Council Enrollment Registry"
          subtitle="Live synced Tamil Nadu Bar Council records"
          columns={columns}
          data={records}
          headerTheme="crimson"
          getRowIndicatorColor={(row) => (row.is_claimed ? 'green' : 'blue')}
          isLoading={loading}
          searchable={false}
          initialPageSize={1000}
          pageSizeOptions={[100, 500, 1000]}
          rowActions={(row) => (
            <div className="flex items-center gap-1.5">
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
                    is_verified: Boolean(row.is_claimed || row.is_verified),
                  })
                }
                className="h-7 text-xs"
              >
                View Profile
              </Button>
              {!row.is_claimed && (
                <Button
                  size="sm"
                  variant="brand"
                  onClick={() => handleClaim(row)}
                  className="h-7 text-xs font-semibold"
                >
                  Claim
                </Button>
              )}
            </div>
          )}
        />
      </div>

      {/* Mobile App Card List */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="bg-white rounded-xl border border-[#DADCE0] p-6 text-center text-xs text-[#5F6368]">
            Loading Bar Council records...
          </div>
        ) : records.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#DADCE0] p-6 text-center text-xs text-[#5F6368]">
            No advocates found matching your search.
          </div>
        ) : (
          records.map((row) => (
            <div
              key={row.id}
              className="bg-white rounded-xl border border-[#DADCE0] p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E8F0FE] text-[#1A73E8] font-bold flex items-center justify-center text-xs border border-[#1A73E8]/20 shrink-0">
                    {cleanAdvocateName(row.full_name).charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-[#202124] text-sm truncate">
                      {cleanAdvocateName(row.full_name)}
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#5F6368] bg-[#F1F3F4] px-1.5 py-0.5 rounded">
                      {row.enrollment_number}
                    </span>
                  </div>
                </div>
                {row.is_claimed ? (
                  <StatusBadge color="green" dot>Verified</StatusBadge>
                ) : (
                  <StatusBadge color="blue" dot>Directory</StatusBadge>
                )}
              </div>

              <div className="text-xs text-[#5F6368] space-y-1">
                <div className="flex items-center text-[#202124] font-medium">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-[#C70234] shrink-0" />
                  {row.district_name || row.district || 'Tamil Nadu'}
                </div>
                {row.bar_association_name && (
                  <div className="text-[11px] text-[#80868B] pl-4">{row.bar_association_name}</div>
                )}
              </div>

              <div className="pt-2 border-t border-[#F1F3F4] flex gap-2">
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
                      is_verified: Boolean(row.is_claimed || row.is_verified),
                    })
                  }
                  className="flex-1 h-9 text-xs"
                >
                  View Profile
                </Button>
                {!row.is_claimed && (
                  <Button
                    size="sm"
                    variant="brand"
                    onClick={() => handleClaim(row)}
                    className="flex-1 h-9 text-xs font-semibold"
                  >
                    Claim Profile
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination Bar */}
      <div className="flex items-center justify-between bg-white rounded-xl border border-[#DADCE0] px-4 py-3 text-xs">
        <span className="text-[#5F6368]">
          Showing {records.length > 0 ? page * PAGE_SIZE + 1 : 0}–{page * PAGE_SIZE + records.length}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page === 0 || loading}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="h-8 text-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5 mr-1" />
            Prev
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={records.length < PAGE_SIZE || loading}
            onClick={() => setPage((p) => p + 1)}
            className="h-8 text-xs"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>
      </div>
        </div>
      </div>

      {/* View Profile Popup */}
      <AdvocateProfileModal
        advocate={viewingProfile}
        onClose={() => setViewingProfile(null)}
      />

      {/* Claim Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-[#202124]/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-[#DADCE0] shadow-xl">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-[#FCE8EF] text-[#C70234] flex items-center justify-center font-bold text-sm">
                ⚖
              </span>
              <h3 className="text-base font-bold text-[#202124]">Claim Profile Verification</h3>
            </div>
            <p className="text-xs text-[#5F6368]">
              Are you claiming the profile of <b className="text-[#202124]">{selectedRecord.full_name}</b> (Enrollment:{' '}
              <span className="font-mono text-[#1A73E8] font-semibold">{selectedRecord.enrollment_number}</span>)?
            </p>

            <div className="bg-[#FEF7E0] border border-[#FBBC05]/40 text-[#B06000] p-3.5 rounded-xl text-xs">
              <span className="font-bold block mb-1">Deterministic Verification Notice:</span>
              Upload of Bar Council ID or Certificate of Practice will be required upon submission to establish verified status.
            </div>

            {claimSuccess ? (
              <div className="bg-[#E6F4EA] border border-[#34A853]/30 text-[#188038] p-3 rounded-xl text-xs flex items-center font-medium">
                <CheckCircle className="w-4 h-4 mr-2 text-[#34A853]" />
                Profile claimed successfully! Redirecting...
              </div>
            ) : (
              <div className="flex items-center justify-end space-x-2 pt-2">
                <Button variant="secondary" size="sm" onClick={() => setSelectedRecord(null)}>
                  Cancel
                </Button>
                <Button variant="brand" size="sm" onClick={submitClaim}>
                  Confirm & Claim
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
