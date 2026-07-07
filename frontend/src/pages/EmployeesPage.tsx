import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_employees } from '../api-client';
import type { Employee, EmployeeListParams, EmployeeStatus } from '../types';
import { EMPLOYEE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [departments, setDepartments] = useState<string[]>([]);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadEmployees();
  }, [filters]);

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadEmployees = async () => {
    try {
      setLoading(true);
      const response = await get_employees(filters);
      setEmployees(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const response = await get_employees({ page_size: 100 });
      const uniqueDepts = [...new Set(response.items.map(emp => emp.department))].sort();
      setDepartments(uniqueDepts);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce);
    }
    const timer = setTimeout(() => {
      setFilters({ ...filters, search: value || undefined });
    }, 300);
    setSearchDebounce(timer);
  };

  const handleEmployeeClick = (employee: Employee) => {
    navigate(`/employees/${employee.id}`);
  };

  const columns: Column<Employee>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'manager_name', header: 'Manager' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill employee-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      ),
    },
    { key: 'fte', header: 'FTE' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <p className="page-subtitle">Manage employee information</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Department</label>
          <select
            className="form-select"
            value={filters.department || ''}
            onChange={(e) => setFilters({ ...filters, department: e.target.value || undefined })}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as EmployeeStatus || undefined })}
          >
            <option value="">All</option>
            {EMPLOYEE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search employees..."
            onChange={(e) => handleSearchChange(e.target.value)}
          />
        </div>
      </div>

      <DataTable
        data={employees.map(emp => ({ ...emp, onClick: () => handleEmployeeClick(emp) }))}
        columns={columns}
        loading={loading}
        emptyMessage="No employees match your search"
      />

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}