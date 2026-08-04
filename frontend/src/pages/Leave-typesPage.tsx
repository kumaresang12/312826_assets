import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { 
  get_leave_types, 
  create_leave_type, 
  update_leave_type, 
  delete_leave_type
} from '../api-client'
import type { 
  LeaveTypeResponse, 
  LeaveTypeCreate, 
  LeaveTypeUpdate,
  AccrualMethod
} from '../types'
import { ACCRUAL_METHOD_OPTIONS } from '../types'

export default function LeaveTypesPage() {
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [editingType, setEditingType] = useState<LeaveTypeResponse | null>(null)
  const [form, setForm] = useState<LeaveTypeCreate>({
    name: '',
    code: '',
    description: '',
    accrual_method: 'monthly',
    accrual_rate: 0,
    max_balance: 0,
    carryover_limit: 0,
    region: '',
    requires_approval: true,
    is_active: true
  })
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const types = await get_leave_types({ active_only: false })
      setLeaveTypes(types)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.code || !form.accrual_method) {
      setToast('Please fill in all required fields')
      return
    }

    setSubmitting(true)
    try {
      if (editingType) {
        const updated = await update_leave_type(editingType.id, form)
        setLeaveTypes(prev => prev.map(t => t.id === updated.id ? updated : t))
        setToast('Leave type updated successfully')
      } else {
        const created = await create_leave_type(form)
        setLeaveTypes(prev => [created, ...prev])
        setToast('Leave type created successfully')
      }
      setShowModal(false)
      setEditingType(null)
      setForm({
        name: '',
        code: '',
        description: '',
        accrual_method: 'monthly',
        accrual_rate: 0,
        max_balance: 0,
        carryover_limit: 0,
        region: '',
        requires_approval: true,
        is_active: true
      })
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (leaveType: LeaveTypeResponse) => {
    setEditingType(leaveType)
    setForm({
      name: leaveType.name,
      code: leaveType.code,
      description: leaveType.description || '',
      accrual_method: leaveType.accrual_method,
      accrual_rate: leaveType.accrual_rate || 0,
      max_balance: leaveType.max_balance,
      carryover_limit: leaveType.carryover_limit || 0,
      region: leaveType.region || '',
      requires_approval: leaveType.requires_approval,
      is_active: leaveType.is_active
    })
    setShowModal(true)
  }

  const handleDelete = async (leaveType: LeaveTypeResponse) => {
    if (!window.confirm('Are you sure you want to delete this leave type?')) {
      return
    }

    try {
      await delete_leave_type(leaveType.id)
      setLeaveTypes(prev => prev.filter(t => t.id !== leaveType.id))
      setToast('Leave type deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }

  const columns: Column<LeaveTypeResponse>[] = [
    {
      key: 'name',
      header: 'Name'
    },
    {
      key: 'code',
      header: 'Code'
    },
    {
      key: 'accrual_method',
      header: 'Accrual Method',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'accrual_rate',
      header: 'Accrual Rate',
      render: (value) => value ? `${value} days` : 'N/A'
    },
    {
      key: 'max_balance',
      header: 'Max Balance',
      render: (value) => `${value} days`
    },
    {
      key: 'region',
      header: 'Region',
      render: (value) => value || 'Global'
    },
    {
      key: 'is_active',
      header: 'Active',
      render: (value) => (
        <span className={`status-pill ${value ? 'status-approved' : 'status-draft'}`}>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEdit(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger" 
            onClick={() => handleDelete(row)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Leave Types</h1>
        <p className="page-subtitle">Configure leave type policies and settings</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">All Leave Types</h2>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowModal(true)}
            >
              + New Leave Type
            </button>
          </div>
        </div>
        
        <div className="card-content">
          <DataTable
            data={leaveTypes}
            columns={columns}
            loading={loading}
            error={error}
            emptyMessage="No leave types found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingType ? 'Edit Leave Type' : 'New Leave Type'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => {
                  setShowModal(false)
                  setEditingType(null)
                  setForm({
                    name: '',
                    code: '',
                    description: '',
                    accrual_method: 'monthly',
                    accrual_rate: 0,
                    max_balance: 0,
                    carryover_limit: 0,
                    region: '',
                    requires_approval: true,
                    is_active: true
                  })
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="input form-input"
                    value={form.name}
                    onChange={(e) => setForm(prev => ({...prev, name: e.target.value}))}
                    placeholder="Enter leave type name"
                    maxLength={100}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Code *</label>
                  <input
                    type="text"
                    className="input form-input"
                    value={form.code}
                    onChange={(e) => setForm(prev => ({...prev, code: e.target.value}))}
                    placeholder="Enter leave type code"
                    maxLength={20}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea form-input"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({...prev, description: e.target.value}))}
                    placeholder="Enter description (optional)"
                    maxLength={500}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Accrual Method *</label>
                  <select
                    className="select form-input"
                    value={form.accrual_method}
                    onChange={(e) => setForm(prev => ({...prev, accrual_method: e.target.value as AccrualMethod}))}
                    required
                  >
                    {ACCRUAL_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>
                        {method.charAt(0).toUpperCase() + method.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Accrual Rate (days)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input form-input"
                    value={form.accrual_rate}
                    onChange={(e) => setForm(prev => ({...prev, accrual_rate: Number(e.target.value)}))}
                    placeholder="Enter accrual rate"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Max Balance (days) *</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input form-input"
                    value={form.max_balance}
                    onChange={(e) => setForm(prev => ({...prev, max_balance: Number(e.target.value)}))}
                    placeholder="Enter maximum balance"
                    min="0"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Carryover Limit (days)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input form-input"
                    value={form.carryover_limit}
                    onChange={(e) => setForm(prev => ({...prev, carryover_limit: Number(e.target.value)}))}
                    placeholder="Enter carryover limit"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Region</label>
                  <input
                    type="text"
                    className="input form-input"
                    value={form.region}
                    onChange={(e) => setForm(prev => ({...prev, region: e.target.value}))}
                    placeholder="Enter region (optional)"
                    maxLength={50}
                  />
                </div>

                <div className="form-group">
                  <div className="checkbox">
                    <input
                      type="checkbox"
                      checked={form.requires_approval}
                      onChange={(e) => setForm(prev => ({...prev, requires_approval: e.target.checked}))}
                    />
                    <label>Requires Approval</label>
                  </div>
                </div>

                <div className="form-group">
                  <div className="checkbox">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) => setForm(prev => ({...prev, is_active: e.target.checked}))}
                    />
                    <label>Active</label>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowModal(false)
                    setEditingType(null)
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : (editingType ? 'Update' : 'Create')}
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