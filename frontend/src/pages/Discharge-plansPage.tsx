import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { DischargePlan, DischargePlanCreate, DischargePlanUpdate, DischargePlansListParams, DISCHARGE_PLAN_STATUS_OPTIONS, DISCHARGE_DESTINATION_OPTIONS } from '../types'
import { get_discharge_plans, create_discharge_plan, update_discharge_plan } from '../api-client'

export default function DischargePlansPage() {
  const [plans, setPlans] = useState<DischargePlan[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState<DischargePlan | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<DischargePlansListParams>({})

  const [createForm, setCreateForm] = useState<DischargePlanCreate>({
    admission_id: '',
    coordinator_id: '',
    discharge_destination: undefined,
    post_discharge_needs: [],
    medications_prescribed: [],
    follow_up_appointments: '',
    discharge_instructions: '',
    planned_discharge_date: '',
  })

  const [editForm, setEditForm] = useState<DischargePlanUpdate | null>(null)

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    setLoading(true)
    try {
      const response = await get_discharge_plans(filters)
      setPlans(response.discharge_plans)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
    setLoading(false)
  }

  const handleCreate = async () => {
    try {
      const newPlan = await create_discharge_plan(createForm)
      setPlans([newPlan, ...plans])
      setShowCreateModal(false)
      setCreateForm({
        admission_id: '',
        coordinator_id: '',
        discharge_destination: undefined,
        post_discharge_needs: [],
        medications_prescribed: [],
        follow_up_appointments: '',
        discharge_instructions: '',
        planned_discharge_date: '',
      })
      setToast('Discharge plan created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async () => {
    if (!editingPlan || !editForm) return
    try {
      const updated = await update_discharge_plan(editingPlan.id, editForm)
      setPlans(plans.map(p => p.id === updated.id ? updated : p))
      setShowEditModal(false)
      setEditingPlan(null)
      setEditForm(null)
      setToast('Discharge plan updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (plan: DischargePlan) => {
    setEditingPlan(plan)
    setEditForm({
      status: plan.status,
      coordinator_id: plan.coordinator_id,
      discharge_destination: plan.discharge_destination,
      post_discharge_needs: plan.post_discharge_needs,
      medications_prescribed: plan.medications_prescribed,
      follow_up_appointments: plan.follow_up_appointments,
      discharge_instructions: plan.discharge_instructions,
      discharge_summary: plan.discharge_summary,
      planned_discharge_date: plan.planned_discharge_date,
      actual_discharge_date: plan.actual_discharge_date,
    })
    setShowEditModal(true)
  }

  const columns: Column<DischargePlan>[] = [
    { key: 'admission_id', header: 'Admission ID' },
    { key: 'coordinator_id', header: 'Coordinator' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`badge badge-${String(value).replace('_', '-')}`}>{String(value).replace('_', ' ')}</span>
    },
    { key: 'discharge_destination', header: 'Destination' },
    { key: 'planned_discharge_date', header: 'Planned Date', render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'TBD' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          {row.status === 'under_review' && (
            <button 
              className="btn btn-sm btn-success"
              onClick={async () => {
                try {
                  const updated = await update_discharge_plan(row.id, { status: 'approved' })
                  setPlans(plans.map(p => p.id === updated.id ? updated : p))
                  setToast('Plan approved')
                } catch (e) {
                  setToast((e as Error).message)
                }
              }}
            >
              Approve
            </button>
          )}
          {row.status === 'approved' && (
            <button 
              className="btn btn-sm btn-primary"
              onClick={async () => {
                try {
                  const updated = await update_discharge_plan(row.id, { 
                    status: 'executed',
                    actual_discharge_date: new Date().toISOString()
                  })
                  setPlans(plans.map(p => p.id === updated.id ? updated : p))
                  setToast('Discharge executed')
                } catch (e) {
                  setToast((e as Error).message)
                }
              }}
            >
              Execute Discharge
            </button>
          )}
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Discharge Planning</h1>
        <p className="page-subtitle">Coordinate patient discharge plans and follow-up care</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Filters</h2>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
              >
                <option value="">All</option>
                {DISCHARGE_PLAN_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Admission ID</label>
              <input
                type="text"
                className="input"
                placeholder="Admission ID"
                value={filters.admission_id || ''}
                onChange={(e) => setFilters({ ...filters, admission_id: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Actions</label>
              <div>
                <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
                  + Create Discharge Plan
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Discharge Plans</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={plans}
            columns={columns}
            loading={loading}
            error={error}
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Discharge Plan</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Admission ID *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.admission_id}
                  onChange={(e) => setCreateForm({ ...createForm, admission_id: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Discharge Destination</label>
                <select
                  className="form-input"
                  value={createForm.discharge_destination || ''}
                  onChange={(e) => setCreateForm({ ...createForm, discharge_destination: e.target.value as any })}
                >
                  <option value="">Select destination</option>
                  {DISCHARGE_DESTINATION_OPTIONS.map(dest => (
                    <option key={dest} value={dest}>{dest.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Discharge Instructions</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={createForm.discharge_instructions || ''}
                  onChange={(e) => setCreateForm({ ...createForm, discharge_instructions: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Follow-up Appointments</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={createForm.follow_up_appointments || ''}
                  onChange={(e) => setCreateForm({ ...createForm, follow_up_appointments: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Planned Discharge Date</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={createForm.planned_discharge_date || ''}
                  onChange={(e) => setCreateForm({ ...createForm, planned_discharge_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleCreate}>
                Create Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Discharge Plan</h3>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                >
                  {DISCHARGE_PLAN_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Discharge Instructions</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={editForm.discharge_instructions || ''}
                  onChange={(e) => setEditForm({ ...editForm, discharge_instructions: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Discharge Summary</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={editForm.discharge_summary || ''}
                  onChange={(e) => setEditForm({ ...editForm, discharge_summary: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit}>
                Update Plan
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  )
}