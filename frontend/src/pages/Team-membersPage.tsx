import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreate, TeamMemberUpdate, TeamMemberListParams, TeamRole, Availability } from '../types';
import { TEAM_ROLE_OPTIONS, AVAILABILITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const roleLabels: Record<TeamRole, string> = { program_manager: 'Program Manager', tech_lead: 'Tech Lead', frontend_developer: 'Frontend Developer', qa_engineer: 'QA Engineer', devops_engineer: 'DevOps Engineer', business_analyst: 'Business Analyst' };
const availabilityColors: Record<Availability, string> = { available: 'pill-green', partially_available: 'pill-yellow', unavailable: 'pill-red' };
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [filters, setFilters] = useState<TeamMemberListParams>({});
  const [createForm, setCreateForm] = useState<TeamMemberCreate>({ name: '', email: '', role: 'frontend_developer' });
  const [editForm, setEditForm] = useState<TeamMemberUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadMembers = async (params: TeamMemberListParams) => {
    setLoading(true);
    try {
      const res = await list_team_members(params);
      setMembers(res.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadMembers(filters); }, [filters]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined })), 300));
  };
  const handleCreate = async () => {
    try {
      await create_team_member(createForm);
      showToast('Team member created');
      setShowCreate(false);
      setCreateForm({ name: '', email: '', role: 'frontend_developer' });
      loadMembers(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleEdit = async () => {
    if (!editItem) return;
    try {
      await update_team_member(editItem.id, editForm);
      showToast('Team member updated');
      setEditItem(null);
      loadMembers(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      showToast('Team member deleted');
      loadMembers(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (m: TeamMemberResponse) => {
    setEditItem(m);
    setEditForm({ name: m.name, email: m.email, role: m.role, allocation: m.allocation, availability: m.availability, skills: m.skills || '' });
  };
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (_, r) => roleLabels[r.role] },
    { key: 'allocation', header: 'Allocation', render: (_, r) => `${r.allocation}%` },
    { key: 'availability', header: 'Availability', render: (_, r) => <span className={`pill ${availabilityColors[r.availability]}`}>{r.availability.replace('_', ' ')}</span> },
    { key: 'assigned_task_count', header: 'Tasks' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Member</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search..." onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.role || ''} onChange={e => setFilters(f => ({ ...f, role: (e.target.value as TeamRole) || undefined }))}>
          <option value="">All Roles</option>
          {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}
        </select>
        <select className="filter-select" value={filters.availability || ''} onChange={e => setFilters(f => ({ ...f, availability: (e.target.value as Availability) || undefined }))}>
          <option value="">All Availability</option>
          {AVAILABILITY_OPTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={members} columns={columns} actions={m => (
            <div className="actions">
              <button className="btn-icon" onClick={() => openEdit(m)}>✏️</button>
              <button className="btn-icon danger" onClick={() => handleDelete(m.id)}>🗑️</button>
            </div>
          )} />
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Add Team Member</span><button className="btn-icon" onClick={() => setShowCreate(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={createForm.role} onChange={e => setCreateForm({ ...createForm, role: e.target.value as TeamRole })}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Allocation (%)</label><input type="number" min="0" max="100" className="form-input" value={createForm.allocation ?? 100} onChange={e => setCreateForm({ ...createForm, allocation: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label">Skills</label><textarea className="form-textarea" value={createForm.skills || ''} onChange={e => setCreateForm({ ...createForm, skills: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Team Member</span><button className="btn-icon" onClick={() => setEditItem(null)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Role</label><select className="form-select" value={editForm.role || ''} onChange={e => setEditForm({ ...editForm, role: e.target.value as TeamRole })}>{TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{roleLabels[r]}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Allocation (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.allocation ?? ''} onChange={e => setEditForm({ ...editForm, allocation: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="form-label required">Availability</label><select className="form-select" value={editForm.availability || ''} onChange={e => setEditForm({ ...editForm, availability: e.target.value as Availability })}>{AVAILABILITY_OPTIONS.map(a => <option key={a} value={a}>{a.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Skills</label><textarea className="form-textarea" value={editForm.skills || ''} onChange={e => setEditForm({ ...editForm, skills: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}