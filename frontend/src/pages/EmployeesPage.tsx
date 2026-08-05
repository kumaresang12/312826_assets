import { useState, useEffect } from 'react';
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client';
import { DataTable, type Column } from '../components/DataTable';
import type { EmployeeResponse, EmployeeRequest, EmployeeListParams, EmploymentStatus } from '../types';
import { EMPLOYMENT_STATUS_OPTIONS } from '../types';

export function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null);
  const [formData, setFormData] = useState<EmployeeRequest>({
    employee_id: '',
    email: '',
    first_name: '',
    last_name: '',
    manager_email: null,
    department: '',
    job_role: '',
    employment_status: 'active',
    start_date: '',
    end_date: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadEmployees = async () => {
    setLoading(true);
    try {
      const data = await get_employees(filters);
      setEmployees(data.employees);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof EmployeeListParams, value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(prev => ({
        ...prev,
        [key]: value || undefined,
      }));
    }, key === 'search' ? 300 : 0);
    setDebounce(timer);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await create_employee(formData);
      setEmployees(prev => [created, ...prev]);
      setShowCreateModal(false);
      setFormData({
        employee_id: '',
        email: '',
        first_name: '',
        last_name: '',
        manager_email: null,
        department: '',
        job_role: '',
        employment_status: 'active',
        start_date: '',
        end_date: null,
      });
      setToast('Employee created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    try {
      const updated = await update_employee(editingEmployee.id, formData);
      setEmployees(prev => prev.map(emp => emp.id === updated.id ? updated : emp));
      setShowEditModal(false);
      setEditingEmployee(null);
      setToast('Employee updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (employee: EmployeeResponse) => {
    if (!window.confirm(`Delete employee ${employee.first_name} ${employee.last_name}?`)) return;
    try {
      await delete_employee(employee.id);
      setEmployees(prev => prev.filter(emp => emp.id !== employee.id));
      setToast('Employee deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEditModal = (employee: EmployeeResponse) => {
    setEditingEmployee(employee);
    setFormData({
      employee_id: employee.employee_id,
      email: employee.email,
      first_name: employee.first_name,
      last_name: employee.last_name,
      manager_email: employee.manager_email,
      department: employee.department,
      job_role: employee.job_role,
      employment_status: employee.employment_status,
      start_date: employee.start_date,
      end_date: employee.end_date,
    });
    setShowEditModal(true);
  };

  const getStatusBadge = (status: EmploymentStatus) => {
    const classes = {
      active: 'badge-success',
      inactive: 'badge-warning',
      terminated: 'badge-danger',
    };
    return <span className={`badge ${classes[status]}`}>{status}</span>;
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'job_role', header: 'Job Role' },
    { key: 'employment_status', header: 'Status', render: (value) => getStatusBadge(value as EmploymentStatus) },
    { key: 'start_date', header: 'Start Date' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button onClick={() => openEditModal(row)} className="btn btn-sm btn-secondary">
            Edit
          </button>
          <button onClick={() => handleDelete(row)} className="btn btn-sm btn-danger">
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add Employee
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-control"
            placeholder="Search by name or email"
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Department</label>
          <input
            type="text"
            className="form-control"
            placeholder="Filter by department"
            onChange={(e) => handleFilterChange('department', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Employment Status</label>
          <select
            className="form-control"
            onChange={(e) => handleFilterChange('employment_status', e.target.value)}
          >
            <option value="">All statuses</option>
            {EMPLOYMENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="error-message">Error: {error}</div>
      ) : (
        <DataTable data={employees} columns={columns} />
      )}

      {(showCreateModal || showEditModal) && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{showCreateModal ? 'Create Employee' : 'Edit Employee'}</h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setEditingEmployee(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={showCreateModal ? handleCreate : handleEdit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Employee ID *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={formData.employee_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, employee_id: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manager Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={formData.manager_email || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, manager_email: e.target.value || null }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Department *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={formData.department}
                      onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Job Role *</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={formData.job_role}
                      onChange={(e) => setFormData(prev => ({ ...prev, job_role: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Status *</label>
                    <select
                      className="form-control"
                      required
                      value={formData.employment_status}
                      onChange={(e) => setFormData(prev => ({ ...prev, employment_status: e.target.value as EmploymentStatus }))}
                    >
                      {EMPLOYMENT_STATUS_OPTIONS.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <input
                      type="date"
                      className="form-control"
                      required
                      value={formData.start_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formData.end_date || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  setEditingEmployee(null);
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {showCreateModal ? 'Create' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}