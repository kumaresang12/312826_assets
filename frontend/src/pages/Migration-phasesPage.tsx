import { useState, useEffect } from 'react'
import { get_migration_phases, create_migration_phase, update_migration_phase, get_migration_projects } from '../api-client'
import DataTable from '../components/DataTable'
import type { MigrationPhaseResponse, MigrationPhaseRequest, MigrationPhaseListParams, MigrationProjectResponse } from '../types'
import { PHASE_STATUS_OPTIONS } from '../types'

export default function MigrationPhasesPage() {
  const [phases, setPhases] = useState<MigrationPhaseResponse[]>([])
  const [projects, setProjects] = useState<MigrationProjectResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingPhase, setEditingPhase] = useState<MigrationPhaseResponse | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<MigrationPhaseListParams>({ project_id: '' })
  const [form, setForm] = useState<MigrationPhaseRequest>({
    project_id: '',
    name: '',
    phase_number: 1,
    start_date: '',
    end_date: '',
    status: 'not_started'
  })

  useEffect(() => {
    loadProjects()
  }, [])

  useEffect(() => {
    if (filters.project_id) {
      loadPhases()
    } else {
      setPhases([])
    }
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadProjects = async () => {
    try {
      const data = await get_migration_projects()
      setProjects(data.items)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const loadPhases = async () => {
    if (!filters.project_id) return
    try {
      setLoading(true)
      const data = await get_migration_phases(filters)
      setPhases(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePhase = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const newPhase = await create_migration_phase(form)
      setPhases([...phases, newPhase])
      setShowCreateModal(false)
      setForm({
        project_id: filters.project_id,
        name: '',
        phase_number: phases.length + 1,
        start_date: '',
        end_date: '',
        status: 'not_started'
      })
      setToast('Phase created successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEditPhase = (phase: MigrationPhaseResponse) => {
    setEditingPhase(phase)
    setForm({
      project_id: phase.project_id,
      name: phase.name,
      description: phase.description,
      phase_number: phase.phase_number,
      status: phase.status,
      start_date: phase.start_date,
      end_date: phase.end_date
    })
    setShowEditModal(true)
  }

  const handleUpdatePhase = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingPhase) return
    setUpdating(true)
    try {
      const updatedPhase = await update_migration_phase(editingPhase.id, form)
      setPhases(phases.map(p => p.id === editingPhase.id ? updatedPhase : p))
      setShowEditModal(false)
      setEditingPhase(null)
      setToast('Phase updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const getProgressColor = (progress: number) => {
    if (progress <= 30) return 'progress-low'
    if (progress <= 70) return 'progress-medium'
    return 'progress-high'
  }

  const columns = [
    {
      key: 'phase_number' as keyof MigrationPhaseResponse,
      header: 'Phase #'
    },
    {
      key: 'name' as keyof MigrationPhaseResponse,
      header: 'Name'
    },
    {
      key: 'status' as keyof MigrationPhaseResponse,
      header: 'Status',
      render: (value: any) => (
        <span className={`status-pill status-${value}`}>
          {value}
        </span>
      )
    },
    {
      key: 'start_date' as keyof MigrationPhaseResponse,
      header: 'Start Date',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'end_date' as keyof MigrationPhaseResponse,
      header: 'End Date',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'progress_percentage' as keyof MigrationPhaseResponse,
      header: 'Progress',
      render: (value: any) => (
        <div>
          <div className="progress-bar">
            <div 
              className={`progress-fill ${getProgressColor(value)}`}
              style={{ width: `${value}%` }}
            ></div>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--gray-600)' }}>{value}%</span>
        </div>
      )
    },
    {
      key: 'component_count' as keyof MigrationPhaseResponse,
      header: 'Components'
    },
    {
      key: 'id' as keyof MigrationPhaseResponse,
      header: 'Actions',
      render: (value: any, row: MigrationPhaseResponse) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={() => handleEditPhase(row)}
        >
          Edit
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Phases</h1>
        <p className="page-subtitle">Manage phases within your migration projects</p>
      </div>

      <div className="filters">
        <div className="filters-row">
          <div className="filter-group">
            <label className="filter-label">Project</label>
            <select 
              className="form-select"
              value={filters.project_id}
              onChange={e => setFilters({...filters, project_id: e.target.value})}
            >
              <option value="">Select a project</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select 
              className="form-select"
              value={filters.status || ''}
              onChange={e => setFilters({...filters, status: e.target.value || undefined})}
            >
              <option value="">All</option>
              {PHASE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          {filters.project_id && (
            <button 
              className="btn btn-primary"
              onClick={() => {
                setForm({
                  project_id: filters.project_id,
                  name: '',
                  phase_number: phases.length + 1,
                  start_date: '',
                  end_date: '',
                  status: 'not_started'
                })
                setShowCreateModal(true)
              }}
            >
              + Add Phase
            </button>
          )}
        </div>
      </div>

      {!filters.project_id ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <p>Please select a project to view its phases.</p>
        </div>
      ) : loading ? (
        <div className="loading"></div>
      ) : error ? (
        <div style={{ color: 'var(--error-color)', padding: '1rem' }}>
          Error: {error}
        </div>
      ) : (
        <DataTable data={phases} columns={columns} />
      )}

      {(showCreateModal || showEditModal) && (
        <div className="modal-overlay" onClick={() => {
          setShowCreateModal(false)
          setShowEditModal(false)
        }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {showCreateModal ? 'Create Migration Phase' : 'Edit Migration Phase'}
              </h2>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowCreateModal(false)
                  setShowEditModal(false)
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreatePhase : handleUpdatePhase}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.name}
                    onChange={e => setForm({...form, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description || ''}
                    onChange={e => setForm({...form, description: e.target.value})}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Phase Number</label>
                    <input
                      type="number"
                      className="form-input"
                      min="1"
                      value={form.phase_number}
                      onChange={e => setForm({...form, phase_number: Number(e.target.value)})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={form.status}
                      onChange={e => setForm({...form, status: e.target.value as any})}
                    >
                      {PHASE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Start Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.start_date}
                      onChange={e => setForm({...form, start_date: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">End Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.end_date}
                      onChange={e => setForm({...form, end_date: e.target.value})}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCreateModal(false)
                  setShowEditModal(false)
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating || updating}>
                  {(creating || updating) ? <div className="loading"></div> : 
                   showCreateModal ? 'Create Phase' : 'Update Phase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}