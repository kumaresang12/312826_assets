import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_agents, create_agent, update_agent, delete_agent } from '../api-client';
import { AgentResponse, AgentCreateRequest, AgentUpdateRequest, AgentListParams, AGENT_STATUS_OPTIONS } from '../types';

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<AgentListParams>({});
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentResponse | null>(null);
  const [createForm, setCreateForm] = useState<AgentCreateRequest>({
    name: '',
    email: '',
    skills: [],
    max_concurrent_tickets: 10
  });
  const [editForm, setEditForm] = useState<AgentUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadData = async (params: AgentListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_agents({ ...params, page: pagination.page, page_size: pagination.page_size });
      setAgents(response.agents);
      setPagination(prev => ({ ...prev, total: response.total }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, pagination.page]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const newAgent = await create_agent(createForm);
      setAgents(prev => [newAgent, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        skills: [],
        max_concurrent_tickets: 10
      });
      setToast('Agent created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent) return;
    setSubmitting(true);
    try {
      const updatedAgent = await update_agent(selectedAgent.id, editForm);
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setShowEditModal(false);
      setSelectedAgent(null);
      setEditForm({});
      setToast('Agent updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusToggle = async (agent: AgentResponse) => {
    setUpdatingId(agent.id);
    try {
      const newStatus = agent.status === 'active' ? 'inactive' : 'active';
      const updatedAgent = await update_agent(agent.id, { status: newStatus });
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setToast(`Agent ${newStatus === 'active' ? 'activated' : 'deactivated'}`);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (agent: AgentResponse) => {
    if (!window.confirm(`Are you sure you want to delete agent ${agent.name}?`)) return;
    setDeletingId(agent.id);
    try {
      await delete_agent(agent.id);
      setAgents(prev => prev.filter(a => a.id !== agent.id));
      setToast('Agent deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const openEditModal = (agent: AgentResponse) => {
    setSelectedAgent(agent);
    setEditForm({
      name: agent.name,
      phone: agent.phone,
      skills: agent.skills,
      max_concurrent_tickets: agent.max_concurrent_tickets,
      status: agent.status
    });
    setShowEditModal(true);
  };

  const parseSkills = (skillsText: string) => {
    try {
      const parsed = JSON.parse(skillsText);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <button
          onClick={() => handleStatusToggle(row)}
          disabled={updatingId === row.id}
          className={`badge badge-${value}`}
        >
          {updatingId === row.id ? 'Updating...' : String(value)}
        </button>
      )
    },
    {
      key: 'current_ticket_count',
      header: 'Workload',
      render: (value, row) => (
        <span className="workload-display">
          {value}/{row.max_concurrent_tickets} tickets
        </span>
      )
    },
    { key: 'max_concurrent_tickets', header: 'Max Tickets' },
    {
      key: 'skills',
      header: 'Skills',
      render: (value) => (
        <div className="skills-list">
          {(value as string[]).map((skill, index) => (
            <span key={index} className="skill-tag">{skill}</span>
          ))}
        </div>
      )
    },
    {
      key: 'last_active_at',
      header: 'Last Active',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : 'Never'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="action-buttons">
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(row)}
            disabled={deletingId === String(value)}
            className="btn btn-sm btn-secondary"
          >
            {deletingId === String(value) ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <div className="action-buttons">
          <button onClick={() => loadData(filters)} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Agent
          </button>
        </div>
      </div>

      <div className="filter-section">
        <div className="filter-header">
          <h3 className="filter-title">Filters</h3>
        </div>
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              value={filters.search || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
              placeholder="Search agents..."
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
            >
              <option value="">All</option>
              {AGENT_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Skill</label>
            <input
              type="text"
              className="form-input"
              value={filters.skill || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, skill: e.target.value }))}
              placeholder="Filter by skill..."
            />
          </div>
        </div>
      </div>

      <DataTable
        data={agents}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No agents found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Agent</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.phone || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Skills (JSON array)</label>
                <textarea
                  className="form-textarea"
                  value={JSON.stringify(createForm.skills)}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, skills: parseSkills(e.target.value) }))}
                  placeholder='["skill1", "skill2"]'
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Concurrent Tickets</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="50"
                  value={createForm.max_concurrent_tickets}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, max_concurrent_tickets: Number(e.target.value) }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedAgent && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Agent</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.name || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.phone || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Skills (JSON array)</label>
                <textarea
                  className="form-textarea"
                  value={JSON.stringify(editForm.skills || [])}
                  onChange={(e) => setEditForm(prev => ({ ...prev, skills: parseSkills(e.target.value) }))}
                  placeholder='["skill1", "skill2"]'
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Concurrent Tickets</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  max="50"
                  value={editForm.max_concurrent_tickets || 10}
                  onChange={(e) => setEditForm(prev => ({ ...prev, max_concurrent_tickets: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  {AGENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update Agent'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : ''}`}>
          {toast}
        </div>
      )}
    </div>
  );
}