import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_employees, create_employee } from '../api-client';
import type { EmployeeResponse, EmployeeRequest, EmployeeListParams, OnboardingStatus } from '../types';
import { ONBOARDING_STATUS_OPTIONS } from '../types';

export default function EmployeesPage() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EmployeeListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<EmployeeRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    hire_date: '',
    department: '',
    job_title: '',
    manager_id: null,
    employee_id: '',
    address: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    bank_account_number: '',
    bank_routing_number: ''
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadEmployees = async (params: EmployeeListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_employees(params);
      setEmployees(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof EmployeeListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_employee(createForm);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        hire_date: '',
        department: '',
        job_title: '',
        manager_id: null,
        employee_id: '',
        address: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        bank_account_number: '',
        bank_routing_number: ''
      });
      setToast('Employee created successfully');
      loadEmployees(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getStatusClass = (status: OnboardingStatus) => {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'IN_PROGRESS': return 'status-in-progress';
      case 'COMPLETED': return 'status-completed';
      default: return 'status-pending';
    }
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { 
      key: 'first_name', 
      header: 'Name',
      render: (_, row) => `${row.first_name} ${row.last_name}`
    },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'job_title', header: 'Job Title' },
    { 
      key: 'hire_date', 
      header: 'Hire Date',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    { 
      key: 'onboarding_status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(value as OnboardingStatus)}`}>
          {value as string}
        </span>
      )
    },
    { 
      key: 'profile_completion_percentage', 
      header: 'Completion',
      render: (value) => (
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${value}%` }}></div>
        </div>
      )
    },
    { 
      key: 'id', 
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/employees/${row.id}`)}
        >
          Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Employees</h1>
        <p>Manage employee profiles and onboarding status</p>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3>Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label>Search</label>
            <input
              type="text"
              className="form-control"
              placeholder="Search by name or email"
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Department</label>
            <input
              type="text"
              className="form-control"
              placeholder="Department"
              value={filters.department || ''}
              onChange={(e) => handleFilterChange('department', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Status</label>
            <select
              className="form-control"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {ONBOARDING_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label></label>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Add Employee
            </button>
          </div>
        </div>
      </div>

      <DataTable
        data={employees}
        columns={columns}
        loading={loading}
        emptyMessage="No employees found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Employee</h2>
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid form-grid-2">
                  <div className="form-group">
                    <label>First Name*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.first_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Last Name*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.last_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email*</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={createForm.email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Hire Date*</label>
                    <input
                      type="date"
                      className="form-control"
                      required
                      value={createForm.hire_date}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, hire_date: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Department*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.department}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Job Title*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.job_title}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, job_title: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Employee ID</label>
                    <input
                      type="text"
                      className="form-control"
                      value={createForm.employee_id || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, employee_id: e.target.value }))}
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

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}