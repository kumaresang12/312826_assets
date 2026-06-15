import { useState, useEffect } from 'react';
import { list_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreateRequest, TeamMemberUpdateRequest, TeamRole } from '../types';
import { TEAM_ROLE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', role: '' as TeamRole | '' });
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreateRequest>({ name: '', email: '', role: 'migration_engineer', react_proficiency: 3, angular_proficiency: 3, availability_percent: 100 });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_team_members({ search: filters.search || undefined, role: filters.role || undefined });
      setMembers(data.items || []);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [filters.role]);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => loadData(), 300));
    return () => { if (debounce) clearTimeout(debounce); };
  }, [filters.search]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      const created = await create_team_member(form);
      setMembers([...members, created]);
      setShowModal(false);
      setForm({ name: '', email: '', role: 'migration_engineer', react_proficiency: 3, angular_proficiency: 3, availability_percent: 100 });
      setToast('Team member created');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editing) return;
    try {
      const updateData: TeamMemberUpdateRequest = { name: form.name, role: form.role, react_proficiency: form.react_proficiency, angular_proficiency: form.angular_proficiency, availability_percent: form.availability_percent, notes: form.notes };
      const updated = await update_team_member(editing.id, updateData);
      setMembers(members.map(m => m.id === updated.id ? updated : m));
      setEditing(null);
      setShowModal(false);
      setToast('Team member updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this team member?')) return;
    try {
      await delete_team_member(id);
      setMembers(members.filter(m => m.id !== id));
      setToast('Team member deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (member: TeamMemberResponse) => {
    setEditing(member);
    setForm({ name: member.name, email: member.email, role: member.role, react_proficiency: member.react_proficiency, angular_proficiency: member.angular_proficiency, availability_percent: member.availability_percent, notes: member.notes });
    setShowModal(true);
  };
  const getProficiencyClass = (val: number) => val <= 2 ? 'low' : val <= 3 ? 'medium' : 'high';
  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name', render: v => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: v => <span className="pill purple">{String(v).replace(/_/g, ' ')}</span> },
    { key: 'react_proficiency', header: 'React', render: v => <span className={`proficiency-badge ${getProficiencyClass(Number(v))}`}>{String(v)}</span> },
    { key: 'angular_proficiency', header: 'Angular', render: v => <span className={`proficiency-badge ${getProficiencyClass(Number(v))}`}>{String(v)}</span> },
    { key: 'availability_percent', header: 'Availability', render: v => `${v}%` },
    { key: 'assigned_component_count', header: 'Assigned' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'green' : 'gray'}`}>{v ? 'Active' : 'Inactive'}</span> },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Team Members</h1><p className="page-subtitle">{members.length} team members</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setForm({ name: '', email: '', role: 'migration_engineer', react_proficiency: 3, angular_proficiency: 3, availability_percent: 100 }); setShowModal(true); }}>+ Add Team Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search by name..." value={filters.search} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="select" value={filters.role} onChange={e => setFilters({ ...filters, role: e.target.value as TeamRole | '' })}>
            <option value="">All Roles</option>
            {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={members} columns={columns} loading={loading} emptyMessage="No team members found." actions={row => (
        <>
          <button className="action-btn edit" onClick={() => openEdit(row)}>✏️</button>
          <button className="action-btn delete" onClick={() => handleDelete(row.id)}>🗑️</button>
        </>
      )} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editing ? 'Edit Team Member' : 'Add Team Member'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} disabled={!!editing} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Role</label>
                <select className="form-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as TeamRole })}>
                  {TEAM_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">React Proficiency (1-5)</label>
                  <input type="number" className="form-input" min={1} max={5} value={form.react_proficiency} onChange={e => setForm({ ...form, react_proficiency: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Angular Proficiency (1-5)</label>
                  <input type="number" className="form-input" min={1} max={5} value={form.angular_proficiency} onChange={e => setForm({ ...form, angular_proficiency: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Availability (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={form.availability_percent} onChange={e => setForm({ ...form, availability_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editing ? handleUpdate : handleCreate}>{editing ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}