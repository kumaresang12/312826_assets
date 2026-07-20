import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_agents, create_agent, update_agent } from '../api-client';
import type { AgentResponse, AgentListParams, CreateAgentRequest } from '../types';
import { AGENT_STATUS_OPTIONS, CATEGORY_OPTIONS } from '../types';

export default function AgentsPage() {
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState<AgentResponse | null>(null);
  
  const [filters, setFilters] = useState<AgentListParams>({
    page: 1,
    page_size: 50
  });
  
  const [createForm, setCreateForm] = useState<CreateAgentRequest>({
    name: '',
    email: '',
    team: '',
    status: 'active',
    specialties: [],
    max_concurrent_tickets: 10
  });

  const [editForm, setEditForm] = useState<Partial<AgentResponse>>({});

  const loadAgents = async () => {
    try {
      setLoading(true);
      const response = await get_agents(filters);
      setAgents(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgents();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_agent(createForm);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        email: '',
        team: '',
        status: 'active',
        specialties: [],
        max_concurrent_tickets: 10
      });
      loadAgents();
      setToast('Agent created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent) return;
    
    try {
      await update_agent(selectedAgent.id, {
        name: editForm.name,
        email: editForm.email,
        team: editForm.team,
        status: editForm.status,
        specialties: editForm.specialties,
        max_concurrent_tickets: editForm.max_concurrent_tickets
      });
      setShowEditModal(false);
      setSelectedAgent(null);
      loadAgents();
      setToast('Agent updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (agentId: string, status: string) => {
    try {
      await update_agent(agentId, { status: status as any });
      loadAgents();
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getWorkloadClass = (percentage: number) => {
    if (percentage <= 70) return 'workload-low';
    if (percentage <= 90) return 'workload-medium';
    return 'workload-high';
  };

  const columns: Column<AgentResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'email',
      header: 'Email'
    },
    {
      key: 'team',
      header: 'Team'
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          className="select btn-sm"
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value)}
        >
          {AGENT_STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'current_ticket_count',
      header: 'Tickets',
      render: (value, row) => `${value}/${row.max_concurrent_tickets}`
    },
    {
      key: 'workload_percentage',
      header: 'Workload',
      render: (value) => (
        <div>
          <div className="workload-bar">
            <div 
              className={`workload-fill ${getWorkloadClass(Number(value))}`}
              style={{ width: `${value}%` }}
            />
          </div>
          <span>{Number(value).toFixed(1)}%</span>
        </div>
      )
    },
    {
      key: 'specialties',
      header: 'Specialties',
      render: (value) => {
        const specialties = value as string[];
        return (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem' }}>
            {specialties.map(specialty => (
              <span key={specialty} className="badge badge-secondary">
                {specialty.replace('_', ' ')}
              </span>
            ))}
          </div>
        );
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button 
          className="btn btn-secondary btn-sm"
          onClick={() => {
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

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Support Agents</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Agent
        </button>
      </div>
      
      <div className="page-content">
        {error && <div className="error">{error}</div>}
        
        <div className="card">
          <div className="card-content">
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Team</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Filter by team..."
                  value={filters.team || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, team: e.target.value || undefined }))}
                />
              </div>
              
              <div className="filter-group">
                <label className="filter-label">Status</label>
                <select
                  className="select"
                  value={filters.status || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
                >
                  <option value="">All Statuses</option>
                  {AGENT_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              
              <button className="btn btn-secondary" onClick={loadAgents}>
                Refresh
              </button>
            </div>
            
            <DataTable
              data={agents}
              columns={columns}
              loading={loading}
              emptyMessage="No agents found"
            />
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create New Agent</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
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
                  <label className="form-label required">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Team</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.team}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, team: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select
                    className="form-select"
                    value={createForm.status}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, status: e.target.value as any }))}
                    required
                  >
                    {AGENT_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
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

                <div className="form-group">
                  <label className="form-label">Specialties</label>
                  <div className="checkbox-group">
                    {CATEGORY_OPTIONS.map(category => (
                      <div key={category} className="checkbox-item">
                        <input
                          type="checkbox"
                          id={`create-specialty-${category}`}
                          checked={createForm.specialties?.includes(category) || false}
                          onChange={(e) => {
                            const specialties = createForm.specialties || [];
                            if (e.target.checked) {
                              setCreateForm(prev => ({ 
                                ...prev, 
                                specialties: [...specialties, category]
                              }));
                            } else {
                              setCreateForm(prev => ({ 
                                ...prev, 
                                specialties: specialties.filter(s => s !== category)
                              }));
                            }
                          }}
                        />
                        <label htmlFor={`create-specialty-${category}`}>
                          {category.replace('_', ' ')}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-actions">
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

      {showEditModal && selectedAgent && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Agent</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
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
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={editForm.email || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Team</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.team || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, team: e.target.value }))}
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
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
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
                  <label className="form-label">Specialties</label>
                  <div className="checkbox-group">
                    {CATEGORY_OPTIONS.map(category => (
                      <div key={category} className="checkbox-item">
                        <input
                          type="checkbox"
                          id={`edit-specialty-${category}`}
                          checked={editForm.specialties?.includes(category) || false}
                          onChange={(e) => {
                            const specialties = editForm.specialties || [];
                            if (e.target.checked) {
                              setEditForm(prev => ({ 
                                ...prev, 
                                specialties: [...specialties, category]
                              }));
                            } else {
                              setEditForm(prev => ({ 
                                ...prev, 
                                specialties: specialties.filter(s => s !== category)
                              }));
                            }
                          }}
                        />
                        <label htmlFor={`edit-specialty-${category}`}>
                          {category.replace('_', ' ')}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="modal-actions">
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
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  );
}