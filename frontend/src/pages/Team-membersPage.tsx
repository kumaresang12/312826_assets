import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editMember, setEditMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate & { is_active?: boolean }>({ name: '', email: '', role: 'developer', avatar_url: '', is_active: true });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const data = await list_team_members(params);
      setMembers(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleRoleFilter = (value: string) => {
    setFilters(f => ({ ...f, role: value as TeamMemberListParams['role'] || undefined, page: 1 }));
  };

  const handleActiveFilter = (value: string) => {
    let isActive: boolean | undefined;
    if (value === 'true') isActive = true;
    else if (value === 'false') isActive = false;
    setFilters(f => ({ ...f, is_active: isActive, page: 1 }));
  };

  const openCreate = () => {
    setEditMember(null);
    setForm({ name: '', email: '', role: 'developer', avatar_url: '', is_active: true });
    setShowModal(true);
  };

  const openEdit = (member: TeamMemberResponse) => {
    setEditMember(member);
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      avatar_url: member.avatar_url || '',
      is_active: member.is_active
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { setToast('Name is required'); return; }
    if (!form.email.trim()) { setToast('Email is required'); return; }
    if (!form.role) { setToast('Role is required'); return; }
    setSaving(true);
    try {
      if (editMember) {
        const payload: TeamMemberUpdate = {
          name: form.name,
          email: form.email,
          role: form.role,
          avatar_url: form.avatar_url || null,
          is_active: form.is_active
        };
        const updated = await update_team_member(editMember.id, payload);
        setMembers(m => m.map(x => x.id === updated.id ? updated : x));
        setToast('Member updated');
      } else {
        const payload: TeamMemberCreate = {
          name: form.name,
          email: form.email,
          role: form.role,
          avatar_url: form.avatar_url || null
        };
        const created = await create_team_member(payload);
        setMembers(m => [created, ...m]);
        setToast('Member created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deactivate this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers(m => m.map(x => x.id === id ? { ...x, is_active: false } : x));
      setToast('Member deactivated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', render: (v, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div className="avatar">
          {row.avatar_url ? <img src={row.avatar_url} alt={row.name} /> : getInitials(row.name)}
        </div>
        <span>{v}</span>
      </div>
    )},
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assigned_task_count', header: 'Tasks' },
    { key: 'is_active', header: 'Status', render: (v) => (
      <span><span className={`status-dot ${v ? 'active' : 'inactive'}`}></span>{v ? 'Active' : 'Inactive'}</span>
    )},
    { key: 'created_at', header: 'Joined', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Member</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search members..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" onChange={e => handleRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-input" onChange={e => handleActiveFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : error ? (
        <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
      ) : (
        <div className="card">
          <DataTable
            data={members}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Deactivate">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
            <span className="pagination-info">Page {filters.page} of {totalPages}</span>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editMember ? 'Edit Member' : 'New Member'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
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
                <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as typeof form.role })}>
                  {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input className="form-input" value={form.avatar_url || ''} onChange={e => setForm({ ...form, avatar_url: e.target.value })} placeholder="https://..." />
              </div>
              {editMember && (
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                    <span>Active</span>
                  </label>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}