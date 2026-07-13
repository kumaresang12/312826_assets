import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_employees, create_employee, update_employee, delete_employee, get_departments, get_roles, export_employees } from '../api-client';
import type { EmployeeResponse, EmployeeListParams, CreateEmployeeRequest, UpdateEmployeeRequest, DepartmentResponse, RoleResponse } from '../types';
import { STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS, SORT_BY_EMPLOYEE_OPTIONS, ORDER_OPTIONS } from '../types';

export default function EmployeesPage() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total_count: 0, total_pages: 0 });
  const [filters, setFilters] = useState<EmployeeListParams>({ page: 1, page_size: 20, status: [], employment_type: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateEmployeeRequest>({
    first_name: '',
    last_name: '',
    email: '',
    department_id: '',
    role_id: '',
    employment_type: 'FULL_TIME',
    status: 'ACTIVE'
  });
  const [updateForm, setUpdateForm] = useState<UpdateEmployeeRequest>({});
  const [openSections, setOpenSections] = useState({ filters: true, advanced: false });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadDepartments();
    loadRoles();
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [filters]);

  const loadEmployees = async () => {
    setLoading(true);
    try {
      const response = await get_employees(filters);
      setEmployees(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const data = await get_departments();
      setDepartments(data);
    } catch (err) {
      console.error('Failed to load departments:', err);
    }
  };

  const loadRoles = async () => {
    try {
      const data = await get_roles();
      setRoles(data);
    } catch (err) {
      console.error('Failed to load roles:', err);
    }
  };

  const handleFilterChange = (key: keyof EmployeeListParams, value: any) => {
    if (debounce) clearTimeout(debounce);
    
    const newDebounce = setTimeout(() => {
      setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    }, key === 'search' ? 300 : 0);
    
    setDebounce(newDebounce);
  };

  const handleStatusChange = (status: string, checked: boolean) => {
    const currentStatus = filters.status || [];
    const newStatus = checked 
      ? [...currentStatus, status]
      : currentStatus.filter(s => s !== status);
    handleFilterChange('status', newStatus);
  };

  const handleEmploymentTypeChange = (type: string, checked: boolean) => {
    const currentTypes = filters.employment_type || [];
    const newTypes = checked 
      ? [...currentTypes, type]
      : currentTypes.filter(t => t !== type);
    handleFilterChange('employment_type', newTypes);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newEmployee = await create_employee(createForm);
      setEmployees(prev => [newEmployee, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        first_name: '',
        last_name: '',
        email: '',
        department_id: '',
        role_id: '',
        employment_type: 'FULL_TIME',
        status: 'ACTIVE'
      });
      setToast('Employee created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    
    try {
      const updatedEmployee = await update_employee(editingEmployee.id, updateForm);
      setEmployees(prev => prev.map(emp => emp.id === updatedEmployee.id ? updatedEmployee : emp));
      setShowEditModal(false);
      setEditingEmployee(null);
      setUpdateForm({});
      setToast('Employee updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (employee: EmployeeResponse) => {
    setEditingEmployee(employee);
    setUpdateForm({
      first_name: employee.first_name,
      last_name: employee.last_name,
      email: employee.email,
      phone: employee.phone,
      department_id: employee.department_id,
      role_id: employee.role_id,
      status: employee.status,
      employment_type: employee.employment_type
    });
    setShowEditModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this employee?')) return;
    
    try {
      await delete_employee(id);
      setEmployees(prev => prev.filter(emp => emp.id !== id));
      setToast('Employee deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleExport = async () => {
    try {
      const csv = await export_employees({ department_id: filters.department_id });
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'employees.csv';
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export completed successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<EmployeeResponse>[] = [
    { key: 'employee_id', header: 'Employee ID' },
    { 
      key: 'first_name', 
      header: 'First Name',
      render: (value, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="avatar">
            {row.first_name.charAt(0)}{row.last_name.charAt(0)}
          </div>
          {value}
        </div>
      )
    },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { 
      key: 'department', 
      header: 'Department',
      render: (value) => {
        const dept = value as DepartmentResponse;
        return dept?.name || 'N/A';
      }
    },
    { 
      key: 'role', 
      header: 'Role',
      render: (value) => {
        const role = value as RoleResponse;
        return role?.name || 'N/A';
      }
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-badge status-${String(value).toLowerCase().replace('_', '-')}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'employment_type', 
      header: 'Employment Type',
      render: (value) => (
        <span className={`employment-badge employment-${String(value).toLowerCase().replace('_', '-')}`}>
          {String(value)}
        </span>
      )
    },
    { 
      key: 'created_at', 
      header: 'Created At',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => navigate(`/employees/${value}`)}
            className="btn btn-secondary btn-sm"
          >
            Details
          </button>
          <button
            onClick={() => handleEdit(row)}
            className="btn btn-secondary btn-sm"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(String(value))}
            className="btn btn-danger btn-sm"
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Employees</h1>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={handleExport} className="btn btn-secondary">
            Export CSV
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + Add Employee
          </button>
        </div>
      </div>

      <div className="filters">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <span>Filters</span>
          <span>{openSections.filters ? '−' : '+'}</span>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search employees..."
                onChange={(e) => handleFilterChange('search', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Department</label>
              <select
                className="form-select"
                value={filters.department_id || ''}
                onChange={(e) => handleFilterChange('department_id', e.target.value || undefined)}
              >
                <option value="">All Departments</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <div className="checkbox-group">
                {STATUS_OPTIONS.map(status => (
                  <div key={status} className="checkbox-item">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={filters.status?.includes(status) || false}
                      onChange={(e) => handleStatusChange(status, e.target.checked)}
                    />
                    <span>{status}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Employment Type</label>
              <div className="checkbox-group">
                {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                  <div key={type} className="checkbox-item">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={filters.employment_type?.includes(type) || false}
                      onChange={(e) => handleEmploymentTypeChange(type, e.target.checked)}
                    />
                    <span>{type}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="filters">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, advanced: !prev.advanced }))}
        >
          <span>Advanced Options</span>
          <span>{openSections.advanced ? '−' : '+'}</span>
        </div>
        {openSections.advanced && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Sort By</label>
              <select
                className="form-select"
                value={filters.sort_by || 'created_at'}
                onChange={(e) => handleFilterChange('sort_by', e.target.value)}
              >
                {SORT_BY_EMPLOYEE_OPTIONS.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Order</label>
              <select
                className="form-select"
                value={filters.order || 'desc'}
                onChange={(e) => handleFilterChange('order', e.target.value)}
              >
                {ORDER_OPTIONS.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <DataTable
        data={employees}
        columns={columns}
        loading={loading}
        emptyMessage="No employees found"
      />

      {pagination.total_pages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {((pagination.page - 1) * pagination.page_size) + 1} to {Math.min(pagination.page * pagination.page_size, pagination.total_count)} of {pagination.total_count} results
          </div>
          <div className="pagination-controls">
            <button
              onClick={() => handleFilterChange('page', pagination.page - 1)}
              disabled={pagination.page === 1}
              className="btn btn-secondary btn-sm"
            >
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.total_pages}</span>
            <button
              onClick={() => handleFilterChange('page', pagination.page + 1)}
              disabled={pagination.page === pagination.total_pages}
              className="btn btn-secondary btn-sm"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Employee</h2>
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
                        value={createForm.first_name}
                        onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={createForm.last_name}
                        onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email}
                      onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={createForm.phone || ''}
                      onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department *</label>
                      <select
                        className="form-select"
                        value={createForm.department_id}
                        onChange={(e) => setCreateForm({ ...createForm, department_id: e.target.value })}
                        required
                      >
                        <option value="">Select Department</option>
                        {departments.map(dept => (
                          <option key={dept.id} value={dept.id}>{dept.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role *</label>
                      <select
                        className="form-select"
                        value={createForm.role_id}
                        onChange={(e) => setCreateForm({ ...createForm, role_id: e.target.value })}
                        required
                      >
                        <option value="">Select Role</option>
                        {roles.map(role => (
                          <option key={role.id} value={role.id}>{role.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Employment Type *</label>
                      <select
                        className="form-select"
                        value={createForm.employment_type}
                        onChange={(e) => setCreateForm({ ...createForm, employment_type: e.target.value as any })}
                        required
                      >
                        {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="form-select"
                        value={createForm.status}
                        onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                      >
                        {STATUS_OPTIONS.map(status => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-secondary"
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

      {showEditModal && editingEmployee && (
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
                        value={updateForm.first_name || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, first_name: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Last Name</label>
                      <input
                        type="text"
                        className="form-input"
                        value={updateForm.last_name || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, last_name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={updateForm.email || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      className="form-input"
                      value={updateForm.phone || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Department</label>
                      <select
                        className="form-select"
                        value={updateForm.department_id || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, department_id: e.target.value })}
                      >
                        <option value="">Select Department</option>
                        {departments.map(dept => (
                          <option key={dept.id} value={dept.id}>{dept.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role</label>
                      <select
                        className="form-select"
                        value={updateForm.role_id || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, role_id: e.target.value })}
                      >
                        <option value="">Select Role</option>
                        {roles.map(role => (
                          <option key={role.id} value={role.id}>{role.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Employment Type</label>
                      <select
                        className="form-select"
                        value={updateForm.employment_type || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, employment_type: e.target.value as any })}
                      >
                        <option value="">Select Type</option>
                        {EMPLOYMENT_TYPE_OPTIONS.map(type => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select
                        className="form-select"
                        value={updateForm.status || ''}
                        onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value as any })}
                      >
                        <option value="">Select Status</option>
                        {STATUS_OPTIONS.map(status => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-secondary"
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
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}