import { useState, useEffect } from 'react';
import { get_teams, create_team, update_team, delete_team } from '../api-client';
import type { TeamResponse, TeamCreateRequest, TeamUpdateRequest } from '../types';
import { TEAM_CATEGORY_OPTIONS, COVERAGE_HOURS_OPTIONS, ESCALATION_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TeamsPage() {
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<TeamResponse | null>(null);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');

  const [createForm, setCreateForm] = useState<TeamCreateRequest>({
    name: '',
    category: 'general',
    capacity: 1
  });

  const [editForm, setEditForm] = useState<TeamUpdateRequest>({});

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_teams();
      setTeams(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredTeams = teams.filter(team => {
    if (categoryFilter && categoryFilter !== 'all' && team.category !== categoryFilter) return false;
    if (levelFilter && levelFilter !== 'all' && String(team.escalation_level) !== levelFilter) return false;
    return true;
  });

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await create_team(createForm);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        category: 'general',
        capacity: 1
      });
      setToast('Team created successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;
    try {
      setUpdating(true);
      await update_team(selectedTeam.id, editForm);
      setShowEditModal(false);
      setSelectedTeam(null);
      setEditForm({});
      setToast('Team updated successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this team?')) return;
    try {
      setDeleting(id);
      await delete_team(id);
      setToast('Team deleted successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeleting(null);
    }
  };

  const openEditModal = (team: TeamResponse) => {
    setSelectedTeam(team);
    setEditForm({
      name: team.name,
      capacity: team.capacity,
      coverage_hours: team.coverage_hours,
      escalation_level: team.escalation_level
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const columns: Column<TeamResponse>[] = [
    { key: 'name', header: 'Team Name' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => <span className="badge" style={{ textTransform: 'capitalize' }}>{String(value)}</span>
    },
    { key: 'capacity', header: 'Capacity' },
    {
      key: 'current_workload',
      header: 'Workload',
      render: (value, row) => `${value || 0} / ${row.capacity}`
    },
    {
      key: 'coverage_hours',
      header: 'Coverage',
      render: (value) => value ? String(value).replace('_', ' ') : 'Not set'
    },
    {
      key: 'escalation_level',
      header: 'Level',
      render: (value) => value ? `Level ${value}` : 'Not set'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-small btn-primary" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>
            Edit
          </button>
          <button 
            className="btn btn-small btn-danger" 
            onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}
            disabled={deleting === row.id}
          >
            {deleting === row.id ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading teams...</div>;

  return (
    <div>
      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Support Teams</h1>
        <p className="page-subtitle">Manage support team assignments and capacity</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters-section">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="all">All</option>
              {TEAM_CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Escalation Level</label>
            <select
              className="form-select"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
            >
              <option value="">All Levels</option>
              <option value="all">All</option>
              {ESCALATION_LEVEL_OPTIONS.map(level => (
                <option key={level} value={String(level)}>Level {level}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="section-actions">
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          Create Team
        </button>
      </div>

      <DataTable data={filteredTeams} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Team</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Team Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.category}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as any }))}
                >
                  {TEAM_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Capacity *</label>
                <input
                  type="number"
                  className="form-input"
                  required
                  min="1"
                  value={createForm.capacity}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage Hours</label>
                <select
                  className="form-select"
                  value={createForm.coverage_hours || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, coverage_hours: e.target.value as any || undefined }))}
                >
                  <option value="">Select Coverage</option>
                  {COVERAGE_HOURS_OPTIONS.map(hours => (
                    <option key={hours} value={hours}>{hours.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Escalation Level</label>
                <select
                  className="form-select"
                  value={createForm.escalation_level || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, escalation_level: e.target.value ? Number(e.target.value) as any : undefined }))}
                >
                  <option value="">Select Level</option>
                  {ESCALATION_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>Level {level}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTeam && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Team: {selectedTeam.name}</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Team Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  value={editForm.capacity || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, capacity: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage Hours</label>
                <select
                  className="form-select"
                  value={editForm.coverage_hours || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, coverage_hours: e.target.value as any || undefined }))}
                >
                  <option value="">Keep Current</option>
                  {COVERAGE_HOURS_OPTIONS.map(hours => (
                    <option key={hours} value={hours}>{hours.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Escalation Level</label>
                <select
                  className="form-select"
                  value={editForm.escalation_level || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, escalation_level: e.target.value ? Number(e.target.value) as any : undefined }))}
                >
                  <option value="">Keep Current</option>
                  {ESCALATION_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>Level {level}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Update Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}