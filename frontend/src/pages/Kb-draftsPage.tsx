import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_kb_drafts, delete_kb_draft } from '../api-client'
import type { KbDraftResponse, KbDraftListParams, DraftStatus } from '../types'
import { DRAFT_STATUS_OPTIONS } from '../types'

export default function KbDraftsPage() {
  const navigate = useNavigate()
  const [drafts, setDrafts] = useState<KbDraftResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [filters, setFilters] = useState<KbDraftListParams>({
    page: 1,
    page_size: 20
  })
  const [total, setTotal] = useState(0)

  const loadDrafts = async (params: KbDraftListParams) => {
    try {
      setLoading(true)
      const response = await get_kb_drafts(params)
      setDrafts(response.drafts)
      setTotal(response.total)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDrafts(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof KbDraftListParams, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1
    }))
  }

  const handleMultiSelectChange = (value: string, checked: boolean) => {
    setFilters(prev => {
      const current = prev.status || []
      const updated = checked
        ? [...current, value as DraftStatus]
        : current.filter(item => item !== value)
      return {
        ...prev,
        status: updated.length > 0 ? updated : undefined,
        page: 1
      }
    })
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this KB draft?')) return
    
    try {
      setDeleting(id)
      await delete_kb_draft(id)
      setToast('KB draft deleted successfully')
      loadDrafts(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setDeleting(null)
    }
  }

  const getAccuracyClass = (score: number) => {
    if (score >= 85) return 'accuracy-high'
    if (score >= 70) return 'accuracy-medium'
    return 'accuracy-low'
  }

  const columns: Column<KbDraftResponse>[] = [
    {
      key: 'incident_number',
      header: 'Incident'
    },
    {
      key: 'problem_headline',
      header: 'Headline',
      render: (value) => (
        <div style={{ maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {String(value)}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-status-${String(value)}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'accuracy_score',
      header: 'Accuracy',
      render: (value) => (
        <span className={`accuracy-score ${getAccuracyClass(Number(value))}`}>
          {value}%
        </span>
      )
    },
    {
      key: 'similarity_score',
      header: 'Similarity',
      render: (value) => `${(Number(value) * 100).toFixed(1)}%`
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-primary"
            onClick={(e) => {
              e.stopPropagation()
              navigate(`/kb-drafts/${value}`)
            }}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            View
          </button>
          <button
            className="btn btn-danger"
            onClick={(e) => {
              e.stopPropagation()
              handleDelete(String(value))
            }}
            disabled={deleting === String(value)}
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            {deleting === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ]

  if (loading && drafts.length === 0) {
    return <div className="loading">Loading KB drafts...</div>
  }

  return (
    <div>
      {error && (
        <div className="error">
          Error loading KB drafts: {error}
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">KB Drafts</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {DRAFT_STATUS_OPTIONS.map(status => (
                  <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <input
                      type="checkbox"
                      checked={filters.status?.includes(status) || false}
                      onChange={(e) => handleMultiSelectChange(status, e.target.checked)}
                    />
                    <span className={`badge badge-status-${status}`}>
                      {status.replace('_', ' ')}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <label className="filter-label">Minimum Accuracy: {filters.accuracy_min || 0}%</label>
              <input
                type="range"
                min="0"
                max="100"
                value={filters.accuracy_min || 0}
                onChange={(e) => handleFilterChange('accuracy_min', Number(e.target.value))}
                className="range-slider"
              />
            </div>
          </div>

          <DataTable
            data={drafts}
            columns={columns}
            onRowClick={(draft) => navigate(`/kb-drafts/${draft.id}`)}
          />

          <div className="pagination">
            <div className="pagination-info">
              Showing {((filters.page || 1) - 1) * (filters.page_size || 20) + 1} to{' '}
              {Math.min((filters.page || 1) * (filters.page_size || 20), total)} of {total} results
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary"
                onClick={() => handleFilterChange('page', (filters.page || 1) - 1)}
                disabled={filters.page === 1}
              >
                Previous
              </button>
              <span style={{ padding: '0.5rem 1rem' }}>
                Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}
              </span>
              <button
                className="btn btn-secondary"
                onClick={() => handleFilterChange('page', (filters.page || 1) + 1)}
                disabled={filters.page === Math.ceil(total / (filters.page_size || 20))}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}