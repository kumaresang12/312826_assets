import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_agents, create_agent, update_agent } from '../api-client';
import type { AgentResponse, AgentListParams, CreateAgentRequest, UpdateAgentRequest } from '../types';
import { AGENT_STATUS_OPTIONS, ROLE_OPTIONS } from '../types';

export default function AgentsPage() {
  const navigate = useNavigate();
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentResponse | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  const [filters, setFilters] = useState<AgentListParams>({
    page: 1,
    page_size: 20
  });

  const [createForm, setCreateForm] = useState<CreateAgentRequest>({
    name: '',
    email: '',
    role: 'agent',
    skills: []
  });

  const [editForm, setEditForm] = useState<UpdateAgentRequest | null>(null);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_agents(filters);
      setAgents(response.agents);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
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
        role: 'agent',
        skills: []
      });
      setToast('Agent created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !editForm) return;

    try {
      const updatedAgent = await update_agent(selectedAgent.id, editForm);
      setAgents(agents.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setShowEditModal(false);
      setSelectedAgent(null);
      setEditForm(null);
      setToast('Agent updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (agentId: string, status: AgentResponse['status']) => {
    try {
      setUpdatingStatus(agentId);
      const updatedAgent = await update_agent(agentId, { status });
      setAgents(agents.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openEditModal = (agent: AgentResponse) => {
    setSelectedAgent(agent);
    setEditForm({
      name: agent.name,
      email: agent.email,
      role: agent.role,
      status: agent.status,
      skills: agent.skills
    });
    setShowEditModal(true);
  };

  const columns: Column<AgentResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <span className="link" onClick={() => navigate(`/agents/${row.id}`)}>
          {String(value)}
        </span>
      )
    },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value as AgentResponse['status'])}
          disabled={updatingStatus === row.id}
          className="select"
          style={{ minWidth: 'auto', fontSize: '12px', padding: '2px 4px' }}
        >
          {AGENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'active_tickets', header: 'Active Tickets' },
    { key: 'total_resolved', header: 'Total Resolved' },
    {
      key: 'avg_resolution_time',
      header: 'Avg Resolution Time',
      render: (value) => value ? `${Number(value).toFixed(1)}h` : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading agents...</div>;
  }

  return (
    <div>
      {error && <div className="error">{error}</div>}
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">Agents</div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Agent
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search agents..."
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as AgentResponse['status'] || undefined, page: 1 })}
              >
                <option value="">All</option>
                {AGENT_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable data={agents} columns={columns} />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Create New Agent</div>
              <button onClick={() => setShowCreateModal(false)}>×</button>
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
                  <label className="form-label">Role *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value as CreateAgentRequest['role'] })}
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (comma separated)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.skills?.join(', ') || ''}
                    onChange={(e) => setCreateForm({ ...createForm, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  />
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

      {showEditModal && selectedAgent && editForm && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Edit Agent</div>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditAgent}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.name || ''}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-select"
                    value={editForm.role || ''}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value as UpdateAgentRequest['role'] })}
                  >
                    {ROLE_OPTIONS.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UpdateAgentRequest['status'] })}
                  >
                    {AGENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Skills (comma separated)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.skills?.join(', ') || ''}
                    onChange={(e) => setEditForm({ ...editForm, skills: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}