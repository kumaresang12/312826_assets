import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_agents, create_agent, update_agent, get_teams } from '../api-client';
import type { AgentResponse, AgentCreateRequest, AgentListParams, TeamResponse } from '../types';
import { AGENT_STATUS_OPTIONS, AGENT_LEVEL_OPTIONS } from '../types';

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AgentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<AgentCreateRequest>({
    name: '',
    email: '',
    team_id: '',
    level: 'junior',
  });

  useEffect(() => {
    loadAgents();
    loadTeams();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadAgents = async () => {
    try {
      setLoading(true);
      const data = await get_agents(filters);
      setAgents(data.agents);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async () => {
    try {
      const data = await get_teams();
      setTeams(data);
    } catch (err) {
      console.error('Failed to load teams:', err);
    }
  };

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newAgent = await create_agent(createForm);
      setAgents([newAgent, ...agents]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        team_id: '',
        level: 'junior',
      });
      setToast('Agent created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (agentId: string, status: string) => {
    try {
      const updatedAgent = await update_agent(agentId, { status: status as any });
      setAgents(agents.map(a => a.id === agentId ? updatedAgent : a));
      setToast('Status updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const renderStatusBadge = (status: string) => (
    <span className={`badge badge-agent-${status}`}>{status}</span>
  );

  const renderSkillsSummary = (skills: any) => {
    if (!skills || typeof skills !== 'object') return 'No skills';
    const skillEntries = Object.entries(skills).filter(([_, value]) => typeof value === 'number');
    return skillEntries.slice(0, 3).map(([skill, level]) => `${skill}:${level}`).join(', ') + 
           (skillEntries.length > 3 ? '...' : '');
  };

  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'team_name', header: 'Team' },
    { key: 'level', header: 'Level' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => renderStatusBadge(value as string)
    },
    { key: 'current_workload', header: 'Workload' },
    { 
      key: 'skills', 
      header: 'Skills',
      render: (value) => renderSkillsSummary(value)
    },
  ];

  if (loading) return <div className="loading">Loading agents...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <p className="page-description">Manage support agents</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
          >
            <option value="">All</option>
            {AGENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Team</label>
          <select
            className="select"
            value={filters.team_id || ''}
            onChange={(e) => setFilters({ ...filters, team_id: e.target.value || undefined })}
          >
            <option value="">All</option>
            {teams.map(team => (
              <option key={team.id} value={team.id}>{team.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Skill</label>
          <select
            className="select"
            value={filters.skill || ''}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value || undefined })}
          >
            <option value="">All</option>
            <option value="hardware">Hardware</option>
            <option value="software">Software</option>
            <option value="network">Network</option>
            <option value="email_collaboration">Email/Collaboration</option>
            <option value="identity_access">Identity/Access</option>
            <option value="security">Security</option>
            <option value="database">Database</option>
            <option value="mobile">Mobile</option>
            <option value="printing">Printing</option>
          </select>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Agent
        </button>
      </div>

      {agents.length === 0 ? (
        <div className="empty-state">
          <h3>No agents found</h3>
          <p>Create a new agent to get started</p>
        </div>
      ) : (
        <DataTable data={agents} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Agent</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateAgent}>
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
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Team *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.team_id}
                    onChange={(e) => setCreateForm({ ...createForm, team_id: e.target.value })}
                  >
                    <option value="">Select team</option>
                    {teams.map(team => (
                      <option key={team.id} value={team.id}>{team.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Level *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.level}
                    onChange={(e) => setCreateForm({ ...createForm, level: e.target.value as any })}
                  >
                    {AGENT_LEVEL_OPTIONS.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Agent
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