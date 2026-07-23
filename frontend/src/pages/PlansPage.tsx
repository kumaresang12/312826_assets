import { useState, useEffect } from 'react'
import { get_plans, create_plan, update_plan } from '../api-client'
import DataTable from '../components/DataTable'
import type { PlanResponse, PlanListParams, CreatePlanRequest, UpdatePlanRequest } from '../types'
import { PLAN_STATUS_OPTIONS, PLAN_TYPE_OPTIONS } from '../types'

export default function PlansPage() {
  const [plans, setPlans] = useState<PlanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editPlan, setEditPlan] = useState<PlanResponse | null>(null)
  const [filters, setFilters] = useState<PlanListParams>({})
  const [createForm, setCreateForm] = useState<CreatePlanRequest>({
    plan_name: '',
    plan_code: '',
    plan_type: 'individual',
    description: '',
    monthly_premium: 0,
    deductible_individual: 0,
    deductible_family: 0,
    out_of_pocket_max_individual: 0,
    out_of_pocket_max_family: 0,
    copay_primary_care: 0,
    copay_specialist: 0
  })
  const [updateForm, setUpdateForm] = useState<UpdatePlanRequest>({})

  useEffect(() => {
    loadPlans(filters)
  }, [filters])

  const loadPlans = async (params: PlanListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_plans(params)
      setPlans(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newPlan = await create_plan(createForm)
      setPlans([...plans, newPlan])
      setShowCreateModal(false)
      setCreateForm({
        plan_name: '',
        plan_code: '',
        plan_type: 'individual',
        description: '',
        monthly_premium: 0,
        deductible_individual: 0,
        deductible_family: 0,
        out_of_pocket_max_individual: 0,
        out_of_pocket_max_family: 0,
        copay_primary_care: 0,
        copay_specialist: 0
      })
      setToast('Plan created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editPlan) return
    
    try {
      const updatedPlan = await update_plan(editPlan.id, updateForm)
      setPlans(plans.map(p => p.id === editPlan.id ? updatedPlan : p))
      setEditPlan(null)
      setUpdateForm({})
      setToast('Plan updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (plan: PlanResponse) => {
    setEditPlan(plan)
    setUpdateForm({
      plan_name: plan.plan_name,
      description: plan.description,
      monthly_premium: plan.monthly_premium,
      deductible_individual: plan.deductible_individual,
      deductible_family: plan.deductible_family,
      out_of_pocket_max_individual: plan.out_of_pocket_max_individual,
      out_of_pocket_max_family: plan.out_of_pocket_max_family,
      copay_primary_care: plan.copay_primary_care,
      copay_specialist: plan.copay_specialist,
      status: plan.status
    })
  }

  const columns = [
    { key: 'plan_code' as keyof PlanResponse, header: 'Plan Code' },
    { key: 'plan_name' as keyof PlanResponse, header: 'Plan Name' },
    { key: 'plan_type' as keyof PlanResponse, header: 'Type' },
    { 
      key: 'monthly_premium' as keyof PlanResponse, 
      header: 'Monthly Premium',
      render: (value: PlanResponse[keyof PlanResponse]) => `$${(value as number).toFixed(2)}`
    },
    { 
      key: 'status' as keyof PlanResponse, 
      header: 'Status',
      render: (value: PlanResponse[keyof PlanResponse]) => (
        <span className={`status-pill status-${value}`}>
          {value as string}
        </span>
      )
    },
    {
      key: 'id' as keyof PlanResponse,
      header: 'Actions',
      render: (_: PlanResponse[keyof PlanResponse], row: PlanResponse) => (
        <button
          onClick={() => openEditModal(row)}
          className="btn btn-secondary btn-sm"
        >
          Edit
        </button>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading plans...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Insurance Plans</h1>
      </div>

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}

      {error && (
        <div className="error">
          {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Plans</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            + Add Plan
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="">All</option>
                {PLAN_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Plan Type</label>
              <select
                className="form-select"
                value={filters.plan_type || ''}
                onChange={(e) => setFilters({ ...filters, plan_type: e.target.value })}
              >
                <option value="">All</option>
                {PLAN_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>
          
          <DataTable data={plans} columns={columns} />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Plan</h3>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Plan Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.plan_name}
                    onChange={(e) => setCreateForm({ ...createForm, plan_name: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Plan Code *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.plan_code}
                    onChange={(e) => setCreateForm({ ...createForm, plan_code: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Plan Type *</label>
                  <select
                    className="form-select"
                    value={createForm.plan_type}
                    onChange={(e) => setCreateForm({ ...createForm, plan_type: e.target.value as any })}
                    required
                    style={{ width: '100%' }}
                  >
                    {PLAN_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Premium *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.monthly_premium}
                    onChange={(e) => setCreateForm({ ...createForm, monthly_premium: Number(e.target.value) })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Individual Deductible *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.deductible_individual}
                    onChange={(e) => setCreateForm({ ...createForm, deductible_individual: Number(e.target.value) })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Family Deductible *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.deductible_family}
                    onChange={(e) => setCreateForm({ ...createForm, deductible_family: Number(e.target.value) })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Individual Out-of-Pocket Max *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.out_of_pocket_max_individual}
                    onChange={(e) => setCreateForm({ ...createForm, out_of_pocket_max_individual: Number(e.target.value) })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Family Out-of-Pocket Max *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.out_of_pocket_max_family}
                    onChange={(e) => setCreateForm({ ...createForm, out_of_pocket_max_family: Number(e.target.value) })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Primary Care Copay *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.copay_primary_care}
                    onChange={(e) => setCreateForm({ ...createForm, copay_primary_care: Number(e.target.value) })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialist Copay *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={createForm.copay_specialist}
                    onChange={(e) => setCreateForm({ ...createForm, copay_specialist: Number(e.target.value) })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Plan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editPlan && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Plan</h3>
              <button onClick={() => setEditPlan(null)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleUpdateSubmit}>
                <div className="form-group">
                  <label className="form-label">Plan Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.plan_name || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, plan_name: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={updateForm.description || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Premium</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={updateForm.monthly_premium || 0}
                    onChange={(e) => setUpdateForm({ ...updateForm, monthly_premium: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Individual Deductible</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={updateForm.deductible_individual || 0}
                    onChange={(e) => setUpdateForm({ ...updateForm, deductible_individual: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Family Deductible</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={updateForm.deductible_family || 0}
                    onChange={(e) => setUpdateForm({ ...updateForm, deductible_family: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Individual Out-of-Pocket Max</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={updateForm.out_of_pocket_max_individual || 0}
                    onChange={(e) => setUpdateForm({ ...updateForm, out_of_pocket_max_individual: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Family Out-of-Pocket Max</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={updateForm.out_of_pocket_max_family || 0}
                    onChange={(e) => setUpdateForm({ ...updateForm, out_of_pocket_max_family: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Primary Care Copay</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={updateForm.copay_primary_care || 0}
                    onChange={(e) => setUpdateForm({ ...updateForm, copay_primary_care: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Specialist Copay</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={updateForm.copay_specialist || 0}
                    onChange={(e) => setUpdateForm({ ...updateForm, copay_specialist: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={updateForm.status || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value as any })}
                    style={{ width: '100%' }}
                  >
                    <option value="">Select status</option>
                    {PLAN_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setEditPlan(null)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Plan
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}