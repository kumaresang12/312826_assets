import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_groups, create_group, update_group, add_group_member } from '../api-client'
import type { GroupResponse, CreateGroupRequest, UpdateGroupRequest, AddGroupMemberRequest } from '../types'
import { DEFAULT_SPLIT_TYPE_OPTIONS, ROLE_OPTIONS } from '../types'

function GroupsPage() {
  const navigate = useNavigate()
  const [groups, setGroups] = useState<GroupResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAddMemberModal, setShowAddMemberModal] = useState(false)
  const [editingGroup, setEditingGroup] = useState<GroupResponse | null>(null)
  const [addingMemberToGroup, setAddingMemberToGroup] = useState<GroupResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateGroupRequest>({
    name: '',
    description: '',
    default_split_type: 'equal'
  })
  const [editForm, setEditForm] = useState<UpdateGroupRequest | null>(null)
  const [memberForm, setMemberForm] = useState<AddGroupMemberRequest>({
    user_email: '',
    role: 'contributor'
  })

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_groups()
      setGroups(data)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newGroup = await create_group(createForm)
      setGroups([newGroup, ...groups])
      setShowCreateModal(false)
      setCreateForm({ name: '', description: '', default_split_type: 'equal' })
      setToast('Group created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingGroup || !editForm) return
    try {
      const updatedGroup = await update_group(editingGroup.id, editForm)
      setGroups(groups.map(group => group.id === editingGroup.id ? updatedGroup : group))
      setShowEditModal(false)
      setEditingGroup(null)
      setEditForm(null)
      setToast('Group updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!addingMemberToGroup) return
    try {
      await add_group_member(addingMemberToGroup.id, memberForm)
      setShowAddMemberModal(false)
      setAddingMemberToGroup(null)
      setMemberForm({ user_email: '', role: 'contributor' })
      setToast('Member added successfully')
      loadData() // Reload to update member count
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const openEditModal = (group: GroupResponse) => {
    setEditingGroup(group)
    setEditForm({
      name: group.name,
      description: group.description,
      default_split_type: group.default_split_type
    })
    setShowEditModal(true)
  }

  const openAddMemberModal = (group: GroupResponse) => {
    setAddingMemberToGroup(group)
    setShowAddMemberModal(true)
  }

  const columns: Column<GroupResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'description', 
      header: 'Description',
      render: (value) => String(value || '-')
    },
    {
      key: 'member_count',
      header: 'Member Count',
      render: (value) => (
        <span className="badge">{String(value)} members</span>
      )
    },
    {
      key: 'default_split_type',
      header: 'Default Split Type',
      render: (value) => String(value).replace('_', ' ')
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="table-actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => navigate(`/groups/${value}`)}
          >
            View Details
          </button>
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => openAddMemberModal(row)}
          >
            + Add Member
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Groups</h1>
        <p className="page-description">Manage expense sharing groups</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Create Group
        </button>
      </div>

      <DataTable
        data={groups}
        columns={columns}
        loading={loading}
        emptyMessage="No groups found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Group</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({...createForm, name: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description || ''}
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value || undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Default Split Type *</label>
                  <select
                    className="form-select"
                    value={createForm.default_split_type}
                    onChange={(e) => setCreateForm({...createForm, default_split_type: e.target.value as any})}
                    required
                  >
                    {DEFAULT_SPLIT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Group</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Group</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value || undefined})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Default Split Type</label>
                  <select
                    className="form-select"
                    value={editForm.default_split_type || ''}
                    onChange={(e) => setEditForm({...editForm, default_split_type: e.target.value as any})}
                  >
                    {DEFAULT_SPLIT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Group</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddMemberModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add Member to {addingMemberToGroup?.name}</h3>
              <button className="modal-close" onClick={() => setShowAddMemberModal(false)}>×</button>
            </div>
            <form onSubmit={handleAddMember}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">User Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={memberForm.user_email}
                    onChange={(e) => setMemberForm({...memberForm, user_email: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    value={memberForm.role}
                    onChange={(e) => setMemberForm({...memberForm, role: e.target.value as any})}
                    required
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddMemberModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Add Member</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  )
}

export default GroupsPage