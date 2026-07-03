import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_employees, create_employee, update_employee, delete_employee } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { EmployeeResponse, EmployeeRequest, EmployeeListParams } from '../types';
import { EMPLOYEE_STATUS_OPTIONS, EMPLOYEE_TYPE_OPTIONS } from '../types';

export default function EmployeesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<EmployeeListParams>({
    search: searchParams.get('search') || '',
    department: searchParams.get('department') || '',
    status: (searchParams.get('status') as any) || '',
  });

  const [form, setForm] = useState<EmployeeRequest>({
    first_name: '',
    last_name: '',
    email: '',
    department: '',
    role: '',
    manager_id: '',
    hire_date: '',
    phone: '',
    office_location: '',
    employee_type: 'full_time',
    status: 'pending',
  });

  const loadEmployees = async () => {
    setLoading(true);
    try {
      const params: EmployeeListParams = {};
      if (filters.search) params.search = filters.search;
      if (filters.department) params.department = filters.department;
      if (filters.status) params.status = filters.status;
      
      const data = await get_employees(params);
      setEmployees(data.employees);
      setTotal(data.total);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, [filters]);

  const handleFilterChange = (field: keyof EmployeeListParams, value: string) => {
    const newFilters = { ...filters, [field]: value || undefined };
    setFilters(newFilters);
    
    const newParams = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) newParams.set(k, String(v));
    });
    setSearchParams(newParams);
  };

  const handleCreate = async () => {
    try {
      const newEmployee = await create_employee(form);
      setEmployees([...employees, newEmployee]);
      setShowModal(false);
      resetForm();
      setToast('Employee created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (employee: EmployeeResponse) => {
    setEditingEmployee(employee);
    setForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      department: employee.department,
      role: employee.role,
      manager_id: employee.manager_id,
      hire_date: employee.hire_date,
      phone: employee.phone,
      office_location: employee.office_location,
      employee_type: employee.employee_type,
      status: employee.status,
    });
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingEmployee) return;
    try {
      const updatedEmployee = await update_employee(editingEmployee.id, form);
      setEmployees(employees.map(e => e.id === editingEmployee.id ? updatedEmployee : e));
      setShowModal(false);
      setEditingEmployee(null);
      resetForm();
      setToast('Employee updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;
    try {
      await delete_employee(id);
      setEmployees(employees.filter(e => e.id !== id));
      setToast('Employee deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      first_name: '',
      last_name: '',
      email: '',
      department: '',
      role: '',
      manager_id: '',
      hire_date: '',
      phone: '',
      office_location: '',
      employee_type: 'full_time',
      status: 'pending',
    });
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingEmployee(null);
    resetForm();
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_number', header: 'Employee #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'department', header: 'Department' },
    { key: 'role', header: 'Role' },
    { key: 'manager_name', header: 'Manager' },
    { 
      key: 'hire_date', 
      header: 'Hire Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'onboarding_progress',
      header: 'Progress',
      render: (value) => (
        <div>
          <div className="progress-bar">
            <div 
              className="progress-fill"
              style={{ width: `${value}%` }}
            />
          </div>
          <span className="text-xs">{value}%</span>
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            onClick={() => navigate(`/employees/${row.id}`)}
            className="btn btn-sm btn-secondary"
          >
            Details
          </button>
          <button
            onClick={() => handleEdit(row)}
            className="icon-btn"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="icon-btn"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={loadEmployees} className="btn btn-secondary">
            Refresh
          </button>
          <button 
            onClick={() => setShowModal(true)} 
            className="btn btn-primary"
          >
            + Add Employee
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search employees..."
              value={filters.search || ''}
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Department</label>
            <select
              className="form-select"
              value={filters.department || ''}
              onChange={(e) => handleFilterChange('department', e.target.value)}
            >
              <option value="">All Departments</option>
              <option value="Engineering">Engineering</option>
              <option value="Marketing">Marketing</option>
              <option value="Sales">Sales</option>
              <option value="HR">HR</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="">All Statuses</option>
              {EMPLOYEE_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={employees}
        columns={columns}
        loading={loading}
        emptyMessage="No employees found."
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingEmployee ? 'Edit Employee' : 'Add Employee'}
              </h3>
              <button onClick={closeModal} className="btn btn-secondary btn-sm">×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label className="form-label">First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.first_name}
                    onChange={(e) => setForm({...form, first_name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.last_name}
                    onChange={(e) => setForm({...form, last_name: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={form.email}
                    onChange={(e) => setForm({...form, email: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.department}
                    onChange={(e) => setForm({...form, department: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.role}
                    onChange={(e) => setForm({...form, role: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Manager ID *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.manager_id}
                    onChange={(e) => setForm({...form, manager_id: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hire Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.hire_date}
                    onChange={(e) => setForm({...form, hire_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.phone}
                    onChange={(e) => setForm({...form, phone: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Office Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.office_location}
                    onChange={(e) => setForm({...form, office_location: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employee Type *</label>
                  <select
                    className="form-select"
                    value={form.employee_type}
                    onChange={(e) => setForm({...form, employee_type: e.target.value as any})}
                  >
                    {EMPLOYEE_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({...form, status: e.target.value as any})}
                  >
                    {EMPLOYEE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={closeModal} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={editingEmployee ? handleUpdate : handleCreate}
                className="btn btn-primary"
              >
                {editingEmployee ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}