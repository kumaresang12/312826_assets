import { useState, useEffect } from 'react'
import type { DepartmentResponse, CreateDepartmentRequest, UpdateDepartmentRequest } from '../types'
import { get_departments, create_department, update_department, delete_department } from '../api-client'
import DataTable, { type Column } from '../components/DataTable'

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingDepartment, setEditingDepartment] = useState<DepartmentResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateDepartmentRequest>({
    name: '',
    code: ''
  })
  const [editForm, setEditForm] = useState<UpdateDepartmentRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const loadDepartments = async () => {
    try {
      setLoading(true)
      const response = await get_departments()
      setDepartments(response.data)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDepartments()
  }, [])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDepartment = await create_department(createForm)
      setDepartments([...departments, newDepartment])
      setShowCreateModal(false)
      setCreateForm({ name: '', code: '' })
      setToast('Department created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingDepartment || !editForm) return
    try {
      const updatedDepartment = await update_department(editingDepartment.id, editForm)
      setDepartments(departments.map(d => d.id === updatedDepartment.id ? updatedDepartment : d))
      setShowEditModal(false)
      setEditingDepartment(null)
      setEditForm(null)
      setToast('Department updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleDelete = async (department: DepartmentResponse) => {
    if (!window.confirm(`Delete department ${department.name}?`)) return
    try {
      await delete_department(department.id)
      setDepartments(departments.filter(d => d.id !== department.id))
      setToast('Department deleted successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEdit = (department: DepartmentResponse) => {
    setEditingDepartment(department)
    setEditForm({
      name: department.name,
      code: department.code,
      description: department.description || ''
    })
    setShowEditModal(true)
  }

  const columns: Column<DepartmentResponse>[] = [
    { key: 'code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: (value) => String(value || '-') },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-error" onClick={() => handleDelete(row)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Departments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Department
        </button>
      </div>

      <DataTable 
        data={departments} 
        columns={columns} 
        loading={loading}
        emptyMessage="No departments found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Department</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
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
                    <label className="form-label">Code *</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={createForm.code}
                      onChange={(e) => setCreateForm({...createForm, code: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-input"
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Department</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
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
                    <label className="form-label">Code</label>
                    <input 
                      type="text" 
                      className="form-input"
                      value={editForm.code || ''}
                      onChange={(e) => setEditForm({...editForm, code: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-input"
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                      rows={3}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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
        <div className={`toast ${toast.includes('success') ? '' : 'toast-error'}`}>
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '0.5rem', background: 'none', border: 'none', color: 'inherit' }}>×</button>
        </div>
      )}
    </>
  )
}