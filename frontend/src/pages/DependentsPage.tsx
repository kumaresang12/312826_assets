import { useState, useEffect } from 'react'
import { get_current_member, get_member_dependents, get_dependents, create_dependent, update_dependent, delete_dependent, get_members } from '../api-client'
import DataTable from '../components/DataTable'
import type { DependentResponse, DependentListParams, CreateDependentRequest, UpdateDependentRequest, MemberResponse } from '../types'
import { RELATIONSHIP_OPTIONS } from '../types'

export default function DependentsPage() {
  const [dependents, setDependents] = useState<DependentResponse[]>([])
  const [members, setMembers] = useState<MemberResponse[]>([])
  const [currentMember, setCurrentMember] = useState<MemberResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editDependent, setEditDependent] = useState<DependentResponse | null>(null)
  const [filters, setFilters] = useState<DependentListParams>({})
  const [isAdminView, setIsAdminView] = useState(false)
  const [createForm, setCreateForm] = useState<CreateDependentRequest>({
    member_id: '',
    first_name: '',
    last_name: '',
    date_of_birth: '',
    relationship: 'spouse',
    is_covered: true,
    coverage_start_date: ''
  })
  const [updateForm, setUpdateForm] = useState<UpdateDependentRequest>({})

  useEffect(() => {
    const path = window.location.pathname
    setIsAdminView(path.includes('/admin/'))
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const path = window.location.pathname
      
      if (path.includes('/admin/')) {
        const [dependentsResponse, membersResponse] = await Promise.all([
          get_dependents(filters),
          get_members({ page_size: 100 })
        ])
        setDependents(dependentsResponse.items)
        setMembers(membersResponse.items)
      } else {
        const member = await get_current_member()
        setCurrentMember(member)
        const dependentsData = await get_member_dependents(member.id)
        setDependents(dependentsData)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdminView) {
      loadAdminDependents()
    }
  }, [filters])

  const loadAdminDependents = async () => {
    try {
      const response = await get_dependents(filters)
      setDependents(response.items)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDependent = await create_dependent(createForm)
      setDependents([...dependents, newDependent])
      setShowCreateModal(false)
      setCreateForm({
        member_id: '',
        first_name: '',
        last_name: '',
        date_of_birth: '',
        relationship: 'spouse',
        is_covered: true,
        coverage_start_date: ''
      })
      setToast('Dependent created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editDependent) return
    
    try {
      const updatedDependent = await update_dependent(editDependent.id, updateForm)
      setDependents(dependents.map(d => d.id === editDependent.id ? updatedDependent : d))
      setEditDependent(null)
      setUpdateForm({})
      setToast('Dependent updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this dependent?')) return
    
    try {
      await delete_dependent(id)
      setDependents(dependents.filter(d => d.id !== id))
      setToast('Dependent deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (dependent: DependentResponse) => {
    setEditDependent(dependent)
    setUpdateForm({
      first_name: dependent.first_name,
      last_name: dependent.last_name,
      relationship: dependent.relationship,
      is_covered: dependent.is_covered,
      coverage_start_date: dependent.coverage_start_date
    })
  }

  const columns = [
    { key: 'first_name' as keyof DependentResponse, header: 'First Name' },
    { key: 'last_name' as keyof DependentResponse, header: 'Last Name' },
    { key: 'relationship' as keyof DependentResponse, header: 'Relationship' },
    { key: 'date_of_birth' as keyof DependentResponse, header: 'Date of Birth' },
    { 
      key: 'is_covered' as keyof DependentResponse, 
      header: 'Covered',
      render: (value: DependentResponse[keyof DependentResponse]) => (value as boolean) ? 'Yes' : 'No'
    },
    { key: 'coverage_start_date' as keyof DependentResponse, header: 'Coverage Start' },
    ...(isAdminView ? [{
      key: 'id' as keyof DependentResponse,
      header: 'Actions',
      render: (_: DependentResponse[keyof DependentResponse], row: DependentResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-secondary btn-sm"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="btn btn-secondary btn-sm"
            style={{ backgroundColor: 'var(--danger)', color: 'white' }}
          >
            Delete
          </button>
        </div>
      )
    }] : [])
  ]

  if (loading) {
    return <div className="loading">Loading dependents...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">
          {isAdminView ? 'Dependent Management' : 'My Dependents'}
        </h1>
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
          <h2 className="card-title">Dependents</h2>
          {isAdminView && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              + Add Dependent
            </button>
          )}
        </div>
        <div className="card-body">
          {isAdminView && (
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Member</label>
                <select
                  className="form-select"
                  value={filters.member_id || ''}
                  onChange={(e) => setFilters({ ...filters, member_id: e.target.value })}
                >
                  <option value="">All Members</option>
                  {members.map(member => (
                    <option key={member.id} value={member.id}>
                      {member.first_name} {member.last_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="filter-group">
                <label className="filter-label">Relationship</label>
                <select
                  className="form-select"
                  value={filters.relationship || ''}
                  onChange={(e) => setFilters({ ...filters, relationship: e.target.value })}
                >
                  <option value="">All</option>
                  {RELATIONSHIP_OPTIONS.map(rel => (
                    <option key={rel} value={rel}>{rel}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
          
          <DataTable data={dependents} columns={columns} />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create Dependent</h3>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleCreateSubmit}>
                <div className="form-group">
                  <label className="form-label">Member *</label>
                  <select
                    className="form-select"
                    value={createForm.member_id}
                    onChange={(e) => setCreateForm({ ...createForm, member_id: e.target.value })}
                    required
                    style={{ width: '100%' }}
                  >
                    <option value="">Select a member</option>
                    {members.map(member => (
                      <option key={member.id} value={member.id}>
                        {member.first_name} {member.last_name}
                      </option>
                    ))}
                  </select>
                </div>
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
                  <label className="form-label">Relationship *</label>
                  <select
                    className="form-select"
                    value={createForm.relationship}
                    onChange={(e) => setCreateForm({ ...createForm, relationship: e.target.value as any })}
                    required
                    style={{ width: '100%' }}
                  >
                    {RELATIONSHIP_OPTIONS.map(rel => (
                      <option key={rel} value={rel}>{rel}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={createForm.is_covered}
                      onChange={(e) => setCreateForm({ ...createForm, is_covered: e.target.checked })}
                    />
                    Is Covered
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Coverage Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.coverage_start_date || ''}
                    onChange={(e) => setCreateForm({ ...createForm, coverage_start_date: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Create Dependent
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editDependent && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Dependent</h3>
              <button onClick={() => setEditDependent(null)}>×</button>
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
                  <label className="form-label">Relationship</label>
                  <select
                    className="form-select"
                    value={updateForm.relationship || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, relationship: e.target.value as any })}
                    style={{ width: '100%' }}
                  >
                    <option value="">Select relationship</option>
                    {RELATIONSHIP_OPTIONS.map(rel => (
                      <option key={rel} value={rel}>{rel}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <input
                      type="checkbox"
                      checked={updateForm.is_covered || false}
                      onChange={(e) => setUpdateForm({ ...updateForm, is_covered: e.target.checked })}
                    />
                    Is Covered
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Coverage Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={updateForm.coverage_start_date || ''}
                    onChange={(e) => setUpdateForm({ ...updateForm, coverage_start_date: e.target.value })}
                    style={{ width: '100%' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                  <button type="button" onClick={() => setEditDependent(null)} className="btn btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Update Dependent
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