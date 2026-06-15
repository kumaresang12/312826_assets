import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_team_members, create_team_member, update_team_member, delete_team_member } from '../api-client';
import type { TeamMemberResponse, TeamMemberCreateRequest } from '../types';
import { ROLE_OPTIONS, SKILL_LEVEL_OPTIONS } from '../types';

const skillColors: Record<string, string> = { beginner: 'badge-gray', intermediate: 'badge-blue', advanced: 'badge-purple', expert: 'badge-gold' };

function TeamMembersPage() {
  const [data, setData] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TeamMemberResponse | null>(null);
  const [form, setForm] = useState<TeamMemberCreateRequest>({ name: '', email: '', role: 'developer', react_skill_level: 'beginner', angular_skill_level: 'intermediate' });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await get_team_members({ search: search || undefined, role: roleFilter || undefined, react_skill_level: skillFilter || undefined, page });
      setData(res.items);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, roleFilter, skillFilter, page]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_team_member(editItem.id, form);
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Team member updated');
      } else {
        const created = await create_team_member(form);
        setData([...data, created]);
        setToast('Team member created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ name: '', email: '', role: 'developer', react_skill_level: 'beginner', angular_skill_level: 'intermediate' });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: TeamMemberResponse) => {
    if (!window.confirm(`Remove "${item.name}"?`)) return;
    try {
      await delete_team_member(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Team member removed');
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: TeamMemberResponse) => {
    setEditItem(item);
    setForm({ name: item.name, email: item.email, role: item.role, team: item.team, react_skill_level: item.react_skill_level, angular_skill_level: item.angular_skill_level });
    setModalOpen(true);
  };

  const columns: Column<TeamMemberResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (v) => <span className="badge badge-blue">{String(v).replace('_', ' ')}</span> },
    { key: 'team', header: 'Team', render: (v) => v || '-' },
    { key: 'react_skill_level', header: 'React Skill', render: (v) => <span className={`badge ${skillColors[v as string]}`}>{v as string}</span> },
    { key: 'training_progress_percent', header: 'Training', render: (v) => <><div className="progress-bar" style={{ width: 60 }}><div className="progress-bar-fill" style={{ width: `${v}%` }} /></div><span style={{ marginLeft: 8 }}>{v}%</span></> },
    { key: 'assigned_tasks_count', header: 'Tasks' },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Team Members</h1><p className="page-subtitle">Manage migration team</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', email: '', role: 'developer', react_skill_level: 'beginner', angular_skill_level: 'intermediate' }); setModalOpen(true); }}>+ Add Member</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group input-search">
          <span className="input-search-icon">🔍</span>
          <input className="input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Role</label>
          <select className="input" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            <option value="">All</option>
            {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">React Skill</label>
          <select className="input" value={skillFilter} onChange={e => setSkillFilter(e.target.value)}>
            <option value="">All</option>
            {SKILL_LEVEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={data} columns={columns} actions={(row) => (
        <>
          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
        </>
      )} />
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Team Member' : 'Add Team Member'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name<span className="required">*</span></label>
                  <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email<span className="required">*</span></label>
                  <input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Role<span className="required">*</span></label>
                  <select className="form-input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as typeof form.role })}>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Team</label>
                  <input className="form-input" value={form.team || ''} onChange={e => setForm({ ...form, team: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">React Skill Level</label>
                  <select className="form-input" value={form.react_skill_level} onChange={e => setForm({ ...form, react_skill_level: e.target.value as typeof form.react_skill_level })}>
                    {SKILL_LEVEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Angular Skill Level</label>
                  <select className="form-input" value={form.angular_skill_level} onChange={e => setForm({ ...form, angular_skill_level: e.target.value as typeof form.angular_skill_level })}>
                    {SKILL_LEVEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default TeamMembersPage;