import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams } from '../types';
import { TEAM_ROLE_OPTIONS, AVAILABILITY_OPTIONS, PROFICIENCY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const roleColors: Record<string, string> = { react_developer: 'pill-blue', angular_developer: 'pill-orange', tech_lead: 'pill-purple', qa_engineer: 'pill-teal', consultant: 'pill-gray' };
const availColors: Record<string, string> = { available: 'pill-green', partially_allocated: 'pill-yellow', fully_allocated: 'pill-red' };
const profColors: Record<string, string> = { none: 'pill-gray', beginner: 'pill-yellow', intermediate: 'pill-blue', advanced: 'pill-teal', expert: 'pill-green' };

export default function TeamMembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', role: undefined, availability: undefined, sort_by: 'name', order: 'asc', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'react_developer', fte_allocation: 1, react_proficiency: 'none', training_hours_completed: 0 });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(params);
      setMembers(res.items);
      setTotal(res.total);
    } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(filters); }, [filters.role, filters.availability, filters.sort_by, filters.order, filters.page]);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };

  useEffect(() => { if (filters.search !== undefined) loadData(filters); }, [filters.search]);

  const handleSort = (key: keyof TeamMemberResponse) => {
    const sortMap: Record<string, TeamMemberListParams['sort_by']> = { name: 'name', fte_allocation: 'fte_allocation' };
    if (sortMap[key as string]) {
      setFilters(f => ({ ...f, sort_by: sortMap[key as string], order: f.sort_by === sortMap[key as string] && f.order === 'asc' ? 'desc' : 'asc' }));
    }
  };

  const handleCreate = async () => {
    try {
      await create_team_member(form);
      setShowModal(false);
      setForm({ name: '', email: '', role: 'react_developer', fte_allocation: 1, react_proficiency: 'none', training_hours_completed: 0 });
      loadData(filters);
      setToast('Team member created');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleUpdate = async () => {
    if (!editingMember) return;
    try {
      await update_team_member(editingMember.id, editForm);
      setEditingMember(null);
      loadData(filters);
      setToast('Team member updated');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      loadData(filters);
      setToast('Team member deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (member: TeamMemberResponse) => {
    setEditingMember(member);
    setEditForm({
      name: member.name,
      email: member.email,
      role: member.role,
      fte_allocation: member.fte_allocation,
      availability: member.availability,
      react_proficiency: member.react_proficiency,
      training_hours_completed: member.training_hours_completed,
      notes: member.notes ?? undefined,
    });
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className={`pill ${roleColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'fte_allocation', header: 'FTE', sortable: true, render: v => `${(Number(v) * 100).toFixed(0)}%` },
    { key: 'availability', header: 'Availability', render: v => <span className={`pill ${availColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'react_proficiency', header: 'React Skill', render: v => <span className={`pill ${profColors[v as string]}`}>{String(v)}</span> },
    { key: 'training_hours_completed', header: 'Training (h)' },
    { key: 'assigned_modules_count', header: 'Modules' },
  ];

  const totalPages = Math.ceil(total / (filters.page_size || 20));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Member</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: e.target.value as TeamMemberListParams['role'] || undefined, page: 1 }))}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.availability || ''} onChange={e => setFilters(f => ({ ...f, availability: e.target.value as TeamMemberListParams['availability'] || undefined, page: 1 }))}>
          <option value="">All Availability</option>
          {AVAILABILITY_OPTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <div className="empty-state"><p>{error}</p></div> : members.length === 0 ? (
          <div className="empty-state"><div className="empty-state-icon">👥</div><div className="empty-state-title">No team members found</div><button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Member</button></div>
        ) : (
          <>
            <DataTable data={members} columns={columns} onSort={handleSort} sortKey={filters.sort_by as keyof TeamMemberResponse} sortOrder={filters.order} actions={row => (
              <>
                <button className="btn-icon" onClick={() => navigate(`/team/${row.id}`)}>👁</button>
                <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>←</button>
              <span className="pagination-info">Page {filters.page} of {totalPages}</span>
              <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>→</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Team Member</span><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as TeamMemberCreate['role'] }))}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">FTE Allocation (0-1)</label><input type="number" className="form-input" min={0} max={1} step={0.1} value={form.fte_allocation || 1} onChange={e => setForm(f => ({ ...f, fte_allocation: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">React Proficiency</label><select className="form-input" value={form.react_proficiency || 'none'} onChange={e => setForm(f => ({ ...f, react_proficiency: e.target.value as TeamMemberCreate['react_proficiency'] }))}>{PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Training Hours</label><input type="number" className="form-input" min={0} value={form.training_hours_completed || 0} onChange={e => setForm(f => ({ ...f, training_hours_completed: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editingMember && (
        <div className="modal-overlay" onClick={() => setEditingMember(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Team Member</span><button className="btn-icon" onClick={() => setEditingMember(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Role</label><select className="form-input" value={editForm.role || ''} onChange={e => setEditForm(f => ({ ...f, role: e.target.value as TeamMemberUpdate['role'] }))}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">FTE Allocation</label><input type="number" className="form-input" min={0} max={1} step={0.1} value={editForm.fte_allocation || 1} onChange={e => setEditForm(f => ({ ...f, fte_allocation: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Availability</label><select className="form-input" value={editForm.availability || ''} onChange={e => setEditForm(f => ({ ...f, availability: e.target.value as TeamMemberUpdate['availability'] }))}>{AVAILABILITY_OPTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">React Proficiency</label><select className="form-input" value={editForm.react_proficiency || ''} onChange={e => setEditForm(f => ({ ...f, react_proficiency: e.target.value as TeamMemberUpdate['react_proficiency'] }))}>{PROFICIENCY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Training Hours</label><input type="number" className="form-input" min={0} value={editForm.training_hours_completed || 0} onChange={e => setEditForm(f => ({ ...f, training_hours_completed: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditingMember(null)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}