import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client'
import type { EmployeeResponse, EmployeeRequest, EmployeeListParams } from '../types'
import { ROLE_OPTIONS } from '../types'

export default function EmployeesPage() {
  const navigate = useNavigate()
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<EmployeeListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editEmployee, setEditEmployee] = useState<EmployeeResponse | null>(null)
  const [form, setForm] = useState<EmployeeRequest>({
    employee_id: '',
    first_name: '',
    last_name: '',
    email: '',
    department: '',
    role: 'employee'
  })
  const [submitting, setSubmitting] = useState(false)

  const loadEmployees = async (params: EmployeeListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_employees(params)
      setEmployees(response.data)
      setError(null)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEmployees(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (key: keyof EmployeeListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  const handleCreate = async () => {
    try {
      setSubmitting(true)
      await create_employee(form)
      setToast('Employee created successfully')
      setShowCreateModal(false)
      setForm({
        employee_id: '',
        first_name: '',
        last_name: '',
        email: '',
        department: '',
        role: 'employee'
      })
      loadEmployees(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (employee: EmployeeResponse) => {
    setEditEmployee(employee)
    setForm({
      employee_id: employee.employee_id,
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      phone: employee.phone,
      department: employee.department,
      role: employee.role,
      manager_id: employee.manager_id,
      hire_date: employee.hire_date
    })
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!editEmployee) return
    try {
      setSubmitting(true)
      await update_employee(editEmployee.id, form)
      setToast('Employee updated successfully')
      setShowEditModal(false)
      setEditEmployee(null)
      loadEmployees(filters)
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return
    try {
      await delete_employee(id)
      setToast('Employee deleted successfully')
      loadEmployees(filters)
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { 
      key: 'first_name', 
      header: 'Full Name',
      render: (_, row) => (
        <button 
          className="button button-secondary button-sm"
          onClick={() => navigate(`/employees/${row.id}`)}
        >
          {row.first_name} {row.last_name}
        </button>
      )
    },
    { key: 'department', header: 'Department' },
    { 
      key: 'role', 
      header: 'Role',
      render: (value) => <span className="badge badge-manager">{value}</span>
    },
    { key: 'manager_name', header: 'Manager' },
    { key: 'hire_date', header: 'Hire Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="icon-button"
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-button"
            onClick={() => handleDelete(row.id, `${row.first_name} ${row.last_name}`)}
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <p className="page-description">Manage employee directory and information</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            className="input"
            type="text"
            placeholder="Search employees..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input
            className="input"
            type="text"
            placeholder="Filter by department..."
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          />
        </div>
        <button 
          className="button button-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Employee
        </button>
      </div>

      <div className="card">
        <DataTable
          data={employees}
          columns={columns}
          loading={loading}
          emptyMessage="No employees found"
        />
      </div>

      {error && <div className="toast toast-error">{error}</div>}
      {toast && <div className="toast toast-success">{toast}</div>}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Employee</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Employee ID</label>
              <input
                className="input"
                type="text"
                value={form.employee_id}
                onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">First Name</label>
              <input
                className="input"
                type="text"
                value={form.first_name}
                onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Last Name</label>
              <input
                className="input"
                type="text"
                value={form.last_name}
                onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Email</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                className="input"
                type="text"
                value={form.phone || ''}
                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Department</label>
              <input
                className="input"
                type="text"
                value={form.department}
                onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Role</label>
              <select
                className="select"
                value={form.role}
                onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value as any }))}
              >
                {ROLE_OPTIONS.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Hire Date</label>
              <input
                className="input"
                type="date"
                value={form.hire_date || ''}
                onChange={(e) => setForm(prev => ({ ...prev, hire_date: e.target.value }))}
              />
            </div>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-primary" 
                onClick={handleCreate}
                disabled={submitting}
              >
                {submitting ? 'Creating...' : 'Create Employee'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editEmployee && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Employee</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Employee ID</label>
              <input
                className="input"
                type="text"
                value={form.employee_id}
                onChange={(e) => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">First Name</label>
              <input
                className="input"
                type="text"
                value={form.first_name}
                onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Last Name</label>
              <input
                className="input"
                type="text"
                value={form.last_name}
                onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Email</label>
              <input
                className="input"
                type="email"
                value={form.email}
                onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                className="input"
                type="text"
                value={form.phone || ''}
                onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Department</label>
              <input
                className="input"
                type="text"
                value={form.department}
                onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label required">Role</label>
              <select
                className="select"
                value={form.role}
                onChange={(e) => setForm(prev => ({ ...prev, role: e.target.value as any }))}
              >
                {ROLE_OPTIONS.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Hire Date</label>
              <input
                className="input"
                type="date"
                value={form.hire_date || ''}
                onChange={(e) => setForm(prev => ({ ...prev, hire_date: e.target.value }))}
              />
            </div>
            <div className="modal-actions">
              <button className="button button-secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </button>
              <button 
                className="button button-primary" 
                onClick={handleUpdate}
                disabled={submitting}
              >
                {submitting ? 'Updating...' : 'Update Employee'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}