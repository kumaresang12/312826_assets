import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, Role } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({
    search: '',
    role: undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20,
  });
  const [form, setForm] = useState<TeamMemberCreate>({
    name: '',
    email: '',
    role: 'fullstack_dev',
    avatar_url: null,
    capacity_hours: 40,
  });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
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
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(timer);
  };
  const handleSort = (key: keyof TeamMemberResponse) => {
    const sortKey = key as TeamMemberListParams['sort_by'];
    if (!['name', 'role', 'created_at'].includes(key as string)) return;
    setFilters(f => ({
      ...f,
      sort_by: sortKey,
      order: f.sort_by === sortKey && f.order === 'asc' ? 'desc' : 'asc',
    }));
  };
  const handleCreate = async () => {
    try {
      await create_team_member(form);
      setShowModal(false);
      setForm({ name: '', email: '', role: 'fullstack_dev', avatar_url: null, capacity_hours: 40 });
      setToast('Team member added successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleEdit = async () => {
    if (!editingMember) return;
    try {
      await update_team_member(editingMember.id, editForm);
      setEditingMember(null);
      setToast('Team member updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    try {
      await delete_team_member(id);
      setToast('Team member deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setEditForm({
      name: member.name,
      email: member.email,
      role: member.role,
      avatar_url: member.avatar_url,
      capacity_hours: member.capacity_hours,
    });
  };
  const getRolePill = (role: Role) => {
    const colors: Record<Role, string> = {
      architect: 'pill-purple', senior_dev: 'pill-blue', fullstack_dev: 'pill-teal', qa: 'pill-orange', devops: 'pill-gray'
    };
    return <span className={`pill ${colors[role]}`}>{role.replace('_', ' ')}</span>;
  };
  const getAvatar = (member: TeamMemberResponse) => {
    if (member.avatar_url) {
      return <div className="avatar"><img src={member.avatar_url} alt={member.name} /></div>;
    }
    const initials = member.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    return <div className="avatar">{initials}</div>;
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', sortable: true, render: (_, row) => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {getAvatar(row)}
        <span>{row.name}</span>
      </div>
    )},
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', sortable: true, render: (_, row) => getRolePill(row.role) },
    { key: 'capacity_hours', header: 'Capacity', render: (v) => `${v}h/week` },
    { key: 'assigned_tasks_count', header: 'Tasks' },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Member</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search by name or email..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={(e) => setFilters(f => ({ ...f, role: e.target.value as Role || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable data={members} columns={columns} loading={loading} onSort={handleSort} sortBy={filters.sort_by as keyof TeamMemberResponse} sortOrder={filters.order} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Team Member</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input className="form-input" value={form.avatar_url || ''} onChange={(e) => setForm({ ...form, avatar_url: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity (hours/week)</label>
                <input type="number" className="form-input" min={1} max={40} value={form.capacity_hours || 40} onChange={(e) => setForm({ ...form, capacity_hours: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.name || !form.email}>Add</button>
            </div>
          </div>
        </div>
      )}
      {editingMember && (
        <div className="modal-overlay" onClick={() => setEditingMember(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="btn btn-icon" onClick={() => setEditingMember(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={(e) => setEditForm({ ...editForm, role: e.target.value as Role })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input className="form-input" value={editForm.avatar_url || ''} onChange={(e) => setEditForm({ ...editForm, avatar_url: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity (hours/week)</label>
                <input type="number" className="form-input" min={1} max={40} value={editForm.capacity_hours || ''} onChange={(e) => setEditForm({ ...editForm, capacity_hours: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingMember(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}