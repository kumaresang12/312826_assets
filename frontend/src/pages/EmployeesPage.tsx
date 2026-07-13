import React, { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_employees, create_employee, update_employee, delete_employee, get_departments, get_roles, export_employees } from '../api-client'
import type { EmployeeResponse, EmployeeRequest, EmployeeListParams, DepartmentResponse, RoleResponse } from '../types'
import { EMPLOYEE_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types'

function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [roles, setRoles] = useState<RoleResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<EmployeeListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editEmployee, setEditEmployee] = useState<EmployeeResponse | null>(null)
  const [form, setForm] = useState<EmployeeRequest>({ 
    first_name: '', last_name: '', email: '', department_id: '', role_id: '', status: 'ACTIVE', employment_type: 'FULL_TIME'
  })
  const [toast, setToast] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_items: 0, total_pages: 0 })

  useEffect(() => {
    loadEmployees()
  }, [filters])

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const data = await get_departments()
        setDepartments(data)
      } catch (e) {
        setToast((e as Error).message)
      }
    }
    const loadRoles = async () => {
      try {
        const data = await get_roles()
        setRoles(data)
      } catch (e) {
        setToast((e as Error).message)
      }
    }
    loadDepartments()
    loadRoles()
  }, [])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadEmployees = async () => {
    setLoading(true)
    try {
      const response = await get_employees(filters)
      setEmployees(response.data)
      setPagination(response.pagination)
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newEmployee = await create_employee(form)
      setEmployees(prev => [newEmployee, ...prev])
      setShowCreateModal(false)
      setForm({ first_name: '', last_name: '', email: '', department_id: '', role_id: '', status: 'ACTIVE', employment_type: 'FULL_TIME' })
      setToast('Employee created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editEmployee) return
    try {
      const updatedEmployee = await update_employee(editEmployee.id, form)
      setEmployees(prev => prev.map(emp => emp.id === editEmployee.id ? updatedEmployee : emp))
      setEditEmployee(null)
      setToast('Employee updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return
    try {
      await delete_employee(id)
      setEmployees(prev => prev.filter(emp => emp.id !== id))
      setToast('Employee deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleExport = async () => {
    try {
      const blob = await export_employees({ 
        department_id: filters.department_id, 
        status: Array.isArray(filters.status) && filters.status.length > 0 ? filters.status[0] as any : undefined
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'employees.csv'
      a.click()
      URL.revokeObjectURL(url)
      setToast('Export completed')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (employee: EmployeeResponse) => {
    setEditEmployee(employee)
    setForm({
      employee_id: employee.employee_id,
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      phone: employee.phone,
      department_id: employee.department_id,
      role_id: employee.role_id,
      status: employee.status,
      employment_type: employee.employment_type,
      user_id: employee.user_id
    })
  }

  const getStatusBadge = (status: string) => {
    const className = status === 'ACTIVE' ? 'badge-active' : status === 'INACTIVE' ? 'badge-inactive' : 'badge-leave'
    return <span className={`badge ${className}`}>{status}</span>
  }

  const getEmploymentTypeBadge = (type: string) => {
    const className = type === 'FULL_TIME' ? 'badge-full-time' : type === 'PART_TIME' ? 'badge-part-time' : 'badge-contract'
    return <span className={`badge ${className}`}>{type}</span>
  }

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department_name', header: 'Department' },
    { key: 'role_name', header: 'Role' },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(String(value)) },
    { key: 'employment_type', header: 'Employment Type', render: (value) => getEmploymentTypeBadge(String(value)) },
    { key: 'phone', header: 'Phone' },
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

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    const currentStatus = filters.status || []
    const newStatus = checked 
      ? [...currentStatus, status]
      : currentStatus.filter(s => s !== status)
    setFilters(prev => ({ ...prev, status: newStatus.length > 0 ? newStatus : undefined, page: 1 }))
  }

  const handleEmploymentTypeFilterChange = (type: string, checked: boolean) => {
    const currentTypes = filters.employment_type || []
    const newTypes = checked 
      ? [...currentTypes, type]
      : currentTypes.filter(t => t !== type)
    setFilters(prev => ({ ...prev, employment_type: newTypes.length > 0 ? newTypes : undefined, page: 1 }))
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={handleExport}>Export CSV</button>
          <button className="btn btn-secondary" onClick={loadEmployees}>Refresh</button>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Employee</button>
        </div>
      </div>

      <div className="card">
        <div className="filters">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search employees..."
              value={filters.search || ''}
              onChange={e => setFilters(prev => ({ ...prev, search: e.target.value || undefined, page: 1 }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={filters.department_id || ''}
              onChange={e => setFilters(prev => ({ ...prev, department_id: e.target.value || undefined, page: 1 }))}
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <div className="checkbox-group">
              {EMPLOYEE_STATUS_OPTIONS.map(status => (
                <label key={status} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={(filters.status || []).includes(status)}
                    onChange={e => handleStatusFilterChange(status, e.target.checked)}
                  />
                  {status}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Employment Type</label>
            <div className="checkbox-group">
              {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                <label key={type} className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={(filters.employment_type || []).includes(type)}
                    onChange={e => handleEmploymentTypeFilterChange(type, e.target.checked)}
                  />
                  {type}
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      <DataTable data={employees} columns={columns} loading={loading} emptyMessage="No employees found" />

      {pagination.total_pages > 1 && (
        <div className="pagination">
          {Array.from({ length: pagination.total_pages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              className={`page-btn ${page === pagination.page ? 'active' : ''}`}
              onClick={() => setFilters(prev => ({ ...prev, page }))}
            >
              {page}
            </button>
          ))}
        </div>
      )}

      {(showCreateModal || editEmployee) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">{editEmployee ? 'Edit Employee' : 'Add Employee'}</h2>
              <button 
                className="close-btn" 
                onClick={() => { setShowCreateModal(false); setEditEmployee(null); }}
              >
                ×
              </button>
            </div>
            <form onSubmit={editEmployee ? handleEdit : handleCreate} className="form-grid">
              <div className="form-group">
                <label className="form-label">Employee ID</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.employee_id || ''}
                  onChange={e => setForm(prev => ({ ...prev, employee_id: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.first_name}
                  onChange={e => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.last_name}
                  onChange={e => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={e => setForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.phone || ''}
                  onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <select
                  className="form-select"
                  value={form.department_id}
                  onChange={e => setForm(prev => ({ ...prev, department_id: e.target.value }))}
                  required
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select
                  className="form-select"
                  value={form.role_id}
                  onChange={e => setForm(prev => ({ ...prev, role_id: e.target.value }))}
                  required
                >
                  <option value="">Select Role</option>
                  {roles.map(role => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-select"
                  value={form.status}
                  onChange={e => setForm(prev => ({ ...prev, status: e.target.value as any }))}
                  required
                >
                  {EMPLOYEE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Employment Type *</label>
                <select
                  className="form-select"
                  value={form.employment_type}
                  onChange={e => setForm(prev => ({ ...prev, employment_type: e.target.value as any }))}
                  required
                >
                  {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => { setShowCreateModal(false); setEditEmployee(null); }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editEmployee ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.includes('successfully') || toast.includes('completed') ? 'toast-success' : 'toast-error'}`}>{toast}</div>}
    </div>
  )
}

export default EmployeesPage