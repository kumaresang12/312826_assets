import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMember, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TeamMember | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '', email: '', role: 'mid_dev', fte_allocation: 1.0, is_active: true, skills: ''
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TeamMemberListParams) => {
    try {
      setLoading(true);
      const res = await list_team_members({ ...params, page, page_size: 20 });
      setMembers(res.items);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  };

  const handleCreate = async () => {
    try {
      await create_team_member(form);
      setShowModal(false);
      setToast('Team member created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: TeamMemberUpdate = { ...form };
      await update_team_member(editItem.id, updateData);
      setEditItem(null);
      setShowModal(false);
      setToast('Team member updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setToast('Team member deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleToggleActive = async (member: TeamMember) => {
    try {
      await update_team_member(member.id, { is_active: !member.is_active });
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'mid_dev', fte_allocation: 1.0, is_active: true, skills: '' });
    setShowModal(true);
  };

  const openEdit = (member: TeamMember) => {
    setEditItem(member);
    setForm({
      name: member.name, email: member.email, role: member.role,
      fte_allocation: member.fte_allocation, is_active: member.is_active, skills: member.skills || ''
    });
    setShowModal(true);
  };

  const roleColors: Record<string, string> = {
    architect: 'pill-purple', senior_dev: 'pill-blue', mid_dev: 'pill-green',
    junior_dev: 'pill-teal', qa_engineer: 'pill-orange', mentor: 'pill-pink'
  };

  const columns: Column<TeamMember>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill ${roleColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'fte_allocation', header: 'FTE', render: v => `${((v as number) * 100).toFixed(0)}%` },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <span className="active-indicator" style={{ cursor: 'pointer' }} onClick={e => { e.stopPropagation(); handleToggleActive(row); }}>
        {v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}
      </span>
    )},
    { key: 'skills', header: 'Skills', render: v => v || '-' }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, role: e.target.value as Role || undefined })); setPage(1); }}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" onChange={e => { setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true' })); setPage(1); }}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<TeamMember>
            data={members}
            columns={columns}
            actions={row => (
              <>
                <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Team Member' : 'New Team Member'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as Role }))}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">FTE Allocation (0.1 - 1.0)</label>
                <input type="number" className="form-input" min={0.1} max={1.0} step={0.1} value={form.fte_allocation} onChange={e => setForm(f => ({ ...f, fte_allocation: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
                  Active
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <textarea className="form-textarea" value={form.skills || ''} onChange={e => setForm(f => ({ ...f, skills: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}