import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_team_members, create_team_member, update_team_member, delete_team_member, get_team_stats } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamStats } from '../types';
import { ROLE_OPTIONS, PROFICIENCY_OPTIONS } from '../types';
export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [stats, setStats] = useState<TeamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ page: 1, page_size: 20 });
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'developer', proficiency_level: 'beginner', training_hours_completed: 0, notes: '' });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const [membersData, statsData] = await Promise.all([list_team_members(params), get_team_stats()]);
      setMembers(membersData.items);
      setTotal(membersData.total);
      setPage(membersData.page);
      setTotalPages(membersData.total_pages);
      setStats(statsData);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadData(filters); }, [filters, loadData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value, page: 1 })); }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof TeamMemberListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handleCreate = async () => {
    try {
      await create_team_member(form);
      setShowModal(false);
      setForm({ name: '', email: '', role: 'developer', proficiency_level: 'beginner', training_hours_completed: 0, notes: '' });
      loadData(filters);
      setToast('Team member added successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editingMember) return;
    try {
      await update_team_member(editingMember.id, editForm);
      setEditingMember(null);
      loadData(filters);
      setToast('Team member updated successfully');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team member?')) return;
    try { await delete_team_member(id); loadData(filters); setToast('Team member deleted'); } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setEditForm({ name: member.name, email: member.email, role: member.role, proficiency_level: member.proficiency_level, training_hours_completed: member.training_hours_completed, notes: member.notes || '' });
  };
  const progressClass = (pct: number) => { if (pct >= 80) return 'progress-green'; if (pct >= 50) return 'progress-yellow'; return 'progress-red'; };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'proficiency_level', header: 'Proficiency', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'training_hours_completed', header: 'Training Hours', render: v => `${Number(v).toFixed(1)}h` },
    { key: 'training_progress_percent', header: 'Progress', render: v => (
      <div style={{ minWidth: 80 }}>
        <div className="progress-bar"><div className={`progress-fill ${progressClass(Number(v))}`} style={{ width: `${Math.min(Number(v), 100)}%` }} /></div>
        <span style={{ fontSize: '0.75rem' }}>{Number(v).toFixed(0)}%</span>
      </div>
    )},
    { key: 'assigned_routes_count', header: 'Routes' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Member</button>
      </div>
      {stats && (
        <div className="stats-grid">
          <div className="card"><div className="stat-label">Total Members</div><div className="stat-value">{stats.total_members}</div></div>
          <div className="card"><div className="stat-label">At Target Proficiency</div><div className="stat-value" style={{ color: 'var(--success)' }}>{stats.members_at_target_proficiency}</div></div>
          <div className="card"><div className="stat-label">Avg Training Hours</div><div className="stat-value">{stats.avg_training_hours.toFixed(1)}h</div></div>
          <div className="card"><div className="stat-label">Target Hours</div><div className="stat-value">{stats.target_training_hours}h</div></div>
        </div>
      )}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search members..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => handleFilterChange('role', e.target.value)}>
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className="filter-select" value={filters.proficiency_level || ''} onChange={e => handleFilterChange('proficiency_level', e.target.value)}>
          <option value="">All Proficiency</option>
          {PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable data={members} columns={columns} keyField="id" onRowClick={row => navigate(`/team/${row.id}`)} />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Team Member</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role <span className="required">*</span></label>
                <select className="form-select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as typeof form.role })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Proficiency Level</label>
                <select className="form-select" value={form.proficiency_level} onChange={e => setForm({ ...form, proficiency_level: e.target.value as typeof form.proficiency_level })}>
                  {PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Training Hours Completed</label>
                <input type="number" className="form-input" value={form.training_hours_completed || 0} onChange={e => setForm({ ...form, training_hours_completed: Number(e.target.value) })} min={0} step={0.5} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.name || !form.email}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editingMember && (
        <div className="modal-overlay" onClick={() => setEditingMember(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team Member</h2>
              <button className="icon-btn" onClick={() => setEditingMember(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={editForm.role || ''} onChange={e => setEditForm({ ...editForm, role: e.target.value as TeamMemberUpdate['role'] })}>
                  {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Proficiency Level</label>
                <select className="form-select" value={editForm.proficiency_level || ''} onChange={e => setEditForm({ ...editForm, proficiency_level: e.target.value as TeamMemberUpdate['proficiency_level'] })}>
                  {PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Training Hours Completed</label>
                <input type="number" className="form-input" value={editForm.training_hours_completed || 0} onChange={e => setEditForm({ ...editForm, training_hours_completed: Number(e.target.value) })} min={0} step={0.5} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditingMember(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}