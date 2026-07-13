import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_roles, create_role, update_role, delete_role, get_departments } from '../api-client'
import type { RoleResponse, RoleRequest, DepartmentResponse } from '../types'

function RolesPage() {
  const [roles, setRoles] = useState<RoleResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editRole, setEditRole] = useState<RoleResponse | null>(null)
  const [form, setForm] = useState<RoleRequest>({ name: '', description: '', is_company_wide: false, permissions: {} })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadRoles()
  }, [departmentFilter])

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await get_departments()
        setDepartments(data)
      } catch (e) {
        setToast((e as Error).message)
      }
    }
    loadDepartments()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadRoles = async () => {
    setLoading(true)
    try {
      const data = await get_roles({ department_id: departmentFilter || undefined })
      setRoles(data)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newRole = await create_role(form)
      setRoles(prev => [newRole, ...prev])
      setShowCreateModal(false)
      setForm({ name: '', description: '', is_company_wide: false, permissions: {} })
      setToast('Role created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editRole) return
    try {
      const updatedRole = await update_role(editRole.id, form)
      setRoles(prev => prev.map(role => role.id === editRole.id ? updatedRole : role))
      setEditRole(null)
      setToast('Role updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this role?')) return
    try {
      await delete_role(id)
      setRoles(prev => prev.filter(role => role.id !== id))
      setToast('Role deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (role: RoleResponse) => {
    setEditRole(role)
    setForm({
      name: role.name,
      description: role.description,
      department_id: role.department_id,
      is_company_wide: role.is_company_wide,
      permissions: role.permissions
    })
  }

  const columns: Column<RoleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    { key: 'department_name', header: 'Department' },
    { 
      key: 'is_company_wide', 
      header: 'Company Wide', 
      render: (value) => value ? <span className="badge badge-active">Company-wide</span> : null
    },
    { 
      key: 'id', 
      header: 'Actions', 
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Roles</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Role</button>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={departmentFilter}
              onChange={e => setDepartmentFilter(e.target.value)}
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable data={roles} columns={columns} loading={loading} emptyMessage="No roles found" />

      {(showCreateModal || editRole) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editRole ? 'Edit Role' : 'Add Role'}</h2>
              <button 
                className="close-btn" 
                onClick={() => { setShowCreateModal(false); setEditRole(null); }}
              >
                ×
              </button>
            </div>
            <form onSubmit={editRole ? handleEdit : handleCreate} className="form-grid">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={form.description}
                  onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department</label>
                <select
                  className="form-select"
                  value={form.department_id || ''}
                  onChange={e => setForm(prev => ({ ...prev, department_id: e.target.value || undefined }))}
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={form.is_company_wide}
                    onChange={e => setForm(prev => ({ ...prev, is_company_wide: e.target.checked }))}
                  />
                  Company-wide role
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Permissions (JSON)</label>
                <textarea
                  className="form-input"
                  rows={4}
                  value={JSON.stringify(form.permissions, null, 2)}
                  onChange={e => {
                    try {
                      const permissions = JSON.parse(e.target.value)
                      setForm(prev => ({ ...prev, permissions }))
                    } catch {
                      // Invalid JSON, ignore
                    }
                  }}
                  placeholder="{}"
                />
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => { setShowCreateModal(false); setEditRole(null); }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editRole ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>{toast}</div>}
    </div>
  )
}

export default RolesPage