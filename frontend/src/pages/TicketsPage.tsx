import { useState, useEffect } from 'react';
import { get_tickets, create_ticket, update_ticket, assign_ticket, escalate_ticket, get_agents } from '../api-client';
import type { TicketResponse, TicketListParams, TicketCreateRequest, TicketUpdateRequest, AgentResponse } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, CUSTOMER_TIER_OPTIONS, CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<TicketListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  
  const [createForm, setCreateForm] = useState<TicketCreateRequest>({
    subject: '',
    description: '',
    customer_email: '',
    customer_name: '',
    priority: 'P3',
    customer_tier: 'STANDARD',
    category: 'GENERAL',
    source: 'WEB_FORM'
  });
  
  const [editForm, setEditForm] = useState<TicketUpdateRequest>({});
  const [escalateReason, setEscalateReason] = useState('');

  const loadTickets = async (params: TicketListParams = filters) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_tickets(params);
      setTickets(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAgents = async () => {
    try {
      const agentList = await get_agents();
      setAgents(agentList);
    } catch (err) {
      console.error('Failed to load agents:', err);
    }
  };

  useEffect(() => {
    loadTickets();
    loadAgents();
  }, []);

  useEffect(() => {
    loadTickets(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTicket = await create_ticket(createForm);
      setTickets(prev => [newTicket, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        subject: '',
        description: '',
        customer_email: '',
        customer_name: '',
        priority: 'P3',
        customer_tier: 'STANDARD',
        category: 'GENERAL',
        source: 'WEB_FORM'
      });
      setToast('Ticket created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    
    try {
      const updatedTicket = await update_ticket(selectedTicket.id, editForm);
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowEditModal(false);
      setSelectedTicket(null);
      setEditForm({});
      setToast('Ticket updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleAssignTicket = async (agentId: string) => {
    if (!selectedTicket) return;
    
    try {
      const updatedTicket = await assign_ticket(selectedTicket.id, { assigned_agent_id: agentId });
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowAssignModal(false);
      setSelectedTicket(null);
      setToast('Ticket assigned successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEscalateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    
    try {
      const updatedTicket = await escalate_ticket(selectedTicket.id, { reason: escalateReason });
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowEscalateModal(false);
      setSelectedTicket(null);
      setEscalateReason('');
      setToast('Ticket escalated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'subject', header: 'Subject' },
    { key: 'customer_name', header: 'Customer', render: (value, row) => value || row.customer_email },
    { 
      key: 'priority', 
      header: 'Priority', 
      render: (value) => <span className={`badge badge-priority-${String(value).toLowerCase()}`}>{String(value)}</span>
    },
    { 
      key: 'status', 
      header: 'Status', 
      render: (value) => <span className={`badge badge-status-${String(value).toLowerCase()}`}>{String(value).replace(/_/g, ' ')}</span>
    },
    { key: 'assigned_agent_name', header: 'Agent', render: (value) => value || 'Unassigned' },
    { 
      key: 'customer_tier', 
      header: 'Tier', 
      render: (value) => <span className={`badge badge-tier-${String(value).toLowerCase()}`}>{String(value)}</span>
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTicket(row);
              setEditForm({
                status: row.status,
                priority: row.priority,
                resolution_notes: row.resolution_notes || ''
              });
              setShowEditModal(true);
            }}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTicket(row);
              setShowAssignModal(true);
            }}
          >
            Assign
          </button>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTicket(row);
              setShowEscalateModal(true);
            }}
          >
            Escalate
          </button>
        </div>
      )
    }
  ];

  const handleFilterChange = (key: keyof TicketListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  if (loading) return <div className="loading">Loading tickets...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <p className="page-subtitle">Manage support tickets and assignments</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="select"
            multiple
            value={filters.status || []}
            onChange={(e) => handleFilterChange('status', Array.from(e.target.selectedOptions, o => o.value))}
          >
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select 
            className="select"
            multiple
            value={filters.priority || []}
            onChange={(e) => handleFilterChange('priority', Array.from(e.target.selectedOptions, o => o.value))}
          >
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Customer Tier</label>
          <select 
            className="select"
            multiple
            value={filters.customer_tier || []}
            onChange={(e) => handleFilterChange('customer_tier', Array.from(e.target.selectedOptions, o => o.value))}
          >
            {CUSTOMER_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text"
            className="input"
            placeholder="Search tickets..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>

        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + Create Ticket
        </button>
        
        <button 
          className="btn btn-secondary"
          onClick={() => loadTickets()}
        >
          🔄 Refresh
        </button>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="card">
        <DataTable data={tickets} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Ticket</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateTicket} className="modal-content">
              <div className="form-group">
                <label className="form-label">Subject *</label>
                <input 
                  type="text"
                  className="form-input"
                  value={createForm.subject}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, subject: e.target.value }))}
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea 
                  className="textarea"
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Customer Email *</label>
                <input 
                  type="email"
                  className="form-input"
                  value={createForm.customer_email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, customer_email: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Customer Name</label>
                <input 
                  type="text"
                  className="form-input"
                  value={createForm.customer_name}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, customer_name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select 
                  className="form-input"
                  value={createForm.priority}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                  required
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Customer Tier *</label>
                <select 
                  className="form-input"
                  value={createForm.customer_tier}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, customer_tier: e.target.value as any }))}
                  required
                >
                  {CUSTOMER_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select 
                  className="form-input"
                  value={createForm.category}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as any }))}
                >
                  {CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTicket && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditTicket} className="modal-content">
              <div className="form-group">
                <label className="form-label">Status</label>
                <select 
                  className="form-input"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any }))}
                >
                  <option value="">Select status</option>
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Priority</label>
                <select 
                  className="form-input"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as any }))}
                >
                  <option value="">Select priority</option>
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea 
                  className="textarea"
                  value={editForm.resolution_notes || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, resolution_notes: e.target.value }))}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignModal && selectedTicket && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Ticket</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label className="form-label">Select Agent</label>
                {agents
                  .filter(agent => agent.status === 'AVAILABLE')
                  .map(agent => (
                    <button
                      key={agent.id}
                      className="btn btn-secondary"
                      style={{ display: 'block', width: '100%', marginBottom: '0.5rem' }}
                      onClick={() => handleAssignTicket(agent.id)}
                    >
                      {agent.name} ({agent.tier}) - {agent.active_tickets} active tickets
                    </button>
                  ))}
                {agents.filter(agent => agent.status === 'AVAILABLE').length === 0 && (
                  <p>No available agents</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showEscalateModal && selectedTicket && (
        <div className="modal-overlay" onClick={() => setShowEscalateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Escalate Ticket</h2>
              <button className="modal-close" onClick={() => setShowEscalateModal(false)}>×</button>
            </div>
            <form onSubmit={handleEscalateTicket} className="modal-content">
              <div className="form-group">
                <label className="form-label">Escalation Reason *</label>
                <textarea 
                  className="textarea"
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  placeholder="Explain why this ticket needs escalation..."
                  required
                />
              </div>
              
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEscalateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Escalate Ticket</button>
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