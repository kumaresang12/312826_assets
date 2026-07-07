import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataTable, type Column } from '../components/DataTable'
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client'
import { EMPLOYEE_STATUS_OPTIONS } from '../types'
import type { Employee, EmployeeListParams, CreateEmployeeRequest, UpdateEmployeeRequest } from '../types'

export function EmployeesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null)
  const [createForm, setCreateForm] = useState<CreateEmployeeRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    department: '',
    position: '',
    start_date: '',
    manager_email: ''
  })
  const [editForm, setEditForm] = useState<UpdateEmployeeRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [filters, setFilters] = useState<EmployeeListParams>({
    search: searchParams.get('search') || '',
    department: searchParams.get('department') || '',
    status: searchParams.get('status') || '',
  })

  const loadEmployees = async (params: EmployeeListParams = filters) => {
    try {
      setLoading(true)
      const response = await get_employees(params)
      setEmployees(response.data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEmployees()
  }, [])

  useEffect(() => {
    const newParams = new URLSearchParams()
    if (filters.search) newParams.set('search', filters.search)
    if (filters.department) newParams.set('department', filters.department)
    if (filters.status) newParams.set('status', filters.status)
    setSearchParams(newParams)
    
    const timer = setTimeout(() => {
      loadEmployees(filters)
    }, 300)
    
    return () => clearTimeout(timer)
  }, [filters, setSearchParams])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newEmployee = await create_employee(createForm)
      setEmployees(prev => [newEmployee, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        department: '',
        position: '',
        start_date: '',
        manager_email: ''
      })
      setToast('Employee created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmployee || !editForm) return
    
    try {
      const updatedEmployee = await update_employee(selectedEmployee.id, editForm)
      setEmployees(prev => prev.map(emp => emp.id === updatedEmployee.id ? updatedEmployee : emp))
      setShowEditModal(false)
      setSelectedEmployee(null)
      setEditForm(null)
      setToast('Employee updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (employee: Employee) => {
    if (!window.confirm(`Delete employee ${employee.first_name} ${employee.last_name}?`)) return
    
    try {
      await delete_employee(employee.id)
      setEmployees(prev => prev.filter(emp => emp.id !== employee.id))
      setToast('Employee deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusChange = async (employee: Employee, newStatus: string) => {
    try {
      const updated = await update_employee(employee.id, { status: newStatus as Employee['status'] })
      setEmployees(prev => prev.map(emp => emp.id === updated.id ? updated : emp))
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (employee: Employee) => {
    setSelectedEmployee(employee)
    setEditForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      phone: employee.phone,
      department: employee.department,
      position: employee.position,
      start_date: employee.start_date,
      manager_email: employee.manager_email,
      status: employee.status
    })
    setShowEditModal(true)
  }

  const columns: Column<Employee>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'position', header: 'Position' },
    { key: 'start_date', header: 'Start Date' },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`status-pill status-${row.status}`}
        >
          {EMPLOYEE_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'progress_percentage',
      header: 'Progress',
      render: (value) => (
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${value}%` }} />
          <div className="progress-text">{value}%</div>
        </div>
      )
    },
    { key: 'created_at', header: 'Created' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)}>
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row)}>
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
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Employee
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            placeholder="Search by name or email"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-input"
            value={filters.department || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, department: e.target.value }))}
            placeholder="Filter by department"
          />
        </div>
        
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
          >
            <option value="">All</option>
            {EMPLOYEE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        
        <button className="refresh-btn" onClick={() => loadEmployees(filters)}>
          🔄 Refresh
        </button>
      </div>

      {error && (
        <div className="card">
          <p>Error: {error}</p>
        </div>
      )}

      <DataTable
        data={employees}
        columns={columns}
        loading={loading}
        emptyMessage="No employees found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Employee</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.first_name}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.last_name}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                      />
                    </div>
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
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.phone}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.department}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Position *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.position}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, position: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={createForm.start_date}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manager Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.manager_email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, manager_email: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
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

      {showEditModal && selectedEmployee && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Employee</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">First Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.first_name || ''}
                        onChange={(e) => setEditForm(prev => prev ? { ...prev, first_name: e.target.value } : null)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.last_name || ''}
                        onChange={(e) => setEditForm(prev => prev ? { ...prev, last_name: e.target.value } : null)}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, email: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, phone: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.department || ''}
                        onChange={(e) => setEditForm(prev => prev ? { ...prev, department: e.target.value } : null)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Position</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.position || ''}
                        onChange={(e) => setEditForm(prev => prev ? { ...prev, position: e.target.value } : null)}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={editForm.start_date || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, start_date: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manager Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.manager_email || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, manager_email: e.target.value } : null)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-select"
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => prev ? { ...prev, status: e.target.value as Employee['status'] } : null)}
                    >
                      {EMPLOYEE_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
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
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  )
}