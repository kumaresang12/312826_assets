import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_teams, create_team, update_team, delete_team, list_users } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TeamResponse, TeamCreateRequest, UserResponse } from '../types';
export default function TeamsPage() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editTeam, setEditTeam] = useState<TeamResponse | null>(null);
  const [form, setForm] = useState<TeamCreateRequest>({ name: '', description: '', lead_id: null });
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTeams = async () => {
    setLoading(true);
    try {
      const data = await list_teams({ search: search || undefined });
      setTeams(data.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadUsers = async () => {
    try {
      const data = await list_users({ page_size: 100 });
      setUsers(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadTeams();
    loadUsers();
  }, []);
  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => { loadTeams(); }, 300);
    setDebounce(timeout);
    return () => clearTimeout(timeout);
  }, [search]);
  const handleCreate = async () => {
    try {
      await create_team(form);
      setShowModal(false);
      setForm({ name: '', description: '', lead_id: null });
      setToast('Team created');
      loadTeams();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editTeam) return;
    try {
      await update_team(editTeam.id, form);
      setEditTeam(null);
      setShowModal(false);
      setToast('Team updated');
      loadTeams();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (team: TeamResponse) => {
    if (!window.confirm(`Delete team ${team.name}?`)) return;
    try {
      await delete_team(team.id);
      setToast('Team deleted');
      loadTeams();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (team: TeamResponse) => {
    setEditTeam(team);
    setForm({ name: team.name, description: team.description, lead_id: team.lead_id });
    setShowModal(true);
  };
  const columns: Column<TeamResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'lead_name', header: 'Lead', render: (v) => v || '—' },
    { key: 'member_count', header: 'Members' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn danger" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Teams</h1>
          <p className="page-subtitle">Manage teams</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditTeam(null); setForm({ name: '', description: '', lead_id: null }); setShowModal(true); }}>
          + Create Team
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group search-input">
          <span className="search-icon">🔍</span>
          <input type="text" className="input" placeholder="Search teams..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>
      <div className="card">
        <DataTable data={teams} columns={columns} loading={loading} onRowClick={(row) => navigate(`/teams/${row.id}/members`)} emptyMessage="No teams found" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editTeam ? 'Edit Team' : 'Create Team'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="input form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Team Lead</label>
                <select className="input form-input" value={form.lead_id || ''} onChange={(e) => setForm({ ...form, lead_id: e.target.value || null })}>
                  <option value="">Select lead...</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editTeam ? handleUpdate : handleCreate}>
                {editTeam ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}