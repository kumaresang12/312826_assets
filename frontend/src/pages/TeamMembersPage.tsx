import { useState, useEffect } from 'react'
import { DataTable, Column } from '../components/DataTable'
import { TeamMemberResponse, TeamMemberRequest, TeamMemberListParams, TEAM_MEMBER_ROLE_OPTIONS, TeamMemberRole } from '../types'
import { get_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client'

export function TeamMembersPage() {
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null)
  const [filters, setFilters] = useState<TeamMemberListParams>({})
  const [createForm, setCreateForm] = useState<TeamMemberRequest>({
    name: '',
    email: '',
    role: 'developer',
    avatar_url: null
  })
  const [editForm, setEditForm] = useState<TeamMemberRequest | null>(null)

  useEffect(() => {
    loadTeamMembers()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadTeamMembers = async () => {
    try {
      setLoading(true)
      const response = await get_team_members(filters)
      setTeamMembers(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newMember = await create_team_member(createForm)
      setTeamMembers(prev => [...prev, newMember])
      setShowCreateModal(false)
      setCreateForm({
        name: '',
        email: '',
        role: 'developer',
        avatar_url: null
      })
      setToast('Team member created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingMember || !editForm) return
    try {
      const updatedMember = await update_team_member(editingMember.id, editForm)
      setTeamMembers(prev => prev.map(m => m.id === editingMember.id ? updatedMember : m))
      setShowEditModal(false)
      setEditingMember(null)
      setEditForm(null)
      setToast('Team member updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleDelete = async (member: TeamMemberResponse) => {
    if (!window.confirm(`Are you sure you want to delete "${member.name}"?`)) return
    try {
      await delete_team_member(member.id)
      setTeamMembers(prev => prev.filter(m => m.id !== member.id))
      setToast('Team member deleted successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (member: TeamMemberResponse) => {
    setEditingMember(member)
    setEditForm({
      name: member.name,
      email: member.email,
      role: member.role,
      avatar_url: member.avatar_url
    })
    setShowEditModal(true)
  }

  const getRoleBadge = (role: TeamMemberRole) => {
    const classes = {
      admin: 'badge badge-purple',
      manager: 'badge badge-blue',
      developer: 'badge badge-green',
      designer: 'badge badge-pink',
      qa: 'badge badge-orange'
    }
    return <span className={classes[role]}>{role}</span>
  }

  const getAvatarDisplay = (member: TeamMemberResponse) => {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="avatar">
          {member.avatar_url ? (
            <img src={member.avatar_url} alt={member.name} style={{ width: '100%', height: '100%', borderRadius: '50%' }} />
          ) : (
            member.name.split(' ').map(n => n[0]).join('').toUpperCase()
          )}
        </div>
        {member.name}
      </div>
    )
  }

  const columns: Column<TeamMemberResponse>[] = [
    { 
      key: 'name', 
      header: 'Name',
      render: (_, row) => getAvatarDisplay(row)
    },
    { key: 'email', header: 'Email' },
    { 
      key: 'role', 
      header: 'Role',
      render: (value) => getRoleBadge(value as TeamMemberRole)
    },
    { key: 'assigned_tasks', header: 'Assigned Tasks' },
    { key: 'completed_tasks', header: 'Completed Tasks' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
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
        <h1 className="page-title">Team Members</h1>
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Member
        </button>
      </div>

      <div className="filters">
        <select
          className="select"
          value={filters.role || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, role: e.target.value as TeamMemberRole || undefined }))}
        >
          <option value="">All Roles</option>
          {TEAM_MEMBER_ROLE_OPTIONS.map(role => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
        <input
          type="text"
          className="input"
          placeholder="Search team members..."
          value={filters.search || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
        />
      </div>

      <DataTable
        data={teamMembers}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No team members found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Team Member</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.role}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, role: e.target.value as TeamMemberRole }))}
                  >
                    {TEAM_MEMBER_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Avatar URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={createForm.avatar_url || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, avatar_url: e.target.value || null }))}
                  />
                </div>
              </div>
              <div className="form-actions">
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

      {showEditModal && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    required
                    value={editForm.role}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, role: e.target.value as TeamMemberRole } : null)}
                  >
                    {TEAM_MEMBER_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Avatar URL</label>
                  <input
                    type="url"
                    className="form-input"
                    value={editForm.avatar_url || ''}
                    onChange={(e) => setEditForm(prev => prev ? { ...prev, avatar_url: e.target.value || null } : null)}
                  />
                </div>
              </div>
              <div className="form-actions">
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
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}