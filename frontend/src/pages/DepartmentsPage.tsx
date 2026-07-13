import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_departments, create_department, update_department, delete_department, get_employees } from '../api-client'
import type { DepartmentResponse, DepartmentRequest, EmployeeResponse } from '../types'

function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editDepartment, setEditDepartment] = useState<DepartmentResponse | null>(null)
  const [form, setForm] = useState<DepartmentRequest>({ name: '', description: '' })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    loadDepartments()
    loadEmployees()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadDepartments = async () => {
    setLoading(true)
    try {
      const data = await get_departments()
      setDepartments(data)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployees = async () => {
    try {
      const response = await get_employees({ status: ['ACTIVE'] })
      setEmployees(response.data)
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newDepartment = await create_department(form)
      setDepartments(prev => [newDepartment, ...prev])
      setShowCreateModal(false)
      setForm({ name: '', description: '' })
      setToast('Department created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editDepartment) return
    try {
      const updatedDepartment = await update_department(editDepartment.id, form)
      setDepartments(prev => prev.map(dept => dept.id === editDepartment.id ? updatedDepartment : dept))
      setEditDepartment(null)
      setToast('Department updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this department?')) return
    try {
      await delete_department(id)
      setDepartments(prev => prev.filter(dept => dept.id !== id))
      setToast('Department deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (department: DepartmentResponse) => {
    setEditDepartment(department)
    setForm({
      name: department.name,
      description: department.description,
      manager_id: department.manager_id
    })
  }

  const columns: Column<DepartmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    { key: 'manager_name', header: 'Manager' },
    { key: 'employee_count', header: 'Employees' },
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
        <h1 className="page-title">Departments</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Department</button>
      </div>

      <DataTable data={departments} columns={columns} loading={loading} emptyMessage="No departments found" />

      {(showCreateModal || editDepartment) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editDepartment ? 'Edit Department' : 'Add Department'}</h2>
              <button 
                className="close-btn" 
                onClick={() => { setShowCreateModal(false); setEditDepartment(null); }}
              >
                ×
              </button>
            </div>
            <form onSubmit={editDepartment ? handleEdit : handleCreate} className="form-grid">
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
                <label className="form-label">Manager</label>
                <select
                  className="form-select"
                  value={form.manager_id || ''}
                  onChange={e => setForm(prev => ({ ...prev, manager_id: e.target.value || undefined }))}
                >
                  <option value="">Select Manager</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => { setShowCreateModal(false); setEditDepartment(null); }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editDepartment ? 'Update' : 'Create'}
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

export default DepartmentsPage