import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_roles, create_role, update_role, delete_role, get_departments } from '../api-client';
import type { RoleResponse, RoleListParams, CreateRoleRequest, UpdateRoleRequest, DepartmentResponse } from '../types';
import { SORT_BY_ROLE_OPTIONS, ORDER_OPTIONS } from '../types';

export default function RolesPage() {
  const navigate = useNavigate();
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [filters, setFilters] = useState<RoleListParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateRoleRequest>({
    name: '',
    is_company_wide: false
  });
  const [updateForm, setUpdateForm] = useState<UpdateRoleRequest>({});

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    loadRoles();
  }, [filters]);

  const loadRoles = async () => {
    setLoading(true);
    try {
      const data = await get_roles(filters);
      setRoles(data);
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

  const handleFilterChange = (key: keyof RoleListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRole = await create_role(createForm);
      setRoles(prev => [newRole, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ name: '', is_company_wide: false });
      setToast('Role created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRole) return;
    
    try {
      const updatedRole = await update_role(editingRole.id, updateForm);
      setRoles(prev => prev.map(role => role.id === updatedRole.id ? updatedRole : role));
      setShowEditModal(false);
      setEditingRole(null);
      setUpdateForm({});
      setToast('Role updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (role: RoleResponse) => {
    setEditingRole(role);
    setUpdateForm({
      name: role.name,
      description: role.description,
      department_id: role.department_id,
      is_company_wide: role.is_company_wide,
      permissions: role.permissions
    });
    setShowEditModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this role?')) return;
    
    try {
      await delete_role(id);
      setRoles(prev => prev.filter(role => role.id !== id));
      setToast('Role deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<RoleResponse>[] = [
    { key: 'name', header: 'Name' },
    { 
      key: 'description', 
      header: 'Description',
      render: (value) => String(value) || 'N/A'
    },
    { 
      key: 'department', 
      header: 'Department',
      render: (value) => {
        const dept = value as any;
        return dept?.name || 'N/A';
      }
    },
    { 
      key: 'is_company_wide', 
      header: 'Company Wide',
      render: (value) => (
        <span className={`status-badge ${value ? 'status-active' : 'status-inactive'}`}>
          {value ? 'Yes' : 'No'}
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
            onClick={() => navigate(`/roles/${value}`)}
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
        <h1 className="page-title">Roles</h1>
        <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
          + Add Role
        </button>
      </div>

      <div className="filters">
        <div className="filters-header">
          <span>Filters</span>
        </div>
        <div className="filters-content">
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
            <label className="form-label">Company Wide</label>
            <select
              className="form-select"
              value={filters.is_company_wide !== undefined ? String(filters.is_company_wide) : ''}
              onChange={(e) => handleFilterChange('is_company_wide', e.target.value === '' ? undefined : e.target.value === 'true')}
            >
              <option value="">All Roles</option>
              <option value="true">Company Wide Only</option>
              <option value="false">Department Specific Only</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Sort By</label>
            <select
              className="form-select"
              value={filters.sort_by || 'name'}
              onChange={(e) => handleFilterChange('sort_by', e.target.value)}
            >
              {SORT_BY_ROLE_OPTIONS.map(option => (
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
        data={roles}
        columns={columns}
        loading={loading}
        emptyMessage="No roles found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Role</h2>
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
                    <label className="form-label">Department</label>
                    <select
                      className="form-select"
                      value={createForm.department_id || ''}
                      onChange={(e) => setCreateForm({ ...createForm, department_id: e.target.value })}
                    >
                      <option value="">Select Department</option>
                      {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="checkbox-item">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={createForm.is_company_wide}
                      onChange={(e) => setCreateForm({ ...createForm, is_company_wide: e.target.checked })}
                    />
                    <label className="form-label">Company Wide Role</label>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Permissions (JSON)</label>
                    <textarea
                      className="form-input"
                      rows={4}
                      value={JSON.stringify(createForm.permissions || {}, null, 2)}
                      onChange={(e) => {
                        try {
                          const permissions = JSON.parse(e.target.value);
                          setCreateForm({ ...createForm, permissions });
                        } catch {
                          // Invalid JSON, ignore
                        }
                      }}
                      placeholder='{"read": true, "write": false}'
                    />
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
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingRole && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Role</h2>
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
                  <div className="checkbox-item">
                    <input
                      type="checkbox"
                      className="checkbox"
                      checked={updateForm.is_company_wide || false}
                      onChange={(e) => setUpdateForm({ ...updateForm, is_company_wide: e.target.checked })}
                    />
                    <label className="form-label">Company Wide Role</label>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Permissions (JSON)</label>
                    <textarea
                      className="form-input"
                      rows={4}
                      value={JSON.stringify(updateForm.permissions || {}, null, 2)}
                      onChange={(e) => {
                        try {
                          const permissions = JSON.parse(e.target.value);
                          setUpdateForm({ ...updateForm, permissions });
                        } catch {
                          // Invalid JSON, ignore
                        }
                      }}
                    />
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
                  Update Role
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