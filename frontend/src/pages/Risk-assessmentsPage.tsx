import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_risk_assessments, create_risk_assessment } from '../api-client'
import type { 
  RiskAssessmentResponse, 
  RiskAssessmentListParams, 
  RiskAssessmentCreate
} from '../types'
import { RISK_LEVEL_OPTIONS } from '../types'

function RiskAssessmentsPage() {
  const [assessments, setAssessments] = useState<RiskAssessmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState<RiskAssessmentListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createForm, setCreateForm] = useState<RiskAssessmentCreate>({
    user_id: '',
    ip_address: '',
    location: '',
    device_fingerprint: '',
    user_agent: '',
    is_vpn: false,
    time_of_day: 12
  })
  const [toast, setToast] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const loadData = async (currentFilters: RiskAssessmentListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_risk_assessments({ ...currentFilters, page })
      setAssessments(response.items)
      setTotal(response.total)
      setTotalPages(response.total_pages)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters, page])

  const handleFilterChange = (key: keyof RiskAssessmentListParams, value: string | number) => {
    const newFilters = {
      ...filters,
      [key]: value === '' || value === 'all' ? undefined : value
    }
    setFilters(newFilters)
    setPage(1)
  }

  const handleScoreRangeChange = (type: 'min' | 'max', value: string) => {
    const numValue = value === '' ? undefined : Number(value)
    const newFilters = {
      ...filters,
      [type === 'min' ? 'min_score' : 'max_score']: numValue
    }
    setFilters(newFilters)
    setPage(1)
  }

  const handleCreate = async () => {
    try {
      setCreating(true)
      const newAssessment = await create_risk_assessment(createForm)
      setAssessments([newAssessment, ...assessments])
      setShowCreateModal(false)
      setCreateForm({
        user_id: '',
        ip_address: '',
        location: '',
        device_fingerprint: '',
        user_agent: '',
        is_vpn: false,
        time_of_day: 12
      })
      setToast('Risk assessment created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString() + ' ' + new Date(dateStr).toLocaleTimeString()
  }

  const getRiskScoreBadge = (score: number, level: string) => {
    return <span className={`badge badge-${level}`}>{score}</span>
  }

  const getVPNIndicator = (isVpn: boolean | undefined) => {
    return isVpn ? <span style={{color: 'var(--warning)'}}>✓</span> : <span style={{color: 'var(--text-muted)'}}>-</span>
  }

  const columns: Column<RiskAssessmentResponse>[] = [
    { key: 'user_id', header: 'User ID' },
    { 
      key: 'risk_score', 
      header: 'Risk Score',
      render: (value, row) => getRiskScoreBadge(Number(value), row.risk_level)
    },
    { key: 'risk_level', header: 'Risk Level' },
    { key: 'location', header: 'Location' },
    { key: 'ip_address', header: 'IP Address' },
    { 
      key: 'is_vpn', 
      header: 'VPN',
      render: (value) => getVPNIndicator(Boolean(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => formatDate(String(value))
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Risk Assessments</h1>
        <button 
          className="btn"
          onClick={() => setShowCreateModal(true)}
        >
          + New Assessment
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Risk Level</label>
            <select 
              className="form-select"
              value={filters.risk_level || 'all'}
              onChange={(e) => handleFilterChange('risk_level', e.target.value)}
            >
              <option value="all">All Risk Levels</option>
              {RISK_LEVEL_OPTIONS.map(level => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">User ID</label>
            <input 
              type="text"
              className="form-input"
              placeholder="Search by user ID..."
              value={filters.user_id || ''}
              onChange={(e) => handleFilterChange('user_id', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Min Score</label>
            <input 
              type="number"
              min="0"
              max="100"
              className="form-input"
              placeholder="0"
              value={filters.min_score || ''}
              onChange={(e) => handleScoreRangeChange('min', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Max Score</label>
            <input 
              type="number"
              min="0"
              max="100"
              className="form-input"
              placeholder="100"
              value={filters.max_score || ''}
              onChange={(e) => handleScoreRangeChange('max', e.target.value)}
            />
          </div>
          <div className="form-group">
            <button 
              className="btn-secondary"
              onClick={() => loadData(filters)}
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      <DataTable 
        data={assessments}
        columns={columns}
        loading={loading}
        emptyMessage="No risk assessments found"
      />

      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {assessments.length} of {total} results
          </div>
          <div className="pagination-controls">
            <button 
              className="btn-secondary btn-sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button 
              className="btn-secondary btn-sm"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Risk Assessment</h2>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">User ID *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.user_id}
                    onChange={(e) => setCreateForm({...createForm, user_id: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">IP Address *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.ip_address}
                    onChange={(e) => setCreateForm({...createForm, ip_address: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.location}
                    onChange={(e) => setCreateForm({...createForm, location: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Time of Day (0-23)</label>
                  <input 
                    type="number"
                    min="0"
                    max="23"
                    className="form-input"
                    value={createForm.time_of_day || ''}
                    onChange={(e) => setCreateForm({...createForm, time_of_day: Number(e.target.value)})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Device Fingerprint</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.device_fingerprint || ''}
                    onChange={(e) => setCreateForm({...createForm, device_fingerprint: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">User Agent</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.user_agent || ''}
                    onChange={(e) => setCreateForm({...createForm, user_agent: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input 
                      type="checkbox"
                      checked={createForm.is_vpn || false}
                      onChange={(e) => setCreateForm({...createForm, is_vpn: e.target.checked})}
                    />
                    Is VPN Connection
                  </label>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn"
                onClick={handleCreate}
                disabled={creating || !createForm.user_id || !createForm.ip_address || !createForm.location}
              >
                {creating ? 'Creating...' : 'Create Assessment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            className="modal-close"
            onClick={() => setToast(null)}
            style={{marginLeft: '1rem'}}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}

export default RiskAssessmentsPage