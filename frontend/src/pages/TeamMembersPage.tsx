import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamMemberRole } from '../types';
import { TEAM_MEMBER_ROLE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const TeamMembersPage: React.FC = () => {
  const navigate = useNavigate();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'mid_engineer', allocation_percentage: 100 });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { loadData(); }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_team_members({ ...filters, page, page_size: 20 });
      setMembers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => { setFilters((f) => ({ ...f, search: value || undefined })); setPage(1); }, 300));
  };
  const handleFilterChange = (key: keyof TeamMemberListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const formatRole = (role: TeamMemberRole) => role.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'mid_engineer', allocation_percentage: 100 });
    setModalOpen(true);
  };
  const openEdit = (item: TeamMemberResponse) => {
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, allocation_percentage: item.allocation_percentage, skills: item.skills, avatar_url: item.avatar_url });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form as TeamMemberUpdate);
        setMembers((list) => list.map((m) => (m.id === updated.id ? updated : m)));
        showToast('Team member updated');
      } else {
        const created = await create_team_member(form);
        setMembers((list) => [...list, created]);
        showToast('Team member added');
      }
      setModalOpen(false);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers((list) => list.filter((m) => m.id !== id));
      showToast('Team member removed');
    } catch (e) {
      showToast((e as Error).message);
    }
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className="pill pill-blue">{formatRole(v as TeamMemberRole)}</span> },
    { key: 'allocation_percentage', header: 'Allocation', render: (v) => `${v}%` },
    { key: 'assigned_components_count', header: 'Components', render: (v) => String(v) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label>Role</label>
          <select className="filter-select" onChange={(e) => handleFilterChange('role', e.target.value)}>
            <option value="">All</option>
            {TEAM_MEMBER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{formatRole(r)}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading team members...</div>
        ) : members.length === 0 ? (
          <div className="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            <p>No team members found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Add your first team member</button>
          </div>
        ) : (
          <>
            <DataTable data={members} columns={columns} keyField="id" onRowClick={(row) => navigate(`/team/${row.id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {members.length} of {total} team members</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name <span className="required">*</span></label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Role <span className="required">*</span></label>
                  <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as TeamMemberRole })}>
                    {TEAM_MEMBER_ROLE_OPTIONS.map((r) => <option key={r} value={r}>{formatRole(r)}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Allocation (%) <span className="required">*</span></label>
                  <input type="number" className="form-input" min="0" max="100" value={form.allocation_percentage} onChange={(e) => setForm({ ...form, allocation_percentage: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label>Skills</label>
                <textarea className="form-textarea" value={form.skills || ''} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="e.g., React, TypeScript, Angular" />
              </div>
              <div className="form-group">
                <label>Avatar URL</label>
                <input type="text" className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.email}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default TeamMembersPage;