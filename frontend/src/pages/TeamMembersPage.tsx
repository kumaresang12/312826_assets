import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'engineer', react_experience: false });
  const [filters, setFilters] = useState<TeamMemberListParams>({ sort_by: 'name', order: 'asc' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TeamMemberListParams, pg = 1) => {
    setLoading(true);
    try {
      const res = await list_team_members({ ...params, page: pg, page_size: 20 });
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
    loadData(filters, page);
  }, [filters, page]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof TeamMemberListParams, value: string) => {
    if (key === 'react_experience') {
      setFilters(f => ({ ...f, react_experience: value === '' ? undefined : value === 'true' }));
    } else {
      setFilters(f => ({ ...f, [key]: value || undefined }));
    }
    setPage(1);
  };

  const handleSort = (key: keyof TeamMemberResponse) => {
    if (['name', 'created_at'].includes(String(key))) {
      setFilters(f => ({
        ...f,
        sort_by: key as TeamMemberListParams['sort_by'],
        order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
      }));
    }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', email: '', role: 'engineer', react_experience: false });
    setModalOpen(true);
  };

  const openEdit = (item: TeamMemberResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      email: item.email,
      role: item.role,
      react_experience: item.react_experience,
      start_date: item.start_date,
      end_date: item.end_date,
      skills: item.skills
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: TeamMemberUpdate = form;
        await update_team_member(editItem.id, updateData);
        setToast('Team member updated');
      } else {
        await create_team_member(form);
        setToast('Team member created');
      }
      setModalOpen(false);
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setToast('Team member deleted');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const roleClass = (r: string) => {
    const map: Record<string, string> = { engineer: 'blue', contractor: 'purple', consultant: 'teal', lead: 'indigo' };
    return `pill pill-${map[r] || 'gray'}`;
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (_, row) => <span className={roleClass(row.role)}>{row.role}</span> },
    { key: 'react_experience', header: 'React Exp.', render: v => v ? <span className="badge badge-success">✓</span> : <span className="badge badge-gray">✗</span> },
    { key: 'assigned_components_count', header: 'Assigned' },
    { key: 'completed_story_points', header: 'Completed SP' },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/team/${row.id}`)}>👁</button>
          <button className="icon-btn" onClick={() => openEdit(row)}>✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => handleFilterChange('role', e.target.value)}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.react_experience === undefined ? '' : String(filters.react_experience)} onChange={e => handleFilterChange('react_experience', e.target.value)}>
          <option value="">All Experience</option>
          <option value="true">Has React Exp.</option>
          <option value="false">No React Exp.</option>
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : members.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <p>No team members found</p>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Team Member</button>
        </div>
      ) : (
        <>
          <div className="card">
            <DataTable data={members} columns={columns} onSort={handleSort} sortBy={filters.sort_by as keyof TeamMemberResponse} sortOrder={filters.order} />
          </div>
          <div className="pagination">
            <button className="page-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              return <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>;
            })}
            <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</span>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.react_experience || false} onChange={e => setForm(f => ({ ...f, react_experience: e.target.checked }))} />
                  <span>Has React Experience</span>
                </label>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input className="form-input" type="date" value={form.start_date || ''} onChange={e => setForm(f => ({ ...f, start_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input className="form-input" type="date" value={form.end_date || ''} onChange={e => setForm(f => ({ ...f, end_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Skills</label>
                <textarea className="form-textarea" value={form.skills || ''} onChange={e => setForm(f => ({ ...f, skills: e.target.value }))} placeholder="e.g., TypeScript, Redux, Testing" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}