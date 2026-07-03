import { useState, useEffect } from 'react'
import { get_teams, create_team, update_team, delete_team } from '../api-client'
import type { Team, TeamCreate, TeamUpdate, TeamListParams } from '../types'
import DataTable, { Column } from '../components/DataTable'

function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TeamListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [createForm, setCreateForm] = useState<TeamCreate>({
    name: '',
    lead: '',
    members: [],
    skills: [],
    capacity_hours: 40
  });
  const [updateForm, setUpdateForm] = useState<TeamUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const loadTeams = async (params: TeamListParams = {}) => {
    try {
      setError(null);
      const response = await get_teams(params);
      setTeams(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newTeam = await create_team(createForm);
      setTeams(prev => [newTeam, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        lead: '',
        members: [],
        skills: [],
        capacity_hours: 40
      });
      setToast('Team created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    setSubmitting(true);
    try {
      const updatedTeam = await update_team(editingTeam.id, updateForm);
      setTeams(prev => prev.map(t => t.id === editingTeam.id ? updatedTeam : t));
      setEditingTeam(null);
      setUpdateForm({});
      setToast('Team updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team?')) return;
    setDeleting(id);
    try {
      await delete_team(id);
      setTeams(prev => prev.filter(t => t.id !== id));
      setToast('Team deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    loadTeams(filters);
  };

  const parseArrayInput = (value: string): string[] => {
    if (!value.trim()) return [];
    try {
      return JSON.parse(value);
    } catch {
      return value.split(',').map(item => item.trim()).filter(Boolean);
    }
  };

  const formatArrayForInput = (arr: string[]): string => {
    return JSON.stringify(arr);
  };

  useEffect(() => {
    loadTeams(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const columns: Column<Team>[] = [
    { key: 'name', header: 'Name' },
    { key: 'lead', header: 'Lead' },
    { 
      key: 'members', 
      header: 'Members',
      render: (value) => (value as string[]).length
    },
    { 
      key: 'skills', 
      header: 'Skills',
      render: (value) => (value as string[]).join(', ') || 'None'
    },
    { key: 'capacity_hours', header: 'Capacity (hrs)' },
    { 
      key: 'utilization', 
      header: 'Utilization',
      render: (value) => `${Number(value).toFixed(0)}%`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button
            onClick={() => {
              setEditingTeam(row);
              setUpdateForm({
                name: row.name,
                lead: row.lead,
                members: row.members,
                skills: row.skills,
                capacity_hours: row.capacity_hours
              });
            }}
            className="icon-btn"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            disabled={deleting === row.id}
            className="icon-btn"
            title="Delete"
          >
            {deleting === row.id ? '⏳' : '🗑️'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search teams..."
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'end', gap: '0.5rem' }}>
          <button onClick={handleRefresh} className="icon-btn refresh-btn" title="Refresh">
            ↻
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + Add Team
          </button>
        </div>
      </div>

      {error && (
        <div className="card" style={{ marginBottom: '1rem' }}>
          <div className="card-body">
            <p style={{ color: 'var(--error-color)' }}>Error: {error}</p>
          </div>
        </div>
      )}

      <div className="card">
        <DataTable data={teams} columns={columns} loading={loading} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Team</h3>
              <button onClick={() => setShowCreateModal(false)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Lead</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.lead}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, lead: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Members (JSON array)</label>
                  <textarea
                    className="form-input textarea"
                    value={formatArrayForInput(createForm.members || [])}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, members: parseArrayInput(e.target.value) }))}
                    placeholder='["John Doe", "Jane Smith"]'
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (JSON array)</label>
                  <textarea
                    className="form-input textarea"
                    value={formatArrayForInput(createForm.skills || [])}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, skills: parseArrayInput(e.target.value) }))}
                    placeholder='["React", "TypeScript", "Node.js"]'
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Capacity Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createForm.capacity_hours}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, capacity_hours: Number(e.target.value) }))}
                    required
                    min="1"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingTeam && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Team</h3>
              <button onClick={() => setEditingTeam(null)} className="icon-btn">✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.name || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Lead</label>
                  <input
                    type="text"
                    className="form-input"
                    value={updateForm.lead || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, lead: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Members (JSON array)</label>
                  <textarea
                    className="form-input textarea"
                    value={formatArrayForInput(updateForm.members || [])}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, members: parseArrayInput(e.target.value) }))}
                    placeholder='["John Doe", "Jane Smith"]'
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (JSON array)</label>
                  <textarea
                    className="form-input textarea"
                    value={formatArrayForInput(updateForm.skills || [])}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, skills: parseArrayInput(e.target.value) }))}
                    placeholder='["React", "TypeScript", "Node.js"]'
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Capacity Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={updateForm.capacity_hours || ''}
                    onChange={(e) => setUpdateForm(prev => ({ ...prev, capacity_hours: Number(e.target.value) }))}
                    min="1"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setEditingTeam(null)} className="btn btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default TeamsPage;