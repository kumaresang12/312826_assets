import { useEffect, useState } from 'react'
import { get_milestones, create_milestone, update_milestone, delete_milestone } from '../api-client'
import { PHASE_OPTIONS, MILESTONE_STATUS_OPTIONS } from '../types'
import type { MilestoneResponse, MilestoneRequest, MilestoneListParams } from '../types'
import DataTable from '../components/DataTable'
import type { Column } from '../components/DataTable'

export default function MilestonesPage() {
  const [milestones, setMilestones] = useState<MilestoneResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<MilestoneListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingMilestone, setEditingMilestone] = useState<MilestoneResponse | null>(null)
  const [formData, setFormData] = useState<MilestoneRequest>({
    title: '',
    description: '',
    phase: 'infrastructure',
    target_date: '',
    deliverables: '',
    success_criteria: ''
  })

  const loadMilestones = async (params: MilestoneListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_milestones(params)
      setMilestones(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMilestones(filters)
  }, [filters])

  const handleFilterChange = (key: keyof MilestoneListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === 'All' ? undefined : value
    }))
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newMilestone = await create_milestone(formData)
      setMilestones(prev => [...prev, newMilestone])
      setShowCreateModal(false)
      setFormData({
        title: '',
        description: '',
        phase: 'infrastructure',
        target_date: '',
        deliverables: '',
        success_criteria: ''
      })
      setToast('Milestone created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingMilestone) return
    try {
      const updatedMilestone = await update_milestone(editingMilestone.id, formData)
      setMilestones(prev => prev.map(m => m.id === updatedMilestone.id ? updatedMilestone : m))
      setShowEditModal(false)
      setEditingMilestone(null)
      setToast('Milestone updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this milestone?')) return
    try {
      await delete_milestone(id)
      setMilestones(prev => prev.filter(m => m.id !== id))
      setToast('Milestone deleted successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const openEditModal = (milestone: MilestoneResponse) => {
    setEditingMilestone(milestone)
    setFormData({
      title: milestone.title,
      description: milestone.description,
      phase: milestone.phase,
      target_date: milestone.target_date,
      deliverables: milestone.deliverables,
      success_criteria: milestone.success_criteria
    })
    setShowEditModal(true)
  }

  const renderProgressBar = (percentage: number) => {
    const getProgressRange = (p: number) => {
      if (p < 25) return 'low'
      if (p < 75) return 'medium'
      return 'high'
    }

    return (
      <div className="progress-bar">
        <div 
          className="progress-fill" 
          style={{ width: `${percentage}%` }}
          data-progress={percentage === 0 ? '0' : undefined}
          data-progress-range={percentage > 0 ? getProgressRange(percentage) : undefined}
        />
      </div>
    )
  }

  const columns: Column<MilestoneResponse>[] = [
    { key: 'title', header: 'Title' },
    { 
      key: 'phase', 
      header: 'Phase',
      render: (value) => (
        <span style={{ textTransform: 'capitalize' }}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { key: 'target_date', header: 'Target Date' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`pill pill-status-${value}`}>
          {String(value).replace('_', ' ')}
        </span>
      )
    },
    { 
      key: 'completion_percentage', 
      header: 'Progress',
      render: (value) => (
        <div>
          {renderProgressBar(Number(value))}
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            {value}%
          </span>
        </div>
      )
    },
    { 
      key: 'is_overdue', 
      header: 'Status',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {value && <span style={{ color: 'var(--danger)', fontSize: '1.2rem' }}>⚠</span>}
          {value ? 'Overdue' : 'On Track'}
        </div>
      )
    }
  ]

  if (loading) return <div className="loading">Loading milestones...</div>
  if (error) return <div className="error">Error: {error}</div>

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Milestones</h2>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Milestone
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select 
            className="select"
            value={filters.phase || 'All'}
            onChange={(e) => handleFilterChange('phase', e.target.value)}
          >
            <option value="All">All</option>
            {PHASE_OPTIONS.map(p => (
              <option key={p} value={p}>{p.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            value={filters.status || 'All'}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="All">All</option>
            {MILESTONE_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card">
        <DataTable
          data={milestones}
          columns={columns}
          actions={(milestone) => (
            <>
              <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(milestone)}>
                Edit
              </button>
              <button className="btn btn-sm btn-danger" onClick={() => handleDelete(milestone.id)}>
                Delete
              </button>
            </>
          )}
        />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Milestone</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.phase}
                    onChange={(e) => setFormData(prev => ({ ...prev, phase: e.target.value as any }))}
                  >
                    {PHASE_OPTIONS.map(p => (
                      <option key={p} value={p}>{p.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date <span className="form-required">*</span></label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={formData.target_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, target_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deliverables</label>
                  <textarea
                    className="textarea"
                    value={formData.deliverables}
                    onChange={(e) => setFormData(prev => ({ ...prev, deliverables: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Success Criteria</label>
                  <textarea
                    className="textarea"
                    value={formData.success_criteria}
                    onChange={(e) => setFormData(prev => ({ ...prev, success_criteria: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Milestone</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title <span className="form-required">*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phase <span className="form-required">*</span></label>
                  <select
                    className="form-input"
                    required
                    value={formData.phase}
                    onChange={(e) => setFormData(prev => ({ ...prev, phase: e.target.value as any }))}
                  >
                    {PHASE_OPTIONS.map(p => (
                      <option key={p} value={p}>{p.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Target Date <span className="form-required">*</span></label>
                  <input
                    type="date"
                    className="form-input"
                    required
                    value={formData.target_date}
                    onChange={(e) => setFormData(prev => ({ ...prev, target_date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Deliverables</label>
                  <textarea
                    className="textarea"
                    value={formData.deliverables}
                    onChange={(e) => setFormData(prev => ({ ...prev, deliverables: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Success Criteria</label>
                  <textarea
                    className="textarea"
                    value={formData.success_criteria}
                    onChange={(e) => setFormData(prev => ({ ...prev, success_criteria: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}