import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_teams, create_team, update_team, delete_team, list_users } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TeamResponse, TeamCreateRequest, TeamListParams, UserResponse } from '../types';

export default function TeamsPage() {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editTeam, setEditTeam] = useState<TeamResponse | null>(null);
  const [form, setForm] = useState<TeamCreateRequest>({ name: '', lead_id: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadTeams();
    loadUsers();
  }, [filters, page]);

  const loadTeams = async () => {
    setLoading(true);
    try {
      const res = await list_teams({ ...filters, page, page_size: 20 });
      setTeams(res.items);
      setTotalPages(res.meta.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) { console.error(e); }
  };

  const openCreate = () => {
    setEditTeam(null);
    setForm({ name: '', lead_id: users[0]?.id || '' });
    setShowModal(true);
  };

  const openEdit = (t: TeamResponse) => {
    setEditTeam(t);
    setForm({ name: t.name, description: t.description, lead_id: t.lead_id });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editTeam) {
        await update_team(editTeam.id, form);
        setToast('Team updated');
      } else {
        await create_team(form);
        setToast('Team created');
      }
      setShowModal(false);
      loadTeams();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (t: TeamResponse) => {
    if (!window.confirm(`Delete team "${t.name}"?`)) return;
    try {
      await delete_team(t.id);
      setToast('Team deleted');
      loadTeams();
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<TeamResponse>[] = [
    { key: 'name', header: 'Name', render: v => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'lead', header: 'Lead', render: (_, r) => (
      <div className="user-cell">
        <div className="avatar avatar-sm">{r.lead?.first_name?.[0]}{r.lead?.last_name?.[0]}</div>
        <span>{r.lead?.full_name}</span>
      </div>
    )},
    { key: 'member_count', header: 'Members' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: '', render: (_, r) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-ghost btn-icon" onClick={() => openEdit(r)}>✏️</button>
        <button className="btn btn-ghost btn-icon" onClick={() => handleDelete(r)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-header-title">Teams</h2>
        <button className="btn btn-primary" onClick={openCreate}>+ New Team</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input className="input input-sm" placeholder="Search teams..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
      </div>
      <div className="card">
        <DataTable data={teams} columns={columns} loading={loading} onRowClick={t => navigate(`/teams/${t.id}`)} emptyMessage="No teams found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <div className="pagination-controls">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editTeam ? 'Edit Team' : 'Create Team'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Lead <span className="required">*</span></label>
                <select className="form-input" value={form.lead_id} onChange={e => setForm({ ...form, lead_id: e.target.value })}>
                  <option value="">Select Lead</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast toast-success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}