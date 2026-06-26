import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberRole } from '../types';
import { TEAM_MEMBER_ROLE_OPTIONS } from '../types';
const rolePillClass: Record<TeamMemberRole, string> = {
  admin: 'pill-purple',
  manager: 'pill-blue',
  developer: 'pill-green',
  designer: 'pill-pink',
  qa: 'pill-orange',
};
export default function TeamMembersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer', avatar_url: null, is_active: true });
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: searchParams.get('search') || '',
    role: (searchParams.get('role') as TeamMemberRole) || undefined,
    is_active: searchParams.get('is_active') !== null ? searchParams.get('is_active') === 'true' : undefined,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [searchInput, setSearchInput] = useState(filters.search || '');
  const pageSize = 20;
  const loadData = async (p: number, f: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members({ ...f, page: p, page_size: pageSize });
      setMembers(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(page, filters);
  }, [page, filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: val }));
      setSearchParams((prev) => { val ? prev.set('search', val) : prev.delete('search'); return prev; });
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const handleFilter = (key: keyof TeamMemberListParams, val: string) => {
    if (key === 'is_active') {
      const boolVal = val === '' ? undefined : val === 'true';
      setFilters((prev) => ({ ...prev, is_active: boolVal }));
      setSearchParams((prev) => { val ? prev.set(key, val) : prev.delete(key); return prev; });
    } else {
      setFilters((prev) => ({ ...prev, [key]: val || undefined }));
      setSearchParams((prev) => { val ? prev.set(key, val) : prev.delete(key); return prev; });
    }
    setPage(1);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'developer', avatar_url: null, is_active: true });
    setModalOpen(true);
  };
  const openEdit = (m: TeamMember) => {
    setEditItem(m);
    setForm({ name: m.name, email: m.email, role: m.role, avatar_url: m.avatar_url, is_active: m.is_active });
    setModalOpen(true);
  };
  const handleSave = async () => {
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setMembers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        showToast('Team member updated', 'success');
      } else {
        const created = await create_team_member(form);
        setMembers((prev) => [created, ...prev]);
        showToast('Team member added', 'success');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (m: TeamMember) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(m.id);
      setMembers((prev) => prev.filter((x) => x.id !== m.id));
      showToast('Team member removed', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className={`pill ${rolePillClass[v as TeamMemberRole]}`}>{String(v)}</span> },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
    { key: 'assigned_task_count', header: 'Tasks', render: (v) => v ?? 0 },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      ),
    },
  ];
  const totalPages = Math.ceil(total / pageSize);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search members..." value={searchInput} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => handleFilter('role', e.target.value)}>
          <option value="">All Roles</option>
          {TEAM_MEMBER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={(e) => handleFilter('is_active', e.target.value)}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        <DataTable data={members} columns={columns} loading={loading} emptyMessage="No team members found. Add team members to assign tasks." />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((p) => (
              <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Member' : 'Add Member'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Role *</label>
              <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberRole })}>
                {TEAM_MEMBER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Avatar URL</label>
              <input className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })} />
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input type="checkbox" checked={form.is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                Active
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}