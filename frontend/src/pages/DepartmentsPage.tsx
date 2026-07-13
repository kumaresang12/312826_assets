import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_departments, create_department, update_department, delete_department, get_employees } from '../api-client';
import type { DepartmentResponse, DepartmentListParams, CreateDepartmentRequest, UpdateDepartmentRequest, EmployeeResponse } from '../types';
import { SORT_BY_DEPARTMENT_OPTIONS, ORDER_OPTIONS } from '../types';

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [filters, setFilters] = useState<DepartmentListParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<DepartmentResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateDepartmentRequest>({
    name: ''
  });
  const [updateForm, setUpdateForm] = useState<UpdateDepartmentRequest>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadEmployees();
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [filters]);

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const data = await get_departments(filters);
      setDepartments(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployees = async () => {
    try {
      const response = await get_employees();
      setEmployees(response.data);
    } catch (err) {
      console.error('Failed to load employees:', err);
    }
  };

  const handleFilterChange = (key: keyof DepartmentListParams, value: any) => {
    if (debounce) clearTimeout(debounce);
    
    const newDebounce = setTimeout(() => {
      setFilters(prev => ({ ...prev, [key]: value }));
    }, key === 'search' ? 300 : 0);
    
    setDebounce(newDebounce);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newDepartment = await create_department(createForm);
      setDepartments(prev => [newDepartment, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '' });
      setToast('Department created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDepartment) return;
    
    try {
      const updatedDepartment = await update_department(editingDepartment.id, updateForm);
      setDepartments(prev => prev.map(dept => dept.id === updatedDepartment.id ? updatedDepartment : dept));
      setShowEditModal(false);
      setEditingDepartment(null);
      setUpdateForm({});
      setToast('Department updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (department: DepartmentResponse) => {
    setEditingDepartment(department);
    setUpdateForm({
      name: department.name,
      description: department.description,
      manager_id: department.manager_id
    });
    setShowEditModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this department?')) return;
    
    try {
      await delete_department(id);
      setDepartments(prev => prev.filter(dept => dept.id !== id));
      setToast('Department deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<DepartmentResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'description', 
      header: 'Description',
      render: (value) => String(value) || 'N/A'
    },
    { key: 'employee_count', header: 'Employee Count' },
    { 
      key: 'manager', 
      header: 'Manager',
      render: (value) => {
        const manager = value as any;
        return manager ? `${manager.first_name} ${manager.last_name}` : 'N/A';
      }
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
            onClick={() => navigate(`/departments/${value}`)}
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
        <h1 className="page-title">Departments</h1>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add Department
        </button>
      </div>

      <div className="filters">
        <div className="filters-header">
          <span>Filters</span>
        </div>
        <div className="filters-content">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search departments..."
              onChange={(e) => handleFilterChange('search', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Sort By</label>
            <select
              className="form-select"
              value={filters.sort_by || 'name'}
              onChange={(e) => handleFilterChange('sort_by', e.target.value)}
            >
              {SORT_BY_DEPARTMENT_OPTIONS.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Order</label>
            <select
              className="form-select"
              value={filters.order || 'asc'}
              onChange={(e) => handleFilterChange('order', e.target.value)}
            >
              {ORDER_OPTIONS.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={departments}
        columns={columns}
        loading={loading}
        emptyMessage="No departments found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Department</h2>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.name}
                      onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manager</label>
                    <select
                      className="form-select"
                      value={createForm.manager_id || ''}
                      onChange={(e) => setCreateForm({ ...createForm, manager_id: e.target.value })}
                    >
                      <option value="">Select Manager</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                      ))}
                    </select>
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
                  Create Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingDepartment && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Department</h2>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={updateForm.name || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, name: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={updateForm.description || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, description: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manager</label>
                    <select
                      className="form-select"
                      value={updateForm.manager_id || ''}
                      onChange={(e) => setUpdateForm({ ...updateForm, manager_id: e.target.value })}
                    >
                      <option value="">Select Manager</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                      ))}
                    </select>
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
                  Update Department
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