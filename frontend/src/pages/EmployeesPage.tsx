import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client';
import type { 
  EmployeeResponse, 
  EmployeeListParams, 
  CreateEmployeeInput,
  EmployeeGroup,
  EmployeeStatus 
} from '../types';
import { EMPLOYEE_GROUP_OPTIONS, EMPLOYEE_STATUS_OPTIONS } from '../types';

function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null);
  const [form, setForm] = useState<CreateEmployeeInput>({
    employee_number: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    department: '',
    job_title: '',
    employee_group: 'full_time',
    hourly_rate: 0,
    overtime_eligible: true,
    hire_date: '',
    status: 'active'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadEmployees = async (params: EmployeeListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_employees(params);
      setEmployees(response.employees);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof EmployeeListParams, value: string | string[]) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingEmployee) {
        const updated = await update_employee(editingEmployee.id, form);
        setEmployees(prev => prev.map(emp => emp.id === updated.id ? updated : emp));
        setToast('Employee updated successfully');
      } else {
        const created = await create_employee(form);
        setEmployees(prev => [created, ...prev]);
        setToast('Employee created successfully');
      }
      setShowModal(false);
      setEditingEmployee(null);
      resetForm();
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleEdit = (employee: EmployeeResponse) => {
    setEditingEmployee(employee);
    setForm({
      employee_number: employee.employee_number,
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      phone: employee.phone || '',
      department: employee.department,
      job_title: employee.job_title || '',
      employee_group: employee.employee_group,
      hourly_rate: employee.hourly_rate,
      overtime_eligible: employee.overtime_eligible,
      hire_date: employee.hire_date || '',
      status: employee.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      try {
        await delete_employee(id);
        setEmployees(prev => prev.filter(emp => emp.id !== id));
        setToast('Employee deleted successfully');
      } catch (error) {
        setToast((error as Error).message);
      }
    }
  };

  const resetForm = () => {
    setForm({
      employee_number: '',
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      department: '',
      job_title: '',
      employee_group: 'full_time',
      hourly_rate: 0,
      overtime_eligible: true,
      hire_date: '',
      status: 'active'
    });
  };

  const getEmployeeGroupPill = (group: EmployeeGroup) => {
    const colors: Record<EmployeeGroup, string> = {
      full_time: 'pill-blue',
      part_time: 'pill-purple',
      contractor: 'pill-orange',
      union: 'pill-teal',
      exempt: 'pill-indigo',
      non_exempt: 'pill-pink'
    };
    return <span className={`pill ${colors[group]}`}>{group.replace('_', ' ')}</span>;
  };

  const getStatusPill = (status: EmployeeStatus) => {
    const colors: Record<EmployeeStatus, string> = {
      active: 'pill-green',
      inactive: 'pill-gray'
    };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'full_name', header: 'Name' },
    { key: 'department', header: 'Department' },
    { 
      key: 'employee_group', 
      header: 'Group',
      render: (value) => getEmployeeGroupPill(value as EmployeeGroup)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(value as EmployeeStatus)
    },
    { 
      key: 'hourly_rate', 
      header: 'Hourly Rate',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <p className="page-subtitle">Manage employee records and information</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Employee List</h2>
            <button 
              className="btn btn-primary" 
              onClick={() => { resetForm(); setShowModal(true); }}
            >
              + Add Employee
            </button>
          </div>
        </div>

        <div className="card-content">
          <div className="filters-row">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search employees..."
                value={filters.search || ''}
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Department</label>
              <input
                type="text"
                className="form-input"
                placeholder="Department"
                value={filters.department || ''}
                onChange={(e) => handleFilterChange('department', e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Employee Group</label>
              <select
                className="form-select"
                value={filters.employee_group?.[0] || ''}
                onChange={(e) => handleFilterChange('employee_group', e.target.value ? [e.target.value as EmployeeGroup] : [])}
              >
                <option value="">All Groups</option>
                {EMPLOYEE_GROUP_OPTIONS.map(group => (
                  <option key={group} value={group}>{group.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="form-select"
                value={filters.status || ''}
                onChange={(e) => handleFilterChange('status', e.target.value as EmployeeStatus)}
              >
                <option value="">All Statuses</option>
                {EMPLOYEE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={employees}
            columns={columns}
            loading={loading}
            emptyMessage="No employees found."
          />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingEmployee ? 'Edit Employee' : 'Add Employee'}
              </h3>
              <button 
                className="modal-close" 
                onClick={() => { setShowModal(false); setEditingEmployee(null); }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Employee Number *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.employee_number}
                    onChange={(e) => setForm(prev => ({ ...prev, employee_number: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.first_name}
                    onChange={(e) => setForm(prev => ({ ...prev, first_name: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.last_name}
                    onChange={(e) => setForm(prev => ({ ...prev, last_name: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={form.email}
                    onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.phone || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={form.department}
                    onChange={(e) => setForm(prev => ({ ...prev, department: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Job Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.job_title || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, job_title: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Employee Group *</label>
                  <select
                    className="form-select"
                    required
                    value={form.employee_group}
                    onChange={(e) => setForm(prev => ({ ...prev, employee_group: e.target.value as EmployeeGroup }))}
                  >
                    {EMPLOYEE_GROUP_OPTIONS.map(group => (
                      <option key={group} value={group}>{group.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Hourly Rate *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    className="form-input"
                    required
                    value={form.hourly_rate}
                    onChange={(e) => setForm(prev => ({ ...prev, hourly_rate: Number(e.target.value) }))}
                  />
                </div>

                <div className="form-group">
                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      id="overtime_eligible"
                      checked={form.overtime_eligible}
                      onChange={(e) => setForm(prev => ({ ...prev, overtime_eligible: e.target.checked }))}
                    />
                    <label htmlFor="overtime_eligible">Overtime Eligible</label>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Hire Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.hire_date || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, hire_date: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={form.status}
                    onChange={(e) => setForm(prev => ({ ...prev, status: e.target.value as EmployeeStatus }))}
                  >
                    {EMPLOYEE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setEditingEmployee(null); }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingEmployee ? 'Update' : 'Create'} Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default EmployeesPage;