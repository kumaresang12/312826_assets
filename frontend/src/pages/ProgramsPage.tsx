import React, { useState, useEffect } from 'react'
import { get_programs } from '../api-client'
import DataTable from '../components/DataTable'
import type { ProgramResponse } from '../types'
import { PROGRAM_CATEGORY_OPTIONS } from '../types'

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<ProgramResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    category: '',
    duration_months: '',
    search: ''
  })
  const [toast, setToast] = useState<string | null>(null)

  const loadPrograms = async () => {
    setLoading(true)
    try {
      const params: any = {}
      if (filters.category) params.category = filters.category
      if (filters.duration_months) params.duration_months = Number(filters.duration_months)
      if (filters.search) params.search = filters.search
      
      const data = await get_programs(params)
      setPrograms(data.filter(p => p.is_active))
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPrograms()
  }, [])

  const handleSearch = () => {
    loadPrograms()
  }

  const formatCurrency = (amount: number | null) => {
    if (!amount) return 'Not specified'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const columns = [
    {
      key: 'name' as keyof ProgramResponse,
      header: 'Program Name'
    },
    {
      key: 'category' as keyof ProgramResponse,
      header: 'Category',
      render: (value: any) => (
        <span style={{ 
          padding: '0.25rem 0.5rem', 
          background: getCategoryColor(value), 
          color: 'white',
          borderRadius: '4px',
          fontSize: '0.75rem'
        }}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    {
      key: 'duration_months' as keyof ProgramResponse,
      header: 'Duration',
      render: (value: any) => `${value} months`
    },
    {
      key: 'tuition_fee' as keyof ProgramResponse,
      header: 'Tuition',
      render: (value: any) => formatCurrency(value)
    },
    {
      key: 'application_deadline' as keyof ProgramResponse,
      header: 'Deadline',
      render: (value: any) => value ? new Date(value).toLocaleDateString() : 'Rolling admission'
    },
    {
      key: 'id' as keyof ProgramResponse,
      header: 'Actions',
      render: (value: any, row: ProgramResponse) => (
        <button 
          className="btn btn-small btn-primary"
          onClick={() => window.open(`/programs/${row.id}`, '_blank')}
        >
          View Details
        </button>
      )
    }
  ]

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      undergraduate: '#3b82f6',
      graduate: '#8b5cf6',
      certificate: '#14b8a6',
      diploma: '#6366f1'
    }
    return colors[category] || '#6b7280'
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Available Programs</h1>
      </div>
      
      {toast && <div className="toast error">{toast}</div>}
      
      <div className="filters-section">
        <h3>Search & Filters</h3>
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search Programs</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name or description..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
              <button className="btn btn-primary" onClick={handleSearch}>
                Search
              </button>
            </div>
          </div>
          
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={filters.category}
              onChange={(e) => {
                setFilters({ ...filters, category: e.target.value })
                setTimeout(loadPrograms, 0)
              }}
            >
              <option value="">All Categories</option>
              {PROGRAM_CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>
                  {category.replace(/\b\w/g, l => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label className="form-label">Duration</label>
            <select
              className="form-select"
              value={filters.duration_months}
              onChange={(e) => {
                setFilters({ ...filters, duration_months: e.target.value })
                setTimeout(loadPrograms, 0)
              }}
            >
              <option value="">Any Duration</option>
              <option value="6">6 months</option>
              <option value="12">1 year</option>
              <option value="24">2 years</option>
              <option value="36">3 years</option>
              <option value="48">4 years</option>
            </select>
          </div>
        </div>
      </div>
      
      {loading ? (
        <div className="loading">Loading programs...</div>
      ) : (
        <DataTable
          data={programs}
          columns={columns}
          emptyMessage="No programs found. Try adjusting your filters."
        />
      )}
    </div>
  )
}