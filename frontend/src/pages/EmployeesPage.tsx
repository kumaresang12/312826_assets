import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client'
import type { EmployeeResponse, EmployeeListParams, CreateEmployeeRequest, UpdateEmployeeRequest, EmployeeRole, EmployeeStatus } from '../types'
import { EMPLOYEE_ROLE_OPTIONS, EMPLOYEE_STATUS_OPTIONS } from '../types'

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<EmployeeListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null)
  const [createForm, setCreateForm] = useState<CreateEmployeeRequest>({
    first_name: '',
    last_name: '',
    email: '',
    role: 'technical',
    manager_id: '',
    buddy_id: null,
    start_date: ''
  })
  const [editForm, setEditForm] = useState<UpdateEmployeeRequest | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadEmployees()
  }, [filters])

  const loadEmployees = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await get_employees(filters)
      setEmployees(response.employees)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newEmployee = await create_employee(createForm)
      setEmployees([...employees, newEmployee])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        role: 'technical',
        manager_id: '',
        buddy_id: null,
        start_date: ''
      })
      setToast('Employee created successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingEmployee || !editForm) return
    try {
      const updatedEmployee = await update_employee(editingEmployee.id, editForm)
      setEmployees(employees.map(emp => 
        emp.id === editingEmployee.id ? updatedEmployee : emp
      ))
      setShowEditModal(false)
      setEditingEmployee(null)
      setEditForm(null)
      setToast('Employee updated successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const handleDelete = async (employee: EmployeeResponse) => {
    if (!window.confirm(`Delete employee ${employee.first_name} ${employee.last_name}?`)) return
    try {
      await delete_employee(employee.id)
      setEmployees(employees.filter(emp => emp.id !== employee.id))
      setToast('Employee deleted successfully')
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      setToast((e as Error).message)
      setTimeout(() => setToast(null), 3000)
    }
  }

  const openEditModal = (employee: EmployeeResponse) => {
    setEditingEmployee(employee)
    setEditForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      role: employee.role,
      manager_id: employee.manager_id,
      buddy_id: employee.buddy_id,
      start_date: employee.start_date,
      status: employee.status
    })
    setShowEditModal(true)
  }

  const getStatusBadge = (status: string) => (
    <span className={`badge badge-${status}`}>{status}</span>
  )

  const getRoleBadge = (role: string) => (
    <span className={`badge badge-${role}`}>{role}</span>
  )

  const getDaysWarning = (days: number) => (
    <span className={days > 60 ? 'warning-text' : ''}>{days}</span>
  )

  const columns: Column<EmployeeResponse>[] = [
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (value) => getRoleBadge(String(value)) },
    { key: 'start_date', header: 'Start Date' },
    { key: 'days_since_start', header: 'Days Since Start', render: (value) => getDaysWarning(Number(value)) },
    { key: 'status', header: 'Status', render: (value) => getStatusBadge(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/employees/${row.id}`)}
          >
            View Details
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-danger btn-sm"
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
        <h1 className="page-title">Employees</h1>
        <p className="page-subtitle">Manage employee records and onboarding status</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select 
            className="filter-input"
            value={filters.role || ''}
            onChange={(e) => setFilters({ ...filters, role: (e.target.value || undefined) as EmployeeRole | undefined })}
          >
            <option value="">All Roles</option>
            {EMPLOYEE_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="filter-input"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value || undefined) as EmployeeStatus | undefined })}
          >
            <option value="">All Statuses</option>
            {EMPLOYEE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Employee
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-spinner"></div>
        ) : error ? (
          <div className="toast toast-error">Error: {error}</div>
        ) : (
          <DataTable 
            data={employees}
            columns={columns}
            emptyMessage="No employees found"
          />
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Employee</h2>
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
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.first_name}
                    onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.last_name}
                    onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select
                    className="form-input"
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as EmployeeRole })}
                    required
                  >
                    {EMPLOYEE_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Manager ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.manager_id}
                    onChange={(e) => setCreateForm({ ...createForm, manager_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Buddy ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.buddy_id || ''}
                    onChange={(e) => setCreateForm({ ...createForm, buddy_id: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={createForm.start_date}
                    onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Employee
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
              <h2 className="modal-title">Edit Employee</h2>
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
                  <label className="form-label required">First Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.first_name}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Last Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Role</label>
                  <select
                    className="form-input"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as EmployeeRole })}
                    required
                  >
                    {EMPLOYEE_ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="form-input"
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as EmployeeStatus })}
                    required
                  >
                    {EMPLOYEE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Manager ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.manager_id}
                    onChange={(e) => setEditForm({ ...editForm, manager_id: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Buddy ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.buddy_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, buddy_id: e.target.value || null })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editForm.start_date}
                    onChange={(e) => setEditForm({ ...editForm, start_date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}