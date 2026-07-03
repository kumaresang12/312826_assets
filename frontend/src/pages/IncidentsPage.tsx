import { useState, useEffect } from 'react'
import { get_incidents, create_incident, update_incident } from '../api-client'
import DataTable from '../components/DataTable'
import type { 
  IncidentResponse, 
  IncidentRequest, 
  IncidentListParams, 
  IncidentStatus, 
  Severity, 
  IncidentType 
} from '../types'
import { 
  INCIDENT_STATUS_OPTIONS, 
  SEVERITY_OPTIONS, 
  INCIDENT_TYPE_OPTIONS 
} from '../types'

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState<IncidentResponse | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  
  const [filters, setFilters] = useState<IncidentListParams>({
    page: 1,
    page_size: 20
  })
  
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    page_size: 20,
    total_pages: 0
  })

  const [createForm, setCreateForm] = useState<IncidentRequest>({
    title: '',
    description: '',
    incident_type: 'DATA_BREACH',
    severity: 'LOW',
    status: 'OPEN',
    detected_at: new Date().toISOString().slice(0, 16),
    affected_systems: [],
    assigned_to: null,
    remediation_steps: null
  })

  const [editForm, setEditForm] = useState<IncidentRequest | null>(null)

  const loadIncidents = async (filterParams = filters) => {
    try {
      setLoading(true)
      const response = await get_incidents(filterParams)
      setIncidents(response.items)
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
    loadIncidents()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof IncidentListParams, value: any) => {
    const newFilters = { ...filters, [key]: value, page: 1 }
    setFilters(newFilters)
    loadIncidents(newFilters)
  }

  const handlePageChange = (page: number) => {
    const newFilters = { ...filters, page }
    setFilters(newFilters)
    loadIncidents(newFilters)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newIncident = await create_incident(createForm)
      setIncidents(prev => [newIncident, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        title: '',
        description: '',
        incident_type: 'DATA_BREACH',
        severity: 'LOW',
        status: 'OPEN',
        detected_at: new Date().toISOString().slice(0, 16),
        affected_systems: [],
        assigned_to: null,
        remediation_steps: null
      })
      setToast('Incident created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedIncident || !editForm) return
    
    try {
      const updatedIncident = await update_incident(selectedIncident.id, editForm)
      setIncidents(prev => prev.map(inc => 
        inc.id === selectedIncident.id ? updatedIncident : inc
      ))
      setShowEditModal(false)
      setSelectedIncident(null)
      setEditForm(null)
      setToast('Incident updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (incident: IncidentResponse) => {
    setSelectedIncident(incident)
    setEditForm({
      title: incident.title,
      description: incident.description,
      incident_type: incident.incident_type,
      severity: incident.severity,
      status: incident.status,
      detected_at: incident.detected_at.slice(0, 16),
      affected_systems: incident.affected_systems,
      assigned_to: incident.assigned_to,
      remediation_steps: incident.remediation_steps
    })
    setShowEditModal(true)
  }

  const columns = [
    { key: 'incident_number' as keyof IncidentResponse, header: 'Number' },
    { key: 'title' as keyof IncidentResponse, header: 'Title' },
    {
      key: 'severity' as keyof IncidentResponse,
      header: 'Severity',
      render: (value: any) => (
        <span className={`pill pill-${
          value === 'LOW' ? 'gray' :
          value === 'MEDIUM' ? 'yellow' :
          value === 'HIGH' ? 'orange' : 'red'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'status' as keyof IncidentResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`pill pill-${
          value === 'OPEN' ? 'blue' :
          value === 'INVESTIGATING' ? 'yellow' :
          value === 'RESOLVED' ? 'green' : 'gray'
        }`}>
          {value}
        </span>
      )
    },
    {
      key: 'incident_type' as keyof IncidentResponse,
      header: 'Type',
      render: (value: any) => value.replace('_', ' ')
    },
    { key: 'assigned_to' as keyof IncidentResponse, header: 'Assigned To' },
    {
      key: 'detected_at' as keyof IncidentResponse,
      header: 'Detected',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'created_at' as keyof IncidentResponse,
      header: 'Created',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'id' as keyof IncidentResponse,
      header: 'Actions',
      render: (value: any, row: IncidentResponse) => (
        <button
          className="btn btn-small btn-secondary"
          onClick={() => openEditModal(row)}
        >
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Incidents</h1>
            <p className="page-subtitle">Security incident management</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            + New Incident
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status?.[0] || ''}
            onChange={e => handleFilterChange('status', e.target.value ? [e.target.value as IncidentStatus] : undefined)}
          >
            <option value="">All statuses</option>
            {INCIDENT_STATUS_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Severity</label>
          <select
            className="select"
            value={filters.severity?.[0] || ''}
            onChange={e => handleFilterChange('severity', e.target.value ? [e.target.value as Severity] : undefined)}
          >
            <option value="">All severities</option>
            {SEVERITY_OPTIONS.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="select"
            value={filters.incident_type || ''}
            onChange={e => handleFilterChange('incident_type', e.target.value as IncidentType)}
          >
            <option value="">All types</option>
            {INCIDENT_TYPE_OPTIONS.map(option => (
              <option key={option} value={option}>{option.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Assigned To</label>
          <input
            type="text"
            className="input"
            value={filters.assigned_to || ''}
            onChange={e => handleFilterChange('assigned_to', e.target.value)}
            placeholder="User ID..."
          />
        </div>
      </div>

      <DataTable
        data={incidents}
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
              <h3 className="modal-title">Create New Incident</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.title}
                  onChange={e => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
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
                <label className="form-label">Type *</label>
                <select
                  className="form-select"
                  value={createForm.incident_type}
                  onChange={e => setCreateForm(prev => ({ ...prev, incident_type: e.target.value as IncidentType }))}
                  required
                >
                  {INCIDENT_TYPE_OPTIONS.map(option => (
                    <option key={option} value={option}>{option.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Severity *</label>
                <select
                  className="form-select"
                  value={createForm.severity}
                  onChange={e => setCreateForm(prev => ({ ...prev, severity: e.target.value as Severity }))}
                  required
                >
                  {SEVERITY_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Detected At *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={createForm.detected_at}
                  onChange={e => setCreateForm(prev => ({ ...prev, detected_at: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.assigned_to || ''}
                  onChange={e => setCreateForm(prev => ({ ...prev, assigned_to: e.target.value || null }))}
                  placeholder="User ID"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Incident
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
              <h3 className="modal-title">Edit Incident</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, title: e.target.value }) : null)}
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
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, status: e.target.value as IncidentStatus }) : null)}
                >
                  {INCIDENT_STATUS_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Severity *</label>
                <select
                  className="form-select"
                  value={editForm.severity}
                  onChange={e => setEditForm(prev => prev ? ({ ...prev, severity: e.target.value as Severity }) : null)}
                  required
                >
                  {SEVERITY_OPTIONS.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Incident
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