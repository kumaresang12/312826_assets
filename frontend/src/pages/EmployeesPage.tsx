import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_employees, get_employee } from '../api-client'
import DataTable from '../components/DataTable'
import type { EmployeeResponse, EmployeeListParams } from '../types'

export default function EmployeesPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [employees, setEmployees] = useState<EmployeeResponse[]>([])
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filters, setFilters] = useState<EmployeeListParams>({})
  const [total, setTotal] = useState(0)

  useEffect(() => {
    if (id) {
      loadEmployee(id)
    } else {
      loadEmployees()
    }
  }, [id, filters])

  const loadEmployees = async () => {
    try {
      setLoading(true)
      const data = await get_employees(filters)
      setEmployees(data.employees)
      setTotal(data.total)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadEmployee = async (employeeId: string) => {
    try {
      setLoading(true)
      const employee = await get_employee(employeeId)
      setSelectedEmployee(employee)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterChange = (key: keyof EmployeeListParams, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  if (id && selectedEmployee) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Employee Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            ← Back
          </button>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{selectedEmployee.first_name} {selectedEmployee.last_name}</h2>
          </div>
          <div className="card-content">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
              <div>
                <strong>Employee ID:</strong> {selectedEmployee.employee_id}
              </div>
              <div>
                <strong>Email:</strong> {selectedEmployee.email}
              </div>
              <div>
                <strong>Department:</strong> {selectedEmployee.department}
              </div>
              <div>
                <strong>Position:</strong> {selectedEmployee.position}
              </div>
              <div>
                <strong>Manager:</strong> {selectedEmployee.manager_name || 'N/A'}
              </div>
              <div>
                <strong>Hire Date:</strong> {selectedEmployee.hire_date}
              </div>
              <div>
                <strong>Status:</strong>
                <span className={`status-badge status-${selectedEmployee.status}`} style={{ marginLeft: '0.5rem' }}>
                  {selectedEmployee.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const columns = [
    {
      key: 'employee_id' as keyof EmployeeResponse,
      header: 'Employee ID'
    },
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
      key: 'department' as keyof EmployeeResponse,
      header: 'Department'
    },
    {
      key: 'position' as keyof EmployeeResponse,
      header: 'Position'
    },
    {
      key: 'status' as keyof EmployeeResponse,
      header: 'Status',
      render: (value: EmployeeResponse[keyof EmployeeResponse]) => (
        <span className={`status-badge status-${String(value)}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'id' as keyof EmployeeResponse,
      header: 'Actions',
      render: (_: EmployeeResponse[keyof EmployeeResponse], row: EmployeeResponse) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/employees/${row.id}`)}
        >
          View Details
        </button>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <p className="page-subtitle">Manage employee information</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search employees..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Department</label>
          <input
            type="text"
            className="input"
            placeholder="Department..."
            value={filters.department || ''}
            onChange={(e) => handleFilterChange('department', e.target.value)}
          />
        </div>
        <button className="btn btn-secondary" onClick={() => setFilters({})}>
          Clear Filters
        </button>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <p style={{ color: 'var(--error)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={employees}
        columns={columns}
        loading={loading}
        emptyMessage="No employees found"
      />

      {total > 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <div className="card-content">
            <p>Showing {employees.length} of {total} employees</p>
          </div>
        </div>
      )}
    </div>
  )
}