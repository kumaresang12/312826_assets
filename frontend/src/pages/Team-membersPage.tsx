import { useEffect, useState } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_MEMBER_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer', avatar_url: null, is_active: true });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadMembers = async (params: TeamMemberListParams) => {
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

  useEffect(() => { loadMembers(filters); }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditingMember(null);
    setForm({ name: '', email: '', role: 'developer', avatar_url: null, is_active: true });
    setShowModal(true);
  };

  const openEdit = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setForm({ name: member.name, email: member.email, role: member.role, avatar_url: member.avatar_url, is_active: member.is_active });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingMember) {
        const updated = await update_team_member(editingMember.id, form as TeamMemberUpdate);
        setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
        setToast('Team member updated!');
      } else {
        await create_team_member(form);
        setToast('Team member created!');
        loadMembers(filters);
      }
      setShowModal(false);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (member: TeamMemberResponse) => {
    if (!window.confirm(`Delete team member "${member.name}"?`)) return;
    try {
      await delete_team_member(member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setToast('Team member deleted!');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleToggleActive = async (member: TeamMemberResponse) => {
    try {
      const updated = await update_team_member(member.id, { is_active: !member.is_active });
      setMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setToast(`Team member ${updated.is_active ? 'activated' : 'deactivated'}!`);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

  const roleColors: Record<string, string> = { admin: 'purple', manager: 'blue', developer: 'green', designer: 'pink', qa: 'orange' };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', render: (v, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {row.avatar_url ? (
          <img src={row.avatar_url} alt={row.name} className="avatar avatar-img" />
        ) : (
          <div className="avatar">{getInitials(row.name)}</div>
        )}
        <span>{String(v)}</span>
      </div>
    )},
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${roleColors[String(v)] || 'gray'}`}>{String(v)}</span> },
    { key: 'assigned_tasks_count', header: 'Tasks', render: (v) => String(v) },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-inactive'}`}>{v ? 'Active' : 'Inactive'}</span> },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search members..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {TEAM_MEMBER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => setFilters((f) => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<TeamMemberResponse>
            data={members}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => handleToggleActive(row)} title={row.is_active ? 'Deactivate' : 'Activate'}>{row.is_active ? '🔴' : '🟢'}</button>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))} disabled={page === 1}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))} disabled={page === totalPages}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editingMember ? 'Edit Team Member' : 'Create Team Member'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberCreate['role'] })} required>
                    {TEAM_MEMBER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Avatar URL</label>
                  <input type="url" className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })} placeholder="https://..." />
                </div>
                <div className="form-group">
                  <div className="form-checkbox-row">
                    <input type="checkbox" className="form-checkbox" id="is_active" checked={form.is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                    <label htmlFor="is_active" className="form-label" style={{ marginBottom: 0 }}>Active</label>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}