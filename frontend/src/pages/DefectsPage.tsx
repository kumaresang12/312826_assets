import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { get_defects, create_defect, update_defect, get_services } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { DefectResponse, DefectListParams, CreateDefectInput, UpdateDefectInput, ServiceResponse, DefectPriority } from '../types'
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS, DEFECT_CATEGORY_OPTIONS } from '../types'

export default function DefectsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [defects, setDefects] = useState<DefectResponse[]>([])
  const [services, setServices] = useState<ServiceResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDefect, setEditingDefect] = useState<DefectResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateDefectInput>({
    service_id: '',
    title: '',
    priority: 'P2',
    category: 'functionality'
  })
  const [editForm, setEditForm] = useState<UpdateDefectInput>({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [filters, setFilters] = useState<DefectListParams>({
    priority: searchParams.get('priority')?.split(',') as any || undefined,
    status: searchParams.get('status') as any || undefined,
    assigned_to: searchParams.get('assigned_to') || undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  })

  useEffect(() => {
    const newParams = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        if (Array.isArray(value)) {
          if (value.length > 0) {
            newParams.set(key, value.join(','))
          }
        } else {
          newParams.set(key, String(value))
        }
      }
    })
    setSearchParams(newParams)
  }, [filters, setSearchParams])

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      const [defectsData, servicesData] = await Promise.all([
        get_defects(filters),
        get_services({ page_size: 100 })
      ])
      setDefects(defectsData.items)
      setServices(servicesData.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId)
    return service?.name || 'Unknown'
  }

  const handleCreate = async () => {
    try {
      setSaving(true)
      await create_defect(createForm)
      setShowCreateModal(false)
      setCreateForm({
        service_id: '',
        title: '',
        priority: 'P2',
        category: 'functionality'
      })
      setToast('Defect created successfully')
      loadData()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (defect: DefectResponse) => {
    setEditingDefect(defect)
    setEditForm(defect)
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!editingDefect) return
    try {
      setSaving(true)
      await update_defect(editingDefect.id, editForm as any)
      setShowEditModal(false)
      setEditingDefect(null)
      setToast('Defect updated successfully')
      loadData()
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  const handlePriorityChange = async (defect: DefectResponse, newPriority: string) => {
    try {
      await update_defect(defect.id, { priority: newPriority as DefectPriority, service_id: defect.service_id, title: defect.title, category: defect.category })
      loadData()
      setToast('Priority updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (defect: DefectResponse, newStatus: string) => {
    try {
      await update_defect(defect.id, { service_id: defect.service_id, title: defect.title, category: defect.category, priority: defect.priority })
      loadData()
      setToast('Status updated')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, row) => (
        <select
          className={`pill ${row.priority.toLowerCase()}`}
          value={row.priority}
          onChange={(e) => handlePriorityChange(row, e.target.value)}
        >
          {DEFECT_PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority}</option>
          ))}
        </select>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          className={`pill ${row.status}`}
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
        >
          {DEFECT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    { key: 'assigned_to', header: 'Assigned To', render: (value) => value || 'Unassigned' },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value, row) => {
        if (!value) return 'N/A'
        const className = row.is_overdue ? 'overdue' : ''
        return (
          <span className={className}>
            {new Date(value as string).toLocaleDateString()}
          </span>
        )
      }
    },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (value) => value ? '⚠️' : ''
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-button" onClick={() => handleEdit(row)}>
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <p className="page-subtitle">Track and manage migration defects</p>
      </div>

      <div className="controls">
        <div className="filters">
          <div>
            <label>Priority:</label>
            {DEFECT_PRIORITY_OPTIONS.map(priority => (
              <label key={priority} style={{ marginLeft: '0.5rem' }}>
                <input
                  type="checkbox"
                  checked={filters.priority?.includes(priority) || false}
                  onChange={(e) => {
                    const current = filters.priority || []
                    if (e.target.checked) {
                      setFilters(prev => ({ ...prev, priority: [...current, priority] }))
                    } else {
                      setFilters(prev => ({ ...prev, priority: current.filter(p => p !== priority) }))
                    }
                  }}
                />
                {priority}
              </label>
            ))}
          </div>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Statuses</option>
            {DEFECT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
          <input
            type="text"
            className="input"
            placeholder="Filter by assignee..."
            value={filters.assigned_to || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, assigned_to: e.target.value || undefined }))}
          />
        </div>
        <button className="button" onClick={loadData}>
          🔄 Refresh
        </button>
        <button className="button primary" onClick={() => setShowCreateModal(true)}>
          + Add Defect
        </button>
      </div>

      <DataTable
        data={defects}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No defects found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Defect</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Service *</label>
              <select
                className="form-input"
                value={createForm.service_id}
                onChange={(e) => setCreateForm(prev => ({ ...prev, service_id: e.target.value }))}
              >
                <option value="">Select service</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>{service.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input
                type="text"
                className="form-input"
                value={createForm.title}
                onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={createForm.description || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Priority *</label>
              <select
                className="form-input"
                value={createForm.priority}
                onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
              >
                {DEFECT_PRIORITY_OPTIONS.map(priority => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-input"
                value={createForm.category}
                onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as any }))}
              >
                {DEFECT_CATEGORY_OPTIONS.map(category => (
                  <option key={category} value={category}>{category.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assigned To</label>
              <input
                type="text"
                className="form-input"
                value={createForm.assigned_to || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, assigned_to: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-input"
                value={createForm.due_date || ''}
                onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button className="button" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="button primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Creating...' : 'Create Defect'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingDefect && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Defect</h3>
            </div>
            <div className="form-group">
              <label className="form-label">Service *</label>
              <select
                className="form-input"
                value={editForm.service_id || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, service_id: e.target.value }))}
              >
                <option value="">Select service</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>{service.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input
                type="text"
                className="form-input"
                value={editForm.title || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                value={editForm.description || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Priority *</label>
              <select
                className="form-input"
                value={editForm.priority || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as any }))}
              >
                <option value="">Select priority</option>
                {DEFECT_PRIORITY_OPTIONS.map(priority => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select
                className="form-input"
                value={editForm.category || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value as any }))}
              >
                <option value="">Select category</option>
                {DEFECT_CATEGORY_OPTIONS.map(category => (
                  <option key={category} value={category}>{category.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Assigned To</label>
              <input
                type="text"
                className="form-input"
                value={editForm.assigned_to || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, assigned_to: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-input"
                value={editForm.due_date || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, due_date: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Root Cause</label>
              <textarea
                className="form-textarea"
                value={editForm.root_cause || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, root_cause: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution</label>
              <textarea
                className="form-textarea"
                value={editForm.resolution || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, resolution: e.target.value }))}
              />
            </div>
            <div className="form-actions">
              <button className="button" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="button primary" onClick={handleUpdate} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}