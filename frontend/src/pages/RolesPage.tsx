import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_roles, list_permissions, create_role, update_role, delete_role } from '../api-client';
import DataTable from '../components/DataTable';
import type { RoleResponse, PermissionResponse, RoleListParams, CreateRoleRequest, UpdateRoleRequest } from '../types';
type Column<T> = { key: keyof T; header: string; render?: (value: T[keyof T], row: T) => React.ReactNode; };
export default function RolesPage() {
  const navigate = useNavigate();
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<RoleListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleResponse | null>(null);
  const [createForm, setCreateForm] = useState<CreateRoleRequest>({ name: '', description: '', permission_ids: [], is_active: true });
  const [editForm, setEditForm] = useState<UpdateRoleRequest>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadPermissions();
  }, []);
  useEffect(() => {
    loadRoles();
  }, [filters]);
  const loadRoles = async () => {
    setLoading(true);
    try {
      const data = await list_roles(filters);
      setRoles(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };
  const loadPermissions = async () => {
    try {
      const data = await list_permissions({ page_size: 100 });
      setPermissions(data.items);
    } catch (err) {
      console.error(err);
    }
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const handleCreate = async () => {
    if (!createForm.name || createForm.permission_ids.length === 0) {
      setToast({ type: 'error', message: 'Please fill name and select at least one permission' });
      return;
    }
    setSaving(true);
    try {
      await create_role(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', permission_ids: [], is_active: true });
      loadRoles();
      setToast({ type: 'success', message: 'Role created!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = (role: RoleResponse) => {
    setSelectedRole(role);
    setEditForm({ name: role.name, description: role.description, is_active: role.is_active, permission_ids: [] });
    setShowEditModal(true);
  };
  const handleEditSave = async () => {
    if (!selectedRole) return;
    setSaving(true);
    try {
      await update_role(selectedRole.id, editForm);
      setShowEditModal(false);
      loadRoles();
      setToast({ type: 'success', message: 'Role updated!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (role: RoleResponse) => {
    if (!window.confirm(`Delete role ${role.name}?`)) return;
    try {
      await delete_role(role.id);
      loadRoles();
      setToast({ type: 'success', message: 'Role deleted!' });
    } catch (err) {
      setToast({ type: 'error', message: (err as Error).message });
    }
  };
  const togglePermission = (permId: string, isCreate: boolean) => {
    if (isCreate) {
      setCreateForm(prev => ({
        ...prev,
        permission_ids: prev.permission_ids.includes(permId) ? prev.permission_ids.filter(p => p !== permId) : [...prev.permission_ids, permId]
      }));
    } else {
      setEditForm(prev => ({
        ...prev,
        permission_ids: (prev.permission_ids || []).includes(permId) ? (prev.permission_ids || []).filter(p => p !== permId) : [...(prev.permission_ids || []), permId]
      }));
    }
  };
  const columns: Column<RoleResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description', render: v => v || '-' },
    { key: 'user_count', header: 'Users', render: v => v ?? 0 },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-success' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(row)}>✏️</button>
        <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`} onClick={() => setToast(null)}>{toast.message}</div>}
      <div className="page-header">
        <div>
          <h1 className="page-title">Roles</h1>
          <p className="page-subtitle">Manage roles and permissions</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Role</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="input" placeholder="Search by name" onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(prev => ({ ...prev, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
        <div className="filter-group" style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
          <button className="btn btn-ghost btn-icon" onClick={loadRoles}>🔄</button>
        </div>
      </div>
      <div className="card">
        <DataTable<RoleResponse> data={roles} columns={columns} loading={loading} onRowClick={row => navigate(`/roles/${row.id}`)} emptyMessage="No roles found" />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {roles.length} of {total} roles</div>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`pagination-btn ${filters.page === p ? 'active' : ''}`} onClick={() => setFilters(prev => ({ ...prev, page: p }))}>{p}</button>
              ))}
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Role</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" value={createForm.description || ''} onChange={e => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Permissions<span className="required">*</span></label>
                <div className="permissions-grid">
                  {permissions.map(p => (
                    <label key={p.id} className="permission-item">
                      <input type="checkbox" checked={createForm.permission_ids.includes(p.id)} onChange={() => togglePermission(p.id, true)} />
                      {p.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={createForm.is_active} onChange={e => setCreateForm({ ...createForm, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create Role'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedRole && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Role</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Permissions</label>
                <div className="permissions-grid">
                  {permissions.map(p => (
                    <label key={p.id} className="permission-item">
                      <input type="checkbox" checked={(editForm.permission_ids || []).includes(p.id)} onChange={() => togglePermission(p.id, false)} />
                      {p.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="checkbox-label">
                  <input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSave} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}