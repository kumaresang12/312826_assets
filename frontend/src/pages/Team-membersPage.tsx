import { useState, useEffect } from 'react';
import { get_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined, page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer', avatar_url: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await get_team_members(filters);
      setMembers(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'developer', avatar_url: null });
    setModalOpen(true);
  };
  const openEdit = (item: TeamMemberResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, avatar_url: item.avatar_url });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setMembers((p) => p.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Member updated');
      } else {
        const created = await create_team_member(form);
        setMembers((p) => [created, ...p]);
        setTotal((t) => t + 1);
        setToast('Member created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (item: TeamMemberResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete member "${item.name}"?`)) return;
    try {
      await delete_team_member(item.id);
      setMembers((p) => p.filter((x) => x.id !== item.id));
      setTotal((t) => t - 1);
      setToast('Member deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'assigned_task_count', header: 'Tasks' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={(e) => openEdit(row, e)}>✏️</button>
          <button className="btn btn-icon" onClick={(e) => handleDelete(row, e)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Member</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading...</div>
      ) : members.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">👥</div>
          <p>No team members found</p>
          <button className="btn btn-primary" onClick={openCreate} style={{ marginTop: '1rem' }}>Add First Member</button>
        </div>
      ) : (
        <>
          <DataTable data={members} columns={columns} keyField="id" onRowClick={(row) => openEdit(row, { stopPropagation: () => {} } as React.MouseEvent)} />
          <div className="pagination">
            <div className="pagination-info">Showing {members.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={members.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Member' : 'New Member'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input className="form-input" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Role *</label>
              <select className="form-select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>
                {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Avatar URL</label>
              <input className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm((f) => ({ ...f, avatar_url: e.target.value || null }))} placeholder="https://..." />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.name || !form.email || !form.role}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}