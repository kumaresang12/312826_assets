import { useState, useEffect } from 'react'
import { get_members, create_member, update_member, get_plans } from '../api-client'
import DataTable from '../components/DataTable'
import type { MemberResponse, MemberListParams, CreateMemberRequest, UpdateMemberRequest, PlanResponse } from '../types'
import { MEMBER_STATUS_OPTIONS } from '../types'

export default function MembersPage() {
  const [members, setMembers] = useState<MemberResponse[]>([])
  const [plans, setPlans] = useState<PlanResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editMember, setEditMember] = useState<MemberResponse | null>(null)
  const [filters, setFilters] = useState<MemberListParams>({})
  const [createForm, setCreateForm] = useState<CreateMemberRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    address: '',
    plan_id: '',
    enrollment_date: ''
  })
  const [updateForm, setUpdateForm] = useState<UpdateMemberRequest>({})

  const loadMembers = async (params: MemberListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_members(params)
      setMembers(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadPlans = async () => {
    try {
      const response = await get_plans({ status: 'active' })
      setPlans(response.items)
    } catch (err) {
      console.error('Failed to load plans:', err)
    }
  }

  useEffect(() => {
    loadMembers(filters)
  }, [filters])

  useEffect(() => {
    loadPlans()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newMember = await create_member(createForm)
      setMembers([...members, newMember])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        date_of_birth: '',
        address: '',
        plan_id: '',
        enrollment_date: ''
      })
      setToast('Member created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editMember) return
    
    try {
      const updatedMember = await update_member(editMember.id, updateForm)
      setMembers(members.map(m => m.id === editMember.id ? updatedMember : m))
      setEditMember(null)
      setUpdateForm({})
      setToast('Member updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (member: MemberResponse) => {
    setEditMember(member)
    setUpdateForm({
      first_name: member.first_name,
      last_name: member.last_name,
      email: member.email,
      phone: member.phone,
      address: member.address,
      status: member.status
    })
  }

  const columns = [
    { key: 'member_number' as keyof MemberResponse, header: 'Member Number' },
    { key: 'first_name' as keyof MemberResponse, header: 'First Name' },
    { key: 'last_name' as keyof MemberResponse, header: 'Last Name' },
    { key: 'email' as keyof MemberResponse, header: 'Email' },
    { key: 'phone' as keyof MemberResponse, header: 'Phone' },
    { 
      key: 'status' as keyof MemberResponse, 
      header: 'Status',
      render: (value: MemberResponse[keyof MemberResponse]) => (
        <span className={`status-pill status-${value}`}>
          {value as string}
        </span>
      )
    },
    { key: 'enrollment_date' as keyof MemberResponse, header: 'Enrollment Date' },
    {
      key: 'id' as keyof MemberResponse,
      header: 'Actions',
      render: (_: MemberResponse[keyof MemberResponse], row: MemberResponse) => (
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
    return <div className="loading">Loading members...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Member Management</h1>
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
          <h2 className="card-title">Members</h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary"
          >
            + Add Member
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search members..."
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              >
                <option value="">All</option>
                {MEMBER_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Plan</label>
              <select
                className="form-select"
                value={filters.plan_id || ''}
                onChange={(e) => setFilters({ ...filters, plan_id: e.target.value })}
              >
                <option value="">All Plans</option>
                {plans.map(plan => (
                  <option key={plan.id} value={plan.id}>{plan.plan_name}</option>
                ))}
              </select>
            </div>
          </div>
          
          <DataTable data={members} columns={columns} />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Member</h3>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.phone}
                    onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date of Birth *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.date_of_birth}
                    onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.address || ''}
                    onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Plan *</label>
                  <select
                    className="form-select"
                    value={createForm.plan_id}
                    onChange={(e) => setCreateForm({ ...createForm, plan_id: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  >
                    <option value="">Select a plan</option>
                    {plans.map(plan => (
                      <option key={plan.id} value={plan.id}>{plan.plan_name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.enrollment_date || ''}
                    onChange={(e) => setCreateForm({ ...createForm, enrollment_date: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Member
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editMember && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Member</h3>
              <button onClick={() => setEditMember(null)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleUpdateSubmit}>
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.first_name || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, first_name: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.last_name || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, last_name: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={updateForm.email || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, email: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={updateForm.phone || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, phone: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea
                    className="form-textarea"
                    value={updateForm.address || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, address: e.target.value })}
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
                    {MEMBER_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setEditMember(null)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Member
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