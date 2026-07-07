import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_teams, create_team, update_team } from '../api-client';
import type { TeamResponse, TeamCreateRequest } from '../types';

export default function TeamsPage() {
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<TeamCreateRequest>({
    name: '',
    description: '',
  });

  useEffect(() => {
    loadTeams();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadTeams = async () => {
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

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTeam = await create_team(createForm);
      setTeams([newTeam, ...teams]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        description: '',
      });
      setToast('Team created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<TeamResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'description', header: 'Description' },
    { key: 'agent_count', header: 'Agent Count' },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
  ];

  if (loading) return <div className="loading">Loading teams...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Teams</h1>
        <p className="page-description">Manage support teams</p>
      </div>

      <div className="filters">
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Team
        </button>
      </div>

      {teams.length === 0 ? (
        <div className="empty-state">
          <h3>No teams found</h3>
          <p>Create a new team to organize agents</p>
        </div>
      ) : (
        <DataTable data={teams} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Team</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateTeam}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}