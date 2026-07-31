import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'mid_developer', is_active: true });
  const [toast, setToast] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try { const res = await list_team_members(filters); setMembers(res.items); setTotal(res.total); setPage(res.page); } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => { setFilters({ ...filters, search: value || undefined, page: 1 }); }, 300));
  };
  const handleCreate = async () => {
    try { await create_team_member(form); setShowModal(false); setForm({ name: '', email: '', role: 'mid_developer', is_active: true }); loadData(); setToast('Team member created'); } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editing) return;
    const data: TeamMemberUpdate = { name: form.name, email: form.email, role: form.role, is_active: form.is_active };
    try { await update_team_member(editing.id, data); setShowModal(false); setEditing(null); loadData(); setToast('Team member updated'); } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try { await delete_team_member(id); loadData(); setToast('Team member deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const handleToggleActive = async (member: TeamMemberResponse) => {
    setToggling(member.id);
    try { await update_team_member(member.id, { is_active: !member.is_active }); loadData(); setToast(`${member.name} ${!member.is_active ? 'activated' : 'deactivated'}`); } catch (e) { setToast((e as Error).message); }
    finally { setToggling(null); }
  };
  const openEdit = (m: TeamMemberResponse) => {
    setEditing(m);
    setForm({ name: m.name, email: m.email, role: m.role, is_active: m.is_active });
    setShowModal(true);
  };
  const openCreate = () => { setEditing(null); setForm({ name: '', email: '', role: 'mid_developer', is_active: true }); setShowModal(true); };
  const getRolePill = (r: TeamRole) => {
    const map: Record<TeamRole, string> = { senior_developer: 'pill-purple', mid_developer: 'pill-blue', junior_developer: 'pill-teal', qa_engineer: 'pill-green', devops_engineer: 'pill-orange', product_owner: 'pill-indigo' };
    const labels: Record<TeamRole, string> = { senior_developer: 'Senior Dev', mid_developer: 'Mid Dev', junior_developer: 'Junior Dev', qa_engineer: 'QA Engineer', devops_engineer: 'DevOps', product_owner: 'Product Owner' };
    return <span className={`pill ${map[r]}`}>{labels[r]}</span>;
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => getRolePill(v as TeamRole) },
    { key: 'is_active', header: 'Status', render: (v, row) => (
      <button className="action-btn" onClick={() => handleToggleActive(row)} disabled={toggling === row.id} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
        <span className={`status-dot ${v ? 'active' : 'inactive'}`}></span>
        <span style={{ fontSize: '0.75rem' }}>{v ? 'Active' : 'Inactive'}</span>
      </button>
    )},
  ];
  const totalPages = Math.ceil(total / 20);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="filter-select" onChange={(e) => setFilters({ ...filters, role: e.target.value as TeamRole || undefined, page: 1 })} value={filters.role || ''}>
            <option value="">All</option>
            {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={members} columns={columns} actions={(row) => (
            <div className="actions">
              <button className="action-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </div>
          )} />
          {totalPages > 1 && (
            <div className="pagination">
              <button onClick={() => setFilters({ ...filters, page: page - 1 })} disabled={page <= 1}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button onClick={() => setFilters({ ...filters, page: page + 1 })} disabled={page >= totalPages}>Next</button>
            </div>
          )}
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamRole })}>
                  {TEAM_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active ?? true} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  <span>Active</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}