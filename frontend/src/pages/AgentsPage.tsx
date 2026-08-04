import { useState, useEffect } from 'react';
import { get_agents, create_agent, update_agent, delete_agent, start_agent, stop_agent } from '../api-client';
import type { Agent, AgentCreate, AgentUpdate, AgentListParams, AgentType, AgentStatus } from '../types';
import { AGENT_TYPE_OPTIONS, AGENT_STATUS_OPTIONS } from '../types';
import DataTable, { type Column } from '../components/DataTable';

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [runningActions, setRunningActions] = useState<Set<string>>(new Set());
  const [form, setForm] = useState<AgentCreate>({
    name: '',
    description: null,
    type: 'supply_chain',
    region: '',
    configuration: null
  });
  const [filters, setFilters] = useState<AgentListParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<AgentStatus[]>([]);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    setFilters({ ...filters, status: selectedStatuses.length > 0 ? selectedStatuses : undefined });
  }, [selectedStatuses]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_agents(filters);
      setAgents(response.data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newAgent = await create_agent(form);
      setAgents([...agents, newAgent]);
      setShowModal(false);
      setForm({
        name: '',
        description: null,
        type: 'supply_chain',
        region: '',
        configuration: null
      });
      setToast('Agent created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgent) return;
    try {
      const updated = await update_agent(editingAgent.id, form as AgentUpdate);
      setAgents(agents.map(a => a.id === updated.id ? updated : a));
      setShowModal(false);
      setEditingAgent(null);
      setToast('Agent updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this agent?')) return;
    try {
      await delete_agent(id);
      setAgents(agents.filter(a => a.id !== id));
      setToast('Agent deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStart = async (id: string) => {
    setRunningActions(prev => new Set(prev).add(id));
    try {
      const updated = await start_agent(id);
      setAgents(agents.map(a => a.id === updated.id ? updated : a));
      setToast('Agent started successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunningActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const handleStop = async (id: string) => {
    setRunningActions(prev => new Set(prev).add(id));
    try {
      const updated = await stop_agent(id);
      setAgents(agents.map(a => a.id === updated.id ? updated : a));
      setToast('Agent stopped successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setRunningActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const handleStatusChange = (status: AgentStatus, checked: boolean) => {
    if (checked) {
      setSelectedStatuses([...selectedStatuses, status]);
    } else {
      setSelectedStatuses(selectedStatuses.filter(s => s !== status));
    }
  };

  const openCreateModal = () => {
    setEditingAgent(null);
    setForm({
      name: '',
      description: null,
      type: 'supply_chain',
      region: '',
      configuration: null
    });
    setShowModal(true);
  };

  const openEditModal = (agent: Agent) => {
    setEditingAgent(agent);
    setForm({
      name: agent.name,
      description: agent.description,
      type: agent.type,
      region: agent.region,
      configuration: agent.configuration
    });
    setShowModal(true);
  };

  const formatSuccessRate = (rate: number | null) => {
    if (rate === null) return <span className="text-muted">—</span>;
    const rateClass = rate >= 90 ? 'high' : rate >= 70 ? 'medium' : 'low';
    return <span className={`success-rate ${rateClass}`}>{rate.toFixed(1)}%</span>;
  };

  const columns: Column<Agent>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`badge badge-${value}`}>{String(value)}</span>
    },
    {
      key: 'region',
      header: 'Region'
    },
    {
      key: 'last_execution',
      header: 'Last Execution',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : <span className="text-muted">Never</span>
    },
    {
      key: 'success_rate',
      header: 'Success Rate',
      render: (value) => formatSuccessRate(value as number | null)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="table-actions">
          {row.status === 'active' ? (
            <button 
              onClick={() => handleStop(row.id)}
              className="btn btn-sm"
              disabled={runningActions.has(row.id)}
              title="Stop Agent"
            >
              {runningActions.has(row.id) ? '⏳' : '⏹️'}
            </button>
          ) : (
            <button 
              onClick={() => handleStart(row.id)}
              className="btn btn-sm"
              disabled={runningActions.has(row.id)}
              title="Start Agent"
            >
              {runningActions.has(row.id) ? '⏳' : '▶️'}
            </button>
          )}
          <button 
            onClick={() => openEditModal(row)}
            className="btn btn-sm"
            title="Edit"
          >
            ✏️
          </button>
          <button 
            onClick={() => handleDelete(row.id)}
            className="btn btn-sm"
            title="Delete"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <p className="page-subtitle">Manage your automated SAP monitoring agents</p>
      </div>

      <div className="filters-section">
        <div 
          className="filters-header"
          onClick={() => setOpenSections(prev => ({ ...prev, filters: !prev.filters }))}
        >
          <h3>Filters</h3>
          <span>{openSections.filters ? '▼' : '▶'}</span>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select 
                  className="form-select"
                  value={filters.type || ''}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value as AgentType || undefined })}
                >
                  <option value="">All Types</option>
                  {AGENT_TYPE_OPTIONS.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <div className="checkbox-group">
                  {AGENT_STATUS_OPTIONS.map(status => (
                    <div key={status} className="checkbox-item">
                      <input 
                        type="checkbox"
                        id={status}
                        checked={selectedStatuses.includes(status)}
                        onChange={(e) => handleStatusChange(status, e.target.checked)}
                      />
                      <label htmlFor={status}>{status}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Region</label>
                <input 
                  type="text"
                  className="form-input"
                  value={filters.region || ''}
                  onChange={(e) => setFilters({ ...filters, region: e.target.value || undefined })}
                  placeholder="Filter by region..."
                />
              </div>
            </div>
            <div className="filters-actions">
              <button onClick={() => {
                setFilters({});
                setSelectedStatuses([]);
              }} className="btn">
                Clear Filters
              </button>
              <button onClick={() => window.location.reload()} className="btn">
                🔄 Refresh
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Agents</h2>
          <button onClick={openCreateModal} className="btn btn-primary">
            + Add Agent
          </button>
        </div>
        
        <DataTable 
          data={agents}
          columns={columns}
          loading={loading}
          emptyMessage="No agents found. Create your first agent to get started."
        />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingAgent ? 'Edit Agent' : 'Create Agent'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <form onSubmit={editingAgent ? handleEdit : handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea 
                      className="form-textarea"
                      value={form.description || ''}
                      onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select 
                      className="form-select"
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value as AgentType })}
                      required
                    >
                      {AGENT_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Region *</label>
                    <input 
                      type="text"
                      className="form-input"
                      value={form.region}
                      onChange={(e) => setForm({ ...form, region: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Configuration (JSON)</label>
                    <textarea 
                      className="form-textarea"
                      value={form.configuration ? JSON.stringify(form.configuration, null, 2) : '{}'}
                      onChange={(e) => {
                        try {
                          const configuration = JSON.parse(e.target.value);
                          setForm({ ...form, configuration });
                        } catch {
                          // Invalid JSON, keep the string value
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowModal(false)} className="btn">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAgent ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}