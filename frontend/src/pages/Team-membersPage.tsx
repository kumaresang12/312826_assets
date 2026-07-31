import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined, page: 1, page_size: 20 });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [createForm, setCreateForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'mid_developer', skill_level: 5, fte_allocation: 1 });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(params);
      setMembers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters({ ...filters, search: val, page: 1 }), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    try {
      await create_team_member(createForm);
      setShowCreate(false);
      setCreateForm({ name: '', email: '', role: 'mid_developer', skill_level: 5, fte_allocation: 1 });
      loadData(filters);
      setToast('Team member added');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = (item: TeamMember) => {
    setEditItem(item);
    setEditForm({ name: item.name, email: item.email, role: item.role, skill_level: item.skill_level, fte_allocation: item.fte_allocation });
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_team_member(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Team member updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(id);
      loadData(filters);
      setToast('Team member removed');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatRole = (role: string) => role.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const getProgressColor = (val: number) => {
    if (val < 4) return 'progress-red';
    if (val < 7) return 'progress-yellow';
    return 'progress-green';
  };
  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`badge badge-${v}`}>{formatRole(String(v))}</span> },
    { key: 'skill_level', header: 'Skill Level', render: (v) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '80px' }}>
          <div className={`progress-fill ${getProgressColor(Number(v))}`} style={{ width: `${(Number(v) / 10) * 100}%` }} />
        </div>
        <span style={{ fontSize: '0.75rem' }}>{Number(v).toFixed(1)}/10</span>
      </div>
    )},
    { key: 'fte_allocation', header: 'FTE', render: (v) => `${(Number(v) * 100).toFixed(0)}%` },
    { key: 'components_assigned', header: 'Assigned' },
    { key: 'components_completed', header: 'Completed' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Member</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters({ ...filters, role: e.target.value as Role || undefined, page: 1 })}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<TeamMember>
              data={members}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="action-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                  <button className="action-btn delete" onClick={() => handleDelete(row.id)} title="Remove">🗑️</button>
                </div>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} members)</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Team Member</h3>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select className="form-select" value={createForm.role} onChange={e => setCreateForm({ ...createForm, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Skill Level (0-10) *</label>
                  <input type="number" className="form-input" min="0" max="10" step="0.1" value={createForm.skill_level} onChange={e => setCreateForm({ ...createForm, skill_level: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="form-group">
                  <label className="form-label">FTE Allocation (0-1) *</label>
                  <input type="number" className="form-input" min="0" max="1" step="0.1" value={createForm.fte_allocation} onChange={e => setCreateForm({ ...createForm, fte_allocation: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Add Member</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Team Member</h3>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={e => setEditForm({ ...editForm, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{formatRole(r)}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Skill Level (0-10)</label>
                  <input type="number" className="form-input" min="0" max="10" step="0.1" value={editForm.skill_level ?? ''} onChange={e => setEditForm({ ...editForm, skill_level: parseFloat(e.target.value) || 0 })} />
                </div>
                <div className="form-group">
                  <label className="form-label">FTE Allocation (0-1)</label>
                  <input type="number" className="form-input" min="0" max="1" step="0.1" value={editForm.fte_allocation ?? ''} onChange={e => setEditForm({ ...editForm, fte_allocation: parseFloat(e.target.value) || 0 })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}