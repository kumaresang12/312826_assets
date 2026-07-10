import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { Department, DepartmentCreate, DepartmentUpdate, User } from '../types'
import { get_departments, create_department, update_department, get_users } from '../api-client'

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState<DepartmentCreate>({
    name: '',
    code: ''
  })
  const [editForm, setEditForm] = useState<DepartmentUpdate>({})

  useEffect(() => {
    loadData()
    loadUsers()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_departments()
      setDepartments(data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = async () => {
    try {
      const response = await get_users()
      setUsers(response.data)
    } catch (error) {
      console.error('Failed to load users:', error)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_department(createForm)
      setShowCreateModal(false)
      setCreateForm({ name: '', code: '' })
      loadData()
      setToast('Department created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDepartment) return
    try {
      await update_department(editingDepartment.id, editForm)
      setShowEditModal(false)
      setEditingDepartment(null)
      setEditForm({})
      loadData()
      setToast('Department updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (department: Department) => {
    setEditingDepartment(department)
    setEditForm({
      name: department.name,
      code: department.code,
      head_id: department.head_id || undefined
    })
    setShowEditModal(true)
  }

  const columns: Column<Department>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'head_name', header: 'Department Head' },
    { key: 'teacher_count', header: 'Teachers' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, department) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(department)}
          >
            Edit
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Departments</h1>
        <p className="page-subtitle">Manage school departments and their heads</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All Departments</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={loadData}>
              Refresh
            </button>
            <button 
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Add Department
            </button>
          </div>
        </div>
        <div className="card-body">
          <DataTable 
            data={departments}
            columns={columns}
            loading={loading}
            emptyMessage="No departments found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Add Department</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Code</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.code}
                    onChange={(e) => setCreateForm({ ...createForm, code: e.target.value })}
                    required
                    maxLength={10}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department Head</label>
                  <select 
                    className="form-select"
                    value={createForm.head_id || ''}
                    onChange={(e) => setCreateForm({ ...createForm, head_id: e.target.value || undefined })}
                  >
                    <option value="">Select Head</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.full_name || `${user.first_name} ${user.last_name}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ padding: '1.5rem', borderTop: '1px solid var(--gray-200)', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingDepartment && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Department</h3>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Code</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.code || ''}
                    onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
                    maxLength={10}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department Head</label>
                  <select 
                    className="form-select"
                    value={editForm.head_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, head_id: e.target.value || undefined })}
                  >
                    <option value="">Select Head</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.full_name || `${user.first_name} ${user.last_name}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ padding: '1.5rem', borderTop: '1px solid var(--gray-200)', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
          <button 
            style={{ marginLeft: '1rem', background: 'none', border: 'none', fontSize: '1.2rem' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}