import directoryFacets from '@/data/directoryFacets.json'

export interface DatasetStats {
  total_advocates: number
  total_districts: number
  total_bars: number
  total_years: number
}

const totalAdvocates = directoryFacets.districts.reduce((acc, d) => acc + d.count, 0)

export const DATASET_STATS: DatasetStats = {
  total_advocates: totalAdvocates,
  total_districts: directoryFacets.districts.length,
  total_bars: directoryFacets.bar_associations.length,
  total_years: directoryFacets.years.length,
}
