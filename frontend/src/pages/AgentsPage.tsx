import { useState, useEffect } from 'react';
import { get_agents, create_agent, update_agent } from '../api-client';
import type { AgentResponse, AgentListParams, AgentCreateRequest } from '../types';
import { AGENT_TIER_OPTIONS, AGENT_STATUS_OPTIONS, CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<AgentListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentResponse | null>(null);
  
  const [createForm, setCreateForm] = useState<AgentCreateRequest>({
    name: '',
    email: '',
    tier: 'L1',
    specialties: []
  });
  
  const [editForm, setEditForm] = useState<Partial<AgentResponse>>({});

  const loadAgents = async (params: AgentListParams = filters) => {
    try {
      setLoading(true);
      setError(null);
      const agentList = await get_agents(params);
      setAgents(agentList);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgents();
  }, []);

  useEffect(() => {
    loadAgents(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newAgent = await create_agent(createForm);
      setAgents(prev => [...prev, newAgent]);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        tier: 'L1',
        specialties: []
      });
      setToast('Agent created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent) return;
    
    try {
      const updatedAgent = await update_agent(selectedAgent.id, editForm);
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setShowEditModal(false);
      setSelectedAgent(null);
      setEditForm({});
      setToast('Agent updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (agent: AgentResponse, newStatus: string) => {
    try {
      const updatedAgent = await update_agent(agent.id, { status: newStatus as any });
      setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a));
      setToast('Agent status updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<AgentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'tier', header: 'Tier' },
    { 
      key: 'status', 
      header: 'Status', 
      render: (value, row) => (
        <select 
          className="select"
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
        >
          {AGENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    { key: 'specialties', header: 'Specialties', render: (value) => Array.isArray(value) ? value.join(', ') : '' },
    { 
      key: 'active_tickets', 
      header: 'Active Tickets',
      render: (value) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>{String(value)}</span>
          <div 
            style={{ 
              width: '60px', 
              height: '6px', 
              background: '#e2e8f0', 
              borderRadius: '3px',
              overflow: 'hidden'
            }}
          >
            <div 
              style={{ 
                width: `${Math.min(Number(value) * 10, 100)}%`, 
                height: '100%', 
                background: Number(value) > 8 ? '#ef4444' : Number(value) > 5 ? '#f59e0b' : '#10b981'
              }}
            />
          </div>
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedAgent(row);
            setEditForm(row);
            setShowEditModal(true);
          }}
        >
          Edit
        </button>
      )
    }
  ];

  const handleFilterChange = (key: keyof AgentListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleSpecialtyChange = (specialty: string, checked: boolean, formType: 'create' | 'edit') => {
    if (formType === 'create') {
      setCreateForm(prev => ({
        ...prev,
        specialties: checked 
          ? [...(prev.specialties || []), specialty as any]
          : (prev.specialties || []).filter(s => s !== specialty)
      }));
    } else {
      setEditForm(prev => ({
        ...prev,
        specialties: checked 
          ? [...(prev.specialties || []), specialty as any]
          : (prev.specialties || []).filter(s => s !== specialty)
      }));
    }
  };

  if (loading) return <div className="loading">Loading agents...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Agents</h1>
        <p className="page-subtitle">Manage support agents and their workload</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select 
            className="select"
            multiple
            value={filters.tier || []}
            onChange={(e) => handleFilterChange('tier', Array.from(e.target.selectedOptions, o => o.value))}
          >
            {AGENT_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            multiple
            value={filters.status || []}
            onChange={(e) => handleFilterChange('status', Array.from(e.target.selectedOptions, o => o.value))}
          >
            {AGENT_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Add Agent
        </button>
        
        <button 
          className="btn btn-secondary"
          onClick={() => loadAgents()}
        >
          🔄 Refresh
        </button>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <DataTable data={agents} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add New Agent</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateAgent} className="modal-content">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input 
                  type="email"
                  className="form-input"
                  value={createForm.email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tier *</label>
                <select 
                  className="form-input"
                  value={createForm.tier}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, tier: e.target.value as any }))}
                  required
                >
                  {AGENT_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Specialties</label>
                {CATEGORY_OPTIONS.map(specialty => (
                  <label key={specialty} style={{ display: 'block', marginBottom: '0.5rem' }}>
                    <input 
                      type="checkbox"
                      className="checkbox"
                      checked={createForm.specialties?.includes(specialty as any) || false}
                      onChange={(e) => handleSpecialtyChange(specialty, e.target.checked, 'create')}
                    />
                    {specialty}
                  </label>
                ))}
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Agent</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedAgent && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Agent</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditAgent} className="modal-content">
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
                <label className="form-label">Status</label>
                <select 
                  className="form-input"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  <option value="">Select status</option>
                  {AGENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Tier</label>
                <select 
                  className="form-input"
                  value={editForm.tier || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, tier: e.target.value as any }))}
                >
                  <option value="">Select tier</option>
                  {AGENT_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Specialties</label>
                {CATEGORY_OPTIONS.map(specialty => (
                  <label key={specialty} style={{ display: 'block', marginBottom: '0.5rem' }}>
                    <input 
                      type="checkbox"
                      className="checkbox"
                      checked={editForm.specialties?.includes(specialty as any) || false}
                      onChange={(e) => handleSpecialtyChange(specialty, e.target.checked, 'edit')}
                    />
                    {specialty}
                  </label>
                ))}
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Agent</button>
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