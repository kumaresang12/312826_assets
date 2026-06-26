import { useState, useEffect } from 'react'
import { get_programs } from '../api-client'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'
import type { ProgramResponse, ProgramListParams } from '../types'
import { PROGRAM_TYPE_OPTIONS } from '../types'

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([])
  const [filters, setFilters] = useState<ProgramListParams>({ active: true })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = async (params: ProgramListParams = {}) => {
    try {
      setLoading(true)
      const data = await get_programs(params)
      setPrograms(data)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const columns: Column<ProgramResponse>[] = [
    { key: 'code', header: 'Code' },
    {
      key: 'name',
      header: 'Name',
      render: (value) => <span className="link">{String(value)}</span>
    },
    {
      key: 'program_type',
      header: 'Type',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'credit_hours',
      header: 'Credit Hours',
      render: (value) => value ? String(value) : '-'
    },
    {
      key: 'duration_terms',
      header: 'Duration',
      render: (value) => value ? `${value} terms` : '-'
    },
    {
      key: 'active',
      header: 'Status',
      render: (value) => (
        <span className={`pill ${value ? 'pill-active' : 'pill-hold'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
    }
  ]

  if (loading) return <div className="loading">Loading programs...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Programs</h1>
        <p className="page-description">Academic programs and degree offerings</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Program Catalog</h2>
        </div>
        
        <div className="card-body">
          <div className="filters">
            <div className="input-group">
              <label>Program Type</label>
              <select
                className="select"
                value={filters.program_type || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, program_type: e.target.value as any || undefined }))}
              >
                <option value="">All Types</option>
                {PROGRAM_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            
            <div className="input-group">
              <label>
                <input
                  type="checkbox"
                  checked={filters.active !== false}
                  onChange={(e) => setFilters(prev => ({ ...prev, active: e.target.checked || undefined }))}
                />
                {' '}Active Only
              </label>
            </div>
          </div>
          
          <DataTable data={programs} columns={columns} />
        </div>
      </div>
    </div>
  )
}