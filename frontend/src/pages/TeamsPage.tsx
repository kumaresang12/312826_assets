import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_teams, create_team, update_team, delete_team, list_users } from '../api-client';
import type { Team, TeamCreate, TeamUpdate, TeamListParams, User } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TeamsPage() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<Team[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [filters, setFilters] = useState<TeamListParams>({});
  const [form, setForm] = useState<TeamCreate>({ name: '' });
  const loadTeams = async () => {
    setLoading(true);
    try {
      const [teamsRes, usersRes] = await Promise.all([list_teams(filters), list_users({ page_size: 100 })]);
      setTeams(teamsRes.items);
      setUsers(usersRes.items);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadTeams(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    try {
      await create_team(form);
      setShowModal(false);
      setForm({ name: '' });
      setToast({ message: 'Team created', type: 'success' });
      loadTeams();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleUpdate = async () => {
    if (!editingTeam) return;
    try {
      const data: TeamUpdate = { name: form.name, description: form.description, lead_id: form.lead_id };
      await update_team(editingTeam.id, data);
      setShowModal(false);
      setEditingTeam(null);
      setToast({ message: 'Team updated', type: 'success' });
      loadTeams();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (team: Team) => {
    if (!window.confirm(`Delete team ${team.name}?`)) return;
    try {
      await delete_team(team.id);
      setToast({ message: 'Team deleted', type: 'success' });
      loadTeams();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const openEdit = (team: Team) => {
    setEditingTeam(team);
    setForm({ name: team.name, description: team.description, lead_id: team.lead_id });
    setShowModal(true);
  };
  const columns: Column<Team>[] = [
    { key: 'name', header: 'Name' },
    { key: 'lead', header: 'Lead', render: (val) => val ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div className="avatar">{(val as User).full_name.charAt(0)}</div>{(val as User).full_name}</div> : '-' },
    { key: 'member_count', header: 'Members' },
    { key: 'description', header: 'Description', render: (val) => <span style={{ color: 'var(--text-muted)' }}>{val ? String(val).substring(0, 50) + (String(val).length > 50 ? '...' : '') : '-'}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="action-btn" onClick={() => openEdit(row)}>✏️</button>
        <button className="action-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Teams</h1>
          <p className="page-subtitle">Manage your teams</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingTeam(null); setForm({ name: '' }); setShowModal(true); }}>+ New Team</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input" placeholder="Search teams..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
      </div>
      <DataTable data={teams} columns={columns} loading={loading} keyField="id" onRowClick={(team) => navigate(`/teams/${team.id}`)} />
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingTeam ? 'Edit Team' : 'Create Team'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Team Lead</label>
                <select className="form-input" value={form.lead_id || ''} onChange={e => setForm({ ...form, lead_id: e.target.value || null })}>
                  <option value="">Select lead...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingTeam ? handleUpdate : handleCreate}>{editingTeam ? 'Save' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}