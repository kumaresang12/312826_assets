import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client'
import type { 
  EmployeeResponse, 
  EmployeeCreate, 
  EmployeeUpdate, 
  EmployeeListParams,
  EmployeeRole
} from '../types'
import { EMPLOYEE_ROLE_OPTIONS } from '../types'

export default function EmployeesPage() {
  const navigate = useNavigate()
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeResponse | null>(null)
  
  const [filters, setFilters] = useState<EmployeeListParams>({})
  
  const [createForm, setCreateForm] = useState<EmployeeCreate>({
    first_name: '',
    last_name: '',
    email: '',
    employee_number: '',
    department: '',
    job_title: '',
    manager_id: undefined,
    start_date: '',
    phone: '',
    role: 'employee'
  })
  
  const [editForm, setEditForm] = useState<EmployeeUpdate | null>(null)

  useEffect(() => {
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const loadData = async () => {
    try {
      setLoading(true)
      const response = await get_employees(filters)
      setEmployees(response.items)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await create_employee(createForm)
      setShowCreateModal(false)
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        employee_number: '',
        department: '',
        job_title: '',
        manager_id: undefined,
        start_date: '',
        phone: '',
        role: 'employee'
      })
      setToast('Employee created successfully')
      loadData()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmployee || !editForm) return
    
    try {
      await update_employee(selectedEmployee.id, editForm)
      setShowEditModal(false)
      setEditForm(null)
      setSelectedEmployee(null)
      setToast('Employee updated successfully')
      loadData()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to deactivate this employee?')) return
    
    try {
      await delete_employee(id)
      setToast('Employee deactivated successfully')
      loadData()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const openEditModal = (employee: EmployeeResponse) => {
    setSelectedEmployee(employee)
    setEditForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      department: employee.department,
      job_title: employee.job_title,
      manager_id: employee.manager_id,
      phone: employee.phone,
      role: employee.role,
      is_active: employee.is_active
    })
    setShowEditModal(true)
  }

  const getRoleBadgeClass = (role: EmployeeRole) => {
    switch (role) {
      case 'employee': return 'badge badge-employee'
      case 'manager': return 'badge badge-manager'
      case 'hr_admin': return 'badge badge-hr-admin'
      case 'system_admin': return 'badge badge-system-admin'
      default: return 'badge badge-employee'
    }
  }

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'full_name', header: 'Full Name' },
    { key: 'department', header: 'Department' },
    { key: 'job_title', header: 'Job Title' },
    { key: 'manager_name', header: 'Manager', render: (value) => value || 'N/A' },
    { 
      key: 'role', 
      header: 'Role',
      render: (value) => <span className={getRoleBadgeClass(value as EmployeeRole)}>{value}</span>
    },
    { 
      key: 'is_active', 
      header: 'Status',
      render: (value) => (
        <span style={{ display: 'flex', alignItems: 'center' }}>
          <span className={`status-dot ${value ? 'status-dot-active' : 'status-dot-inactive'}`}></span>
          {value ? 'Active' : 'Inactive'}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          <button className="btn btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-error" onClick={() => handleDelete(row.id)}>
            Deactivate
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading employees...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Employees</h2>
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
            placeholder="Search by name or email"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-input"
            placeholder="Filter by department"
            value={filters.department || ''}
            onChange={(e) => setFilters({ ...filters, department: e.target.value || undefined })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Role</label>
          <select
            className="form-select"
            value={filters.role || ''}
            onChange={(e) => setFilters({ ...filters, role: e.target.value as EmployeeRole || undefined })}
          >
            <option value="">All Roles</option>
            {EMPLOYEE_ROLE_OPTIONS.map(role => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      {error && <div className="toast">{error}</div>}

      <DataTable data={employees} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Employee</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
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
                        onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.last_name}
                        onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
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
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Employee Number *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.employee_number}
                        onChange={(e) => setCreateForm({ ...createForm, employee_number: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input
                        type="text"
                        className="form-input"
                        value={createForm.phone}
                        onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.department}
                        onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Job Title *</label>
                      <input
                        type="text"
                        className="form-input"
                        required
                        value={createForm.job_title}
                        onChange={(e) => setCreateForm({ ...createForm, job_title: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Manager</label>
                      <select
                        className="form-select"
                        value={createForm.manager_id || ''}
                        onChange={(e) => setCreateForm({ 
                          ...createForm, 
                          manager_id: e.target.value || undefined 
                        })}
                      >
                        <option value="">No Manager</option>
                        {employees.filter(emp => emp.role === 'manager').map(emp => (
                          <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role *</label>
                      <select
                        className="form-select"
                        required
                        value={createForm.role}
                        onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as EmployeeRole })}
                      >
                        {EMPLOYEE_ROLE_OPTIONS.map(role => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      required
                      value={createForm.start_date}
                      onChange={(e) => setCreateForm({ ...createForm, start_date: e.target.value })}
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

      {showEditModal && editForm && selectedEmployee && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Employee</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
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
                        onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.last_name || ''}
                        onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.department || ''}
                        onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Job Title</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.job_title || ''}
                        onChange={(e) => setEditForm({ ...editForm, job_title: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Phone</label>
                      <input
                        type="text"
                        className="form-input"
                        value={editForm.phone || ''}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role</label>
                      <select
                        className="form-select"
                        value={editForm.role || ''}
                        onChange={(e) => setEditForm({ ...editForm, role: e.target.value as EmployeeRole })}
                      >
                        {EMPLOYEE_ROLE_OPTIONS.map(role => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Manager</label>
                    <select
                      className="form-select"
                      value={editForm.manager_id || ''}
                      onChange={(e) => setEditForm({ 
                        ...editForm, 
                        manager_id: e.target.value || undefined 
                      })}
                    >
                      <option value="">No Manager</option>
                      {employees.filter(emp => emp.role === 'manager' && emp.id !== selectedEmployee.id).map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <input
                        type="checkbox"
                        checked={editForm.is_active !== undefined ? editForm.is_active : false}
                        onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                        style={{ marginRight: '0.5rem' }}
                      />
                      Active
                    </label>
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
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  )
}