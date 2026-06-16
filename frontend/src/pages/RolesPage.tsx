import { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_roles, create_role, update_role, delete_role, get_permissions } from '../api-client';
import { RoleResponse, PermissionResponse, CreateRoleRequest, UpdateRoleRequest, RoleListParams } from '../types';
export default function RolesPage() {
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RoleListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateRoleRequest>({ name: '', description: '', permission_ids: [] });
  const [editForm, setEditForm] = useState<UpdateRoleRequest>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (type: string, message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };
  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await get_roles(filters);
      setRoles(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.total_pages || 0);
    } catch (err) {
      showToast('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filters]);
  const loadPermissions = useCallback(async () => {
    try {
      const res = await get_permissions();
      setPermissions(res.items || []);
    } catch {
    }
  }, []);
  useEffect(() => {
    loadRoles();
  }, [loadRoles]);
  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters({ ...filters, search: value, page: 1 });
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    setFormError('');
    if (!createForm.name || createForm.permission_ids.length === 0) {
      setFormError('Name and at least one permission are required');
      return;
    }
    setSubmitting(true);
    try {
      await create_role(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', permission_ids: [] });
      loadRoles();
      showToast('success', 'Role created successfully');
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedRole?.id) return;
    setFormError('');
    setSubmitting(true);
    try {
      await update_role(selectedRole.id, editForm);
      setShowEditModal(false);
      setSelectedRole(null);
      loadRoles();
      showToast('success', 'Role updated successfully');
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (role: RoleResponse) => {
    if (!role.id) return;
    if (role.is_system) {
      showToast('error', 'System roles cannot be deleted');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete "${role.name}"?`)) return;
    try {
      await delete_role(role.id);
      loadRoles();
      showToast('success', 'Role deleted successfully');
    } catch (err) {
      showToast('error', (err as Error).message);
    }
  };
  const openEditModal = (role: RoleResponse) => {
    setSelectedRole(role);
    setEditForm({
      name: role.name,
      description: role.description,
      permission_ids: role.permissions?.map((p) => p.id || '') || []
    });
    setFormError('');
    setShowEditModal(true);
  };
  const togglePermission = (permId: string, isCreate: boolean) => {
    if (isCreate) {
      const current = createForm.permission_ids;
      if (current.includes(permId)) {
        setCreateForm({ ...createForm, permission_ids: current.filter((id) => id !== permId) });
      } else {
        setCreateForm({ ...createForm, permission_ids: [...current, permId] });
      }
    } else {
      const current = editForm.permission_ids || [];
      if (current.includes(permId)) {
        setEditForm({ ...editForm, permission_ids: current.filter((id) => id !== permId) });
      } else {
        setEditForm({ ...editForm, permission_ids: [...current, permId] });
      }
    }
  };
  const columns: Column<RoleResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'description', header: 'Description',
      render: (v) => v || <span style={{ color: 'var(--text-muted)' }}>—</span>
    },
    { key: 'user_count', header: 'Users' },
    {
      key: 'is_system', header: 'Type',
      render: (v) => v ? <span className="pill pill-info">System</span> : <span className="pill pill-default">Custom</span>
    },
    {
      key: 'permissions', header: 'Permissions',
      render: (v) => {
        const perms = v as PermissionResponse[] | undefined;
        return <span>{perms?.length || 0}</span>;
      }
    },
    {
      key: 'created_at', header: 'Created',
      render: (v) => v ? new Date(String(v)).toLocaleDateString() : ''
    },
    {
      key: 'id', header: 'Actions',
      render: (_, row) => (
        <div className="table-actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-ghost btn-icon" title="Edit" onClick={() => openEditModal(row)}>✏️</button>
          <button
            className="btn btn-ghost btn-icon"
            title="Delete"
            onClick={() => handleDelete(row)}
            disabled={row.is_system}
            style={{ opacity: row.is_system ? 0.3 : 1 }}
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
        <div>
          <h1 className="page-title">Roles</h1>
          <p className="page-subtitle">Manage roles and permissions</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setFormError(''); setShowCreateModal(true); }}>+ Add Role</button>
      </div>
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>{toast.message}</div>
        </div>
      )}
      <div className="filters-bar">
        <input
          type="text"
          className="form-input filter-input"
          placeholder="Search roles..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
      </div>
      <div className="card">
        <DataTable<RoleResponse>
          data={roles}
          columns={columns}
          loading={loading}
          emptyMessage="No roles found"
        />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">
              Showing {roles.length} of {total} roles
            </div>
            <div className="pagination-controls">
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === 1}
                onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}
              >
                Previous
              </button>
              <span style={{ padding: '0 12px', fontSize: 14 }}>
                Page {filters.page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={filters.page === totalPages}
                onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h2 className="modal-title">Create Role</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {formError && <div className="form-error" style={{ marginBottom: 16 }}>{formError}</div>}
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea form-input"
                  rows={3}
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Permissions *</label>
                <div className="checkbox-group">
                  {permissions.map((perm) => (
                    <div
                      key={perm.id}
                      className={`checkbox-item ${createForm.permission_ids.includes(perm.id || '') ? 'checked' : ''}`}
                      onClick={() => togglePermission(perm.id || '', true)}
                    >
                      <input type="checkbox" checked={createForm.permission_ids.includes(perm.id || '')} readOnly />
                      {perm.code}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedRole && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Role</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {formError && <div className="form-error" style={{ marginBottom: 16 }}>{formError}</div>}
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  disabled={selectedRole.is_system}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea form-input"
                  rows={3}
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Permissions</label>
                <div className="checkbox-group">
                  {permissions.map((perm) => (
                    <div
                      key={perm.id}
                      className={`checkbox-item ${(editForm.permission_ids || []).includes(perm.id || '') ? 'checked' : ''}`}
                      onClick={() => togglePermission(perm.id || '', false)}
                    >
                      <input type="checkbox" checked={(editForm.permission_ids || []).includes(perm.id || '')} readOnly />
                      {perm.code}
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