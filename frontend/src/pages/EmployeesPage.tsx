import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client'
import DataTable from '../components/DataTable'
import type { EmployeeResponse, EmployeeRequest, EmployeeListParams } from '../types'
import { EMPLOYEE_STATUS_OPTIONS, DATA_ACCESS_LEVEL_OPTIONS } from '../types'

export default function EmployeesPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [filters, setFilters] = useState<EmployeeListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null)
  const [form, setForm] = useState<EmployeeRequest>({
    email: '',
    first_name: '',
    last_name: '',
    department: '',
    role: '',
    data_access_level: 'PUBLIC',
    status: 'ACTIVE'
  })
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null)

  const loadData = async (params: EmployeeListParams) => {
    try {
      setLoading(true)
      setError(null)
      const response = await get_employees(params)
      setEmployees(response.items)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newEmployee = await create_employee(form)
      setEmployees([...employees, newEmployee])
      setShowCreateModal(false)
      setForm({
        email: '',
        first_name: '',
        last_name: '',
        department: '',
        role: '',
        data_access_level: 'PUBLIC',
        status: 'ACTIVE'
      })
      setToast('Employee created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = (employee: EmployeeResponse) => {
    setEditingEmployee(employee)
    setForm({
      email: employee.email,
      first_name: employee.first_name,
      last_name: employee.last_name,
      employee_number: employee.employee_number,
      department: employee.department,
      role: employee.role,
      location: employee.location,
      manager_id: employee.manager_id,
      hire_date: employee.hire_date,
      data_access_level: employee.data_access_level,
      status: employee.status
    })
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingEmployee) return
    try {
      const updatedEmployee = await update_employee(editingEmployee.id, form)
      setEmployees(employees.map(emp => emp.id === editingEmployee.id ? updatedEmployee : emp))
      setEditingEmployee(null)
      setToast('Employee updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return
    try {
      await delete_employee(id)
      setEmployees(employees.filter(emp => emp.id !== id))
      setToast('Employee deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleStatusUpdate = async (employee: EmployeeResponse, newStatus: string) => {
    try {
      const updatedEmployee = await update_employee(employee.id, {
        ...employee,
        status: newStatus as any
      })
      setEmployees(employees.map(emp => emp.id === employee.id ? updatedEmployee : emp))
      setStatusDropdown(null)
      setToast('Status updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleRefresh = () => {
    loadData(filters)
  }

  const columns = [
    {
      key: 'first_name' as keyof EmployeeResponse,
      header: 'First Name'
    },
    {
      key: 'last_name' as keyof EmployeeResponse,
      header: 'Last Name'
    },
    {
      key: 'email' as keyof EmployeeResponse,
      header: 'Email'
    },
    {
      key: 'employee_number' as keyof EmployeeResponse,
      header: 'Employee Number'
    },
    {
      key: 'department' as keyof EmployeeResponse,
      header: 'Department'
    },
    {
      key: 'role' as keyof EmployeeResponse,
      header: 'Role'
    },
    {
      key: 'status' as keyof EmployeeResponse,
      header: 'Status',
      render: (value: EmployeeResponse[keyof EmployeeResponse], row: EmployeeResponse) => (
        <div className="actions-dropdown">
          <span
            className={`pill pill-${String(value).toLowerCase()}`}
            onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}
          >
            {String(value)}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-content">
              {EMPLOYEE_STATUS_OPTIONS.map(status => (
                <button
                  key={status}
                  className="dropdown-item"
                  onClick={() => handleStatusUpdate(row, status)}
                >
                  {status}
                </button>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'hire_date' as keyof EmployeeResponse,
      header: 'Hire Date'
    },
    {
      key: 'id' as keyof EmployeeResponse,
      header: 'Actions',
      render: (value: EmployeeResponse[keyof EmployeeResponse], row: EmployeeResponse) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/employees/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      {toast && <div className="toast">{toast}</div>}
      
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Employee Filters</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary btn-sm" onClick={handleRefresh}>
              Refresh
            </button>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
              + Add Employee
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Department</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by department"
                value={filters.department || ''}
                onChange={e => setFilters({ ...filters, department: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Role</label>
              <input
                type="text"
                className="input"
                placeholder="Filter by role"
                value={filters.role || ''}
                onChange={e => setFilters({ ...filters, role: e.target.value || undefined })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined })}
              >
                <option value="">All Statuses</option>
                {EMPLOYEE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search employees"
                value={filters.search || ''}
                onChange={e => setFilters({ ...filters, search: e.target.value || undefined })}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Employees</h2>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading employees...</div>
          ) : error ? (
            <div className="error">Error: {error}</div>
          ) : (
            <DataTable data={employees} columns={columns} />
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Employee</h3>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="input"
                  required
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.first_name}
                  onChange={e => setForm({ ...form, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.last_name}
                  onChange={e => setForm({ ...form, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employee Number</label>
                <input
                  type="text"
                  className="input"
                  value={form.employee_number || ''}
                  onChange={e => setForm({ ...form, employee_number: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.department}
                  onChange={e => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="input"
                  value={form.location || ''}
                  onChange={e => setForm({ ...form, location: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Hire Date</label>
                <input
                  type="date"
                  className="input"
                  value={form.hire_date || ''}
                  onChange={e => setForm({ ...form, hire_date: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Data Access Level *</label>
                <select
                  className="select"
                  required
                  value={form.data_access_level}
                  onChange={e => setForm({ ...form, data_access_level: e.target.value as any })}
                >
                  {DATA_ACCESS_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="select"
                  required
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {EMPLOYEE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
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

      {editingEmployee && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Employee</h3>
              <button className="close-btn" onClick={() => setEditingEmployee(null)}>×</button>
            </div>
            <form onSubmit={handleUpdate}>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="input"
                  required
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.first_name}
                  onChange={e => setForm({ ...form, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.last_name}
                  onChange={e => setForm({ ...form, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Employee Number</label>
                <input
                  type="text"
                  className="input"
                  value={form.employee_number || ''}
                  onChange={e => setForm({ ...form, employee_number: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.department}
                  onChange={e => setForm({ ...form, department: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <input
                  type="text"
                  className="input"
                  required
                  value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <input
                  type="text"
                  className="input"
                  value={form.location || ''}
                  onChange={e => setForm({ ...form, location: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Hire Date</label>
                <input
                  type="date"
                  className="input"
                  value={form.hire_date || ''}
                  onChange={e => setForm({ ...form, hire_date: e.target.value || undefined })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Data Access Level *</label>
                <select
                  className="select"
                  required
                  value={form.data_access_level}
                  onChange={e => setForm({ ...form, data_access_level: e.target.value as any })}
                >
                  {DATA_ACCESS_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="select"
                  required
                  value={form.status}
                  onChange={e => setForm({ ...form, status: e.target.value as any })}
                >
                  {EMPLOYEE_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingEmployee(null)}>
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
    </div>
  )
}