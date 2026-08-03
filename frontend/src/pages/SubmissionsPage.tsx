import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { get_submissions, batch_update_submissions, update_submission } from '../api-client'
import { STATUS_OPTIONS, ENROLLMENT_TERM_OPTIONS } from '../types'
import DataTable from '../components/DataTable'
import type { SubmissionResponse, SubmissionListParams, Status } from '../types'

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<SubmissionResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<SubmissionListParams>({})
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())
  const [batchLoading, setBatchLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const initialFilters: SubmissionListParams = {}
    const statusParam = params.get('status')
    if (statusParam) initialFilters.status = statusParam as Status
    setFilters(initialFilters)
  }, [location.search])

  const loadData = async (searchFilters: SubmissionListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_submissions(searchFilters)
      setSubmissions(response.items)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  const handleFilterChange = (key: keyof SubmissionListParams, value: string) => {
    const newFilters = { ...filters }
    if (value === '' || value === 'all') {
      delete newFilters[key]
    } else {
      if (key === 'status') {
        newFilters[key] = value as Status
      } else {
        (newFilters as any)[key] = value
      }
    }
    
    if (key === 'search') {
      if (debounce) clearTimeout(debounce)
      setDebounce(setTimeout(() => setFilters(newFilters), 300))
    } else {
      setFilters(newFilters)
    }
  }

  const handleStatusUpdate = async (id: string, status: Status) => {
    try {
      await update_submission(id, { status })
      setSubmissions(prev => prev.map(s => s.id === id ? { ...s, status } : s))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleBatchUpdate = async (status: Status) => {
    if (selectedRows.size === 0) return
    
    setBatchLoading(true)
    try {
      await batch_update_submissions({
        submission_ids: Array.from(selectedRows),
        status
      })
      setSubmissions(prev => prev.map(s => selectedRows.has(s.id) ? { ...s, status } : s))
      setSelectedRows(new Set())
      setToast(`Updated ${selectedRows.size} submissions`)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setBatchLoading(false)
    }
  }

  const handleExport = async () => {
    try {
      const response = await get_submissions(filters)
      const csv = [
        ['Name', 'Email', 'Program Interest', 'Enrollment Term', 'Status', 'Created Date'].join(','),
        ...response.items.map(s => [
          `"${s.first_name} ${s.last_name}"`,
          s.email,
          `"${s.program_interest}"`,
          s.enrollment_term.replace('_', ' '),
          s.status,
          new Date(s.created_at).toLocaleDateString()
        ].join(','))
      ].join('\n')
      
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'submissions.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns = [
    {
      key: 'first_name' as keyof SubmissionResponse,
      header: 'Name',
      render: (_: any, row: SubmissionResponse) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email' as keyof SubmissionResponse, header: 'Email' },
    { key: 'program_interest' as keyof SubmissionResponse, header: 'Program Interest' },
    {
      key: 'enrollment_term' as keyof SubmissionResponse,
      header: 'Enrollment Term',
      render: (value: any) => String(value).replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
    },
    {
      key: 'status' as keyof SubmissionResponse,
      header: 'Status',
      render: (value: any, row: SubmissionResponse) => (
        <select
          className={`status-pill status-${value}`}
          value={value}
          onChange={(e) => handleStatusUpdate(row.id, e.target.value as Status)}
          onClick={(e) => e.stopPropagation()}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'created_at' as keyof SubmissionResponse,
      header: 'Created Date',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof SubmissionResponse,
      header: 'Actions',
      render: (_: any, row: SubmissionResponse) => (
        <button
          onClick={(e) => {
            e.stopPropagation()
            navigate(`/submissions/${row.id}`)
          }}
          className="btn btn-secondary"
          style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
        >
          View Details
        </button>
      )
    }
  ]

  return (
    <div className="page">
      {toast && (
        <div className={`toast ${toast.includes('successfully') || toast.includes('Updated') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
      
      <div className="page-header">
        <h1 className="page-title">Submissions</h1>
        <p className="page-subtitle">Manage student applications</p>
      </div>
      
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search by name or email..."
            onChange={(e) => handleFilterChange('search', e.target.value)}
            style={{ width: '300px' }}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || 'all'}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Program</label>
          <input
            type="text"
            className="input"
            placeholder="Program interest..."
            onChange={(e) => handleFilterChange('program', e.target.value)}
          />
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Enrollment Term</label>
          <select
            className="select"
            value={filters.enrollment_term || 'all'}
            onChange={(e) => handleFilterChange('enrollment_term', e.target.value)}
          >
            <option value="all">All Terms</option>
            {ENROLLMENT_TERM_OPTIONS.map(term => (
              <option key={term} value={term}>
                {term.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>
        
        <button onClick={() => navigate('/register')} className="btn btn-primary">
          + New Submission
        </button>
        
        <button onClick={handleExport} className="btn btn-secondary">
          Export CSV
        </button>
      </div>
      
      {selectedRows.size > 0 && (
        <div className="batch-actions">
          <span>Selected: {selectedRows.size} submissions</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {STATUS_OPTIONS.map(status => (
              <button
                key={status}
                onClick={() => handleBatchUpdate(status)}
                disabled={batchLoading}
                className="btn btn-secondary"
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
              >
                Mark as {status}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem' }}>
          <span className="loading-spinner" />
        </div>
      ) : (
        <DataTable
          data={submissions}
          columns={columns}
          selectedRows={selectedRows}
          onSelectRows={(ids) => setSelectedRows(new Set(ids))}
          getRowId={(row) => row.id}
        />
      )}
    </div>
  )
}