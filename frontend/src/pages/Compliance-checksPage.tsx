import { useState, useEffect } from 'react'
import { get_compliance_checks, create_compliance_check, update_compliance_check, run_compliance_check } from '../api-client'
import DataTable from '../components/DataTable'
import type { 
  ComplianceCheckResponse, 
  ComplianceCheckRequest, 
  ComplianceCheckListParams, 
  ComplianceFramework, 
  CheckStatus,
  Schedule,
  NotificationThreshold
} from '../types'
import { 
  COMPLIANCE_FRAMEWORK_OPTIONS, 
  CHECK_STATUS_OPTIONS,
  SCHEDULE_OPTIONS,
  NOTIFICATION_THRESHOLD_OPTIONS
} from '../types'

export default function ComplianceChecksPage() {
  const [checks, setChecks] = useState<ComplianceCheckResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedCheck, setSelectedCheck] = useState<ComplianceCheckResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [runningChecks, setRunningChecks] = useState<Set<string>>(new Set())
  
  const [filters, setFilters] = useState<ComplianceCheckListParams>({
    page: 1,
    page_size: 20
  })
  
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    page_size: 20,
    total_pages: 0
  })

  const [createForm, setCreateForm] = useState<ComplianceCheckRequest>({
    name: '',
    framework: 'HIPAA',
    control_id: '',
    control_category: '',
    description: '',
    check_script: '',
    schedule: 'MANUAL',
    enabled: true,
    notification_threshold: 'FAILURE'
  })

  const [editForm, setEditForm] = useState<ComplianceCheckRequest | null>(null)

  const loadChecks = async (filterParams = filters) => {
    try {
      setLoading(true)
      const response = await get_compliance_checks(filterParams)
      setChecks(response.items)
      setPagination({
        total: response.total,
        page: response.page,
        page_size: response.page_size,
        total_pages: response.total_pages
      })
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadChecks()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof ComplianceCheckListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    loadChecks(newFilters)
  }

  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page }
    setFilters(newFilters)
    loadChecks(newFilters)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newCheck = await create_compliance_check(createForm)
      setChecks(prev => [newCheck, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        framework: 'HIPAA',
        control_id: '',
        control_category: '',
        description: '',
        check_script: '',
        schedule: 'MANUAL',
        enabled: true,
        notification_threshold: 'FAILURE'
      })
      setToast('Compliance check created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCheck || !editForm) return
    
    try {
      const updatedCheck = await update_compliance_check(selectedCheck.id, editForm)
      setChecks(prev => prev.map(check => 
        check.id === selectedCheck.id ? updatedCheck : check
      ))
      setShowEditModal(false)
      setSelectedCheck(null)
      setEditForm(null)
      setToast('Compliance check updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleRunCheck = async (checkId: string) => {
    setRunningChecks(prev => new Set(prev).add(checkId))
    try {
      const updatedCheck = await run_compliance_check(checkId)
      setChecks(prev => prev.map(check => 
        check.id === checkId ? updatedCheck : check
      ))
      setToast('Check executed successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setRunningChecks(prev => {
        const newSet = new Set(prev)
        newSet.delete(checkId)
        return newSet
      })
    }
  }

  const handleToggleEnabled = async (check: ComplianceCheckResponse) => {
    try {
      const updatedCheck = await update_compliance_check(check.id, {
        ...check,
        enabled: !check.enabled
      })
      setChecks(prev => prev.map(c => 
        c.id === check.id ? updatedCheck : c
      ))
      setToast(`Check ${updatedCheck.enabled ? 'enabled' : 'disabled'}`)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (check: ComplianceCheckResponse) => {
    setSelectedCheck(check)
    setEditForm({
      name: check.name,
      framework: check.framework,
      control_id: check.control_id,
      control_category: check.control_category,
      description: check.description,
      check_script: check.check_script,
      schedule: check.schedule,
      enabled: check.enabled,
      notification_threshold: check.notification_threshold
    })
    setShowEditModal(true)
  }

  const columns = [
    { key: 'name' as keyof ComplianceCheckResponse, header: 'Name' },
    {
      key: 'framework' as keyof ComplianceCheckResponse,
      header: 'Framework',
      render: (value: any) => (
        <span className={`pill pill-${
          value === 'HIPAA' ? 'blue' :
          value === 'PCI_DSS' ? 'purple' : 'green'
        }`}>
          {value}
        </span>
      )
    },
    { key: 'control_id' as keyof ComplianceCheckResponse, header: 'Control ID' },
    {
      key: 'status' as keyof ComplianceCheckResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`pill pill-${
          value === 'PASSING' ? 'green' :
          value === 'FAILING' ? 'red' :
          value === 'WARNING' ? 'yellow' : 'gray'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'last_run_at' as keyof ComplianceCheckResponse,
      header: 'Last Run',
      render: (value: any) => value ? new Date(value).toLocaleDateString() : 'Never'
    },
    { key: 'control_category' as keyof ComplianceCheckResponse, header: 'Category' },
    {
      key: 'enabled' as keyof ComplianceCheckResponse,
      header: 'Enabled',
      render: (value: any, row: ComplianceCheckResponse) => (
        <button
          className={`btn btn-small ${value ? 'btn-success' : 'btn-secondary'}`}
          onClick={() => handleToggleEnabled(row)}
        >
          {value ? 'Enabled' : 'Disabled'}
        </button>
      )
    },
    {
      key: 'id' as keyof ComplianceCheckResponse,
      header: 'Actions',
      render: (value: any, row: ComplianceCheckResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-small btn-primary"
            onClick={() => handleRunCheck(row.id)}
            disabled={runningChecks.has(row.id)}
          >
            {runningChecks.has(row.id) ? 'Running...' : 'Run'}
          </button>
          <button
            className="btn btn-small btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Compliance Checks</h1>
            <p className="page-subtitle">Automated compliance monitoring</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Check
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select
            className="select"
            value={filters.framework?.[0] || ''}
            onChange={e => handleFilterChange('framework', e.target.value ? [e.target.value as ComplianceFramework] : undefined)}
          >
            <option value="">All frameworks</option>
            {COMPLIANCE_FRAMEWORK_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status?.[0] || ''}
            onChange={e => handleFilterChange('status', e.target.value ? [e.target.value as CheckStatus] : undefined)}
          >
            <option value="">All statuses</option>
            {CHECK_STATUS_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Category</label>
          <input
            type="text"
            className="input"
            value={filters.control_category || ''}
            onChange={e => handleFilterChange('control_category', e.target.value)}
            placeholder="Filter by category..."
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Last Run After</label>
          <input
            type="date"
            className="input"
            value={filters.last_run_after || ''}
            onChange={e => handleFilterChange('last_run_after', e.target.value)}
          />
        </div>
      </div>

      <DataTable
        data={checks}
        columns={columns}
        loading={loading}
        error={error}
      />

      {pagination.total_pages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handlePageChange(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            ←
          </button>
          
          {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
            const page = i + 1;
            return (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={pagination.page === page ? 'current' : ''}
              >
                {page}
              </button>
            );
          })}
          
          <button
            onClick={() => handlePageChange(pagination.page + 1)}
            disabled={pagination.page >= pagination.total_pages}
          >
            →
          </button>
          
          <span style={{ marginLeft: '1rem', color: 'var(--text-muted)' }}>
            Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
          </span>
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Check</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={e => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Framework *</label>
                <select
                  className="form-select"
                  value={createForm.framework}
                  onChange={e => setCreateForm(prev => ({ ...prev, framework: e.target.value as ComplianceFramework }))}
                  required
                >
                  {COMPLIANCE_FRAMEWORK_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Control ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.control_id}
                  onChange={e => setCreateForm(prev => ({ ...prev, control_id: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Control Category *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.control_category}
                  onChange={e => setCreateForm(prev => ({ ...prev, control_category: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  value={createForm.description}
                  onChange={e => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Check Script *</label>
                <textarea
                  className="form-textarea"
                  value={createForm.check_script}
                  onChange={e => setCreateForm(prev => ({ ...prev, check_script: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Schedule *</label>
                <select
                  className="form-select"
                  value={createForm.schedule}
                  onChange={e => setCreateForm(prev => ({ ...prev, schedule: e.target.value as Schedule }))}
                  required
                >
                  {SCHEDULE_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Notification Threshold *</label>
                <select
                  className="form-select"
                  value={createForm.notification_threshold}
                  onChange={e => setCreateForm(prev => ({ ...prev, notification_threshold: e.target.value as NotificationThreshold }))}
                  required
                >
                  {NOTIFICATION_THRESHOLD_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <div className="checkbox">
                  <input
                    type="checkbox"
                    checked={createForm.enabled}
                    onChange={e => setCreateForm(prev => ({ ...prev, enabled: e.target.checked }))}
                  />
                  <label>Enabled</label>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Check
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Check</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Framework *</label>
                <select
                  className="form-select"
                  value={editForm.framework}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, framework: e.target.value as ComplianceFramework }) : null)}
                  required
                >
                  {COMPLIANCE_FRAMEWORK_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Control ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.control_id}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, control_id: e.target.value }) : null)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Schedule *</label>
                <select
                  className="form-select"
                  value={editForm.schedule}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, schedule: e.target.value as Schedule }) : null)}
                  required
                >
                  {SCHEDULE_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Check
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}