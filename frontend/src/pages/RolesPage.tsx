import React, { useState, useEffect, useCallback } from 'react';
import { get_roles, get_permissions, create_role, update_role, delete_role } from '../api-client';
import type { RoleResponse, RoleListParams, CreateRoleRequest, UpdateRoleRequest, PermissionResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function RolesPage() {
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RoleListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateRoleRequest>({ name: '', description: null, permission_ids: [] });
  const [editForm, setEditForm] = useState<UpdateRoleRequest>({ name: '', description: null, permission_ids: [] });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadRoles = useCallback(async (params: RoleListParams) => {
    setLoading(true);
    try {
      const data = await get_roles(params);
      setRoles(data.items);
      setTotalPages(data.total_pages);
      setTotal(data.total);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);
  const loadPermissions = useCallback(async () => {
    try {
      const data = await get_permissions();
      setPermissions(data.items);
    } catch {
    }
  }, []);
  useEffect(() => {
    loadRoles(filters);
    loadPermissions();
  }, [filters, loadRoles, loadPermissions]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setSearchDebounce(timeout);
  };
  const groupPermissionsByResource = (perms: PermissionResponse[]) => {
    const groups: Record<string, PermissionResponse[]> = {};
    perms.forEach((p) => {
      if (!groups[p.resource]) groups[p.resource] = [];
      groups[p.resource].push(p);
    });
    return groups;
  };
  const validateCreateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!createForm.name) errors.name = 'Name is required';
    if (createForm.permission_ids.length === 0) errors.permissions = 'At least one permission is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  const handleCreate = async () => {
    if (!validateCreateForm()) return;
    setSubmitting(true);
    try {
      await create_role(createForm);
      setToast({ type: 'success', message: 'Role created successfully' });
      setShowCreateModal(false);
      setCreateForm({ name: '', description: null, permission_ids: [] });
      loadRoles(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedRole) return;
    setSubmitting(true);
    try {
      await update_role(selectedRole.id, editForm);
      setToast({ type: 'success', message: 'Role updated successfully' });
      setShowEditModal(false);
      loadRoles(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (roleId: string) => {
    if (!window.confirm('Are you sure you want to delete this role?')) return;
    setDeletingId(roleId);
    try {
      await delete_role(roleId);
      setToast({ type: 'success', message: 'Role deleted successfully' });
      loadRoles(filters);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setDeletingId(null);
    }
  };
  const openEditModal = (role: RoleResponse) => {
    setSelectedRole(role);
    setEditForm({ name: role.name, description: role.description, permission_ids: role.permissions.map((p) => p.id) });
    setShowEditModal(true);
  };
  const togglePermission = (permId: string, isCreate: boolean) => {
    if (isCreate) {
      setCreateForm({
        ...createForm,
        permission_ids: createForm.permission_ids.includes(permId)
          ? createForm.permission_ids.filter((id) => id !== permId)
          : [...createForm.permission_ids, permId],
      });
    } else {
      setEditForm({
        ...editForm,
        permission_ids: (editForm.permission_ids || []).includes(permId)
          ? (editForm.permission_ids || []).filter((id) => id !== permId)
          : [...(editForm.permission_ids || []), permId],
      });
    }
  };
  const permissionGroups = groupPermissionsByResource(permissions);
  const columns: Column<RoleResponse>[] = [
    { key: 'name', header: 'Name', render: (val) => <span style={{ fontWeight: 500 }}>{String(val)}</span> },
    { key: 'description', header: 'Description', render: (val) => (val ? String(val) : '—') },
    { key: 'user_count', header: 'Users' },
    {
      key: 'permissions',
      header: 'Permissions',
      render: (_, row) => <span className="status-badge system">{row.permissions.length} permissions</span>,
    },
    {
      key: 'is_system',
      header: 'Type',
      render: (val) => val ? <span className="status-badge system">System</span> : <span className="status-badge inactive">Custom</span>,
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
          <button className="action-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          {!row.is_system && (
            <button className="action-btn danger" onClick={() => handleDelete(row.id)} disabled={deletingId === row.id} title="Delete">
              {deletingId === row.id ? '...' : (
                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div>
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="page-header">
        <div>
          <h1 className="page-title">Roles</h1>
          <p className="page-subtitle">{total} roles total</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Role
        </button>
      </div>
      <div className="filters-bar">
        <div className="search-input">
          <svg className="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input type="text" className="form-input" placeholder="Search roles..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
      </div>
      <DataTable<RoleResponse>
        data={roles}
        columns={columns}
        loading={loading}
        emptyMessage="No roles found"
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {filters.page} of {totalPages}</span>
          <div className="pagination-controls">
            <button className="pagination-btn" onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })} disabled={(filters.page || 1) <= 1}>Previous</button>
            <button className="pagination-btn" onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })} disabled={(filters.page || 1) >= totalPages}>Next</button>
          </div>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Role</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input type="text" className={`form-input ${formErrors.name ? 'error' : ''}`} value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
                {formErrors.name && <span className="form-error">{formErrors.name}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Permissions *</label>
                {formErrors.permissions && <span className="form-error" style={{ display: 'block', marginBottom: 8 }}>{formErrors.permissions}</span>}
                <div className="permissions-grid">
                  {Object.entries(permissionGroups).map(([resource, perms]) => (
                    <div key={resource} className="permission-group">
                      <div className="permission-group-title">{resource}</div>
                      <div className="permission-items">
                        {perms.map((p) => (
                          <label key={p.id} className="permission-checkbox">
                            <input type="checkbox" checked={createForm.permission_ids.includes(p.id)} onChange={() => togglePermission(p.id, true)} />
                            <span>{p.action}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Role'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedRole && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Role</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Permissions</label>
                <div className="permissions-grid">
                  {Object.entries(permissionGroups).map(([resource, perms]) => (
                    <div key={resource} className="permission-group">
                      <div className="permission-group-title">{resource}</div>
                      <div className="permission-items">
                        {perms.map((p) => (
                          <label key={p.id} className="permission-checkbox">
                            <input type="checkbox" checked={(editForm.permission_ids || []).includes(p.id)} onChange={() => togglePermission(p.id, false)} />
                            <span>{p.action}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}