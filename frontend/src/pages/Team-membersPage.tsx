import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamMembersPage() {
  const [searchParams] = useSearchParams();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialActive = searchParams.get('is_active');
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: '',
    role: (searchParams.get('role') as Role) || undefined,
    is_active: initialActive === 'true' ? true : initialActive === 'false' ? false : undefined
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer', avatar_url: '', is_active: true });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members({ ...params, page, page_size: 20 });
      setMembers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value })); setPage(1); }, 300));
  };
  const openCreate = () => { setEditItem(null); setForm({ name: '', email: '', role: 'developer', avatar_url: '', is_active: true }); setShowModal(true); };
  const openEdit = (item: TeamMember) => { setEditItem(item); setForm({ name: item.name, email: item.email, role: item.role, avatar_url: item.avatar_url || '', is_active: item.is_active }); setShowModal(true); };
  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim()) return;
    setSubmitting(true);
    try {
      const payload = { ...form, avatar_url: form.avatar_url || null };
      if (editItem) {
        const updated = await update_team_member(editItem.id, payload as TeamMemberUpdate);
        setMembers(prev => prev.map(m => m.id === updated.id ? updated : m));
        setToast('Member updated!');
      } else {
        await create_team_member(payload);
        setToast('Member created!');
        loadData(filters);
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers(prev => prev.filter(m => m.id !== id));
      setToast('Member deleted!');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleToggleActive = async (member: TeamMember) => {
    try {
      const updated = await update_team_member(member.id, { is_active: !member.is_active });
      setMembers(prev => prev.map(m => m.id === updated.id ? updated : m));
      setToast(`Member ${updated.is_active ? 'activated' : 'deactivated'}!`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getRolePill = (role: Role) => {
    const classes: Record<Role, string> = { admin: 'pill-red', manager: 'pill-purple', developer: 'pill-blue', designer: 'pill-pink', viewer: 'pill-gray' };
    return <span className={`pill ${classes[role]}`}>{role}</span>;
  };
  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name', render: (v) => String(v) },
    { key: 'email', header: 'Email', render: (v) => String(v) },
    { key: 'role', header: 'Role', render: (v) => getRolePill(v as Role) },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <button style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }} onClick={e => { e.stopPropagation(); handleToggleActive(row); }}>
        <span className={`status-dot ${v ? 'active' : 'inactive'}`} />
        {v ? 'Active' : 'Inactive'}
      </button>
    )},
    { key: 'assigned_task_count', header: 'Tasks', render: (v) => String(v) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="action-btn" onClick={e => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn delete" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Member</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => { setFilters(f => ({ ...f, role: e.target.value as Role || undefined })); setPage(1); }}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : filters.is_active ? 'active' : 'inactive'} onChange={e => { const v = e.target.value; setFilters(f => ({ ...f, is_active: v === '' ? undefined : v === 'active' })); setPage(1); }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
      {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><div className="empty-state-text">{error}</div></div> : members.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-title">No team members found</div>
          <div className="empty-state-text">Add your first team member to get started.</div>
          <button className="btn btn-primary" onClick={openCreate}>+ New Member</button>
        </div>
      ) : (
        <>
          <DataTable<TeamMember> data={members} columns={columns} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
              <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Member' : 'New Member'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input className="form-input" value={form.avatar_url || ''} onChange={e => setForm({ ...form, avatar_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                  Active
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}