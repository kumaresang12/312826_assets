import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_agents, create_agent, update_agent } from '../api-client';
import type { AgentResponse, AgentListParams, AgentRequest, AgentUpdateRequest, AgentStatus } from '../types';
import { AGENT_STATUS_OPTIONS, SKILL_CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentResponse | null>(null);
  const [createForm, setCreateForm] = useState<AgentRequest>({
    name: '',
    email: '',
    status: 'Available',
    max_concurrent_tickets: 8,
    skills: []
  });
  const [editForm, setEditForm] = useState<AgentUpdateRequest>({});
  const [filters, setFilters] = useState<AgentListParams>({});
  const navigate = useNavigate();

  const loadAgents = async (params: AgentListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_agents(params);
      setAgents(data.agents);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgents(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof AgentListParams, value: string) => {
    const newFilters = { ...filters };
    if (value === '' || value === 'All') {
      delete newFilters[key];
    } else {
      (newFilters as any)[key] = value;
    }
    setFilters(newFilters);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newAgent = await create_agent(createForm);
      setAgents([newAgent, ...agents]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        status: 'Available',
        max_concurrent_tickets: 8,
        skills: []
      });
      setToast('Agent created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgent) return;
    try {
      const updatedAgent = await update_agent(editingAgent.id, editForm);
      setAgents(agents.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setShowEditModal(false);
      setEditingAgent(null);
      setEditForm({});
      setToast('Agent updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (agent: AgentResponse) => {
    setEditingAgent(agent);
    setEditForm({
      name: agent.name,
      email: agent.email,
      status: agent.status,
      max_concurrent_tickets: agent.max_concurrent_tickets,
      skills: agent.skills
    });
    setShowEditModal(true);
  };

  const handleStatusClick = async (agent: AgentResponse, newStatus: AgentStatus) => {
    try {
      const updatedAgent = await update_agent(agent.id, { status: newStatus });
      setAgents(agents.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setToast('Status updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusClass = (status: AgentStatus) => {
    return `status-pill status-${status.toLowerCase().replace(/\s+/g, '-')}`;
  };

  const handleSkillToggle = (skill: string, isCreate: boolean = false) => {
    const form = isCreate ? createForm : editForm;
    const setForm = isCreate ? setCreateForm : setEditForm;
    const currentSkills = form.skills || [];
    
    const newSkills = currentSkills.includes(skill as any)
      ? currentSkills.filter(s => s !== skill)
      : [...currentSkills, skill as any];
    
    if (isCreate) {
      setCreateForm({ ...createForm, skills: newSkills });
    } else {
      setEditForm({ ...editForm, skills: newSkills });
    }
  };

  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <span className={getStatusClass(value as AgentStatus)}>
          {value as string}
        </span>
      )
    },
    { key: 'active_tickets', header: 'Active Tickets' },
    {
      key: 'skills',
      header: 'Skills',
      render: (value) => (
        <div className="skills-list">
          {(value as string[]).map(skill => (
            <span key={skill} className="skill-badge">{skill}</span>
          ))}
        </div>
      )
    },
    {
      key: 'avg_handle_time',
      header: 'Avg Handle Time',
      render: (value) => value ? `${Number(value).toFixed(1)}h` : 'N/A'
    },
    {
      key: 'csat_score',
      header: 'CSAT Score',
      render: (value) => value ? Number(value).toFixed(1) : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          <button className="button secondary" onClick={() => navigate(`/agents/${row.id}`)}>
            Details
          </button>
          <button className="icon-button" onClick={() => handleEdit(row)}>
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <div className="page-actions">
          <button className="button" onClick={() => setShowCreateModal(true)}>
            + New Agent
          </button>
          <button className="button secondary" onClick={() => loadAgents(filters)}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <input
            type="text"
            className="form-input"
            placeholder="Search agents..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Status</option>
            {AGENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.skill_category || ''}
            onChange={(e) => handleFilterChange('skill_category', e.target.value)}
          >
            <option value="">All Skills</option>
            {SKILL_CATEGORY_OPTIONS.map(skill => (
              <option key={skill} value={skill}>{skill}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-content">
            <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
          </div>
        </div>
      )}

      <DataTable
        data={agents}
        columns={columns}
        loading={loading}
        emptyMessage="No agents found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Agent</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleCreateSubmit}>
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
                  <label className="form-label">Status *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.status}
                    onChange={(e) => setCreateForm({ ...createForm, status: e.target.value as any })}
                  >
                    {AGENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Max Concurrent Tickets</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="20"
                    value={createForm.max_concurrent_tickets || ''}
                    onChange={(e) => setCreateForm({ ...createForm, max_concurrent_tickets: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills</label>
                  {SKILL_CATEGORY_OPTIONS.map(skill => (
                    <div key={skill} className="checkbox">
                      <input
                        type="checkbox"
                        checked={createForm.skills?.includes(skill) || false}
                        onChange={() => handleSkillToggle(skill, true)}
                      />
                      <label>{skill}</label>
                    </div>
                  ))}
                </div>
                <div className="form-actions">
                  <button type="button" className="button secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button">
                    Create Agent
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingAgent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Agent</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleEditSubmit}>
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
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Keep Current</option>
                    {AGENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Max Concurrent Tickets</label>
                  <input
                    type="number"
                    className="form-input"
                    min="1"
                    max="20"
                    value={editForm.max_concurrent_tickets || ''}
                    onChange={(e) => setEditForm({ ...editForm, max_concurrent_tickets: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Skills</label>
                  {SKILL_CATEGORY_OPTIONS.map(skill => (
                    <div key={skill} className="checkbox">
                      <input
                        type="checkbox"
                        checked={editForm.skills?.includes(skill) || false}
                        onChange={() => handleSkillToggle(skill, false)}
                      />
                      <label>{skill}</label>
                    </div>
                  ))}
                </div>
                <div className="form-actions">
                  <button type="button" className="button secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button">
                    Update Agent
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${error ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}