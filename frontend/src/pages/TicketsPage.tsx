import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_tickets, 
  create_ticket, 
  update_ticket, 
  assign_ticket, 
  get_customers, 
  get_agents 
} from '../api-client';
import type { 
  TicketResponse, 
  TicketListParams, 
  CreateTicketRequest, 
  UpdateTicketRequest,
  CustomerResponse,
  AgentResponse
} from '../types';
import { 
  STATUS_OPTIONS, 
  PRIORITY_OPTIONS, 
  ACCOUNT_TIER_OPTIONS, 
  SEVERITY_OPTIONS, 
  IMPACT_OPTIONS, 
  CHANNEL_OPTIONS 
} from '../types';

export default function TicketsPage() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  const [assigningTicket, setAssigningTicket] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<TicketListParams>({
    page: 1,
    page_size: 20,
    sort_by: 'created_at',
    order: 'desc'
  });

  const [createForm, setCreateForm] = useState<CreateTicketRequest>({
    customer_id: '',
    title: '',
    description: '',
    severity: 'medium',
    impact: 'medium',
    channel: 'web'
  });

  const [editForm, setEditForm] = useState<UpdateTicketRequest | null>(null);

  useEffect(() => {
    loadData();
  }, [filters]);

  useEffect(() => {
    loadCustomers();
    loadAgents();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadData = async () => {
    try {
      setLoading(true);
      const response = await get_tickets(filters);
      setTickets(response.tickets);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await get_customers();
      setCustomers(response.customers);
    } catch (err) {
      console.error('Failed to load customers:', err);
    }
  };

  const loadAgents = async () => {
    try {
      const response = await get_agents();
      setAgents(response.agents);
    } catch (err) {
      console.error('Failed to load agents:', err);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTicket = await create_ticket(createForm);
      setTickets([newTicket, ...tickets]);
      setShowCreateModal(false);
      setCreateForm({
        customer_id: '',
        title: '',
        description: '',
        severity: 'medium',
        impact: 'medium',
        channel: 'web'
      });
      setToast('Ticket created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !editForm) return;

    try {
      const updatedTicket = await update_ticket(selectedTicket.id, editForm);
      setTickets(tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowEditModal(false);
      setSelectedTicket(null);
      setEditForm(null);
      setToast('Ticket updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleAssignTicket = async (agentId: string) => {
    if (!selectedTicket) return;

    try {
      setAssigningTicket(selectedTicket.id);
      const updatedTicket = await assign_ticket(selectedTicket.id, { assigned_to: agentId });
      setTickets(tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowAssignModal(false);
      setSelectedTicket(null);
      setToast('Ticket assigned successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setAssigningTicket(null);
    }
  };

  const handleStatusChange = async (ticketId: string, status: TicketResponse['status']) => {
    try {
      setUpdatingStatus(ticketId);
      const updatedTicket = await update_ticket(ticketId, { status });
      setTickets(tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const openEditModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      resolution: ticket.resolution,
      assigned_to: ticket.assigned_to
    });
    setShowEditModal(true);
  };

  const openAssignModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setShowAssignModal(true);
  };

  const columns: Column<TicketResponse>[] = [
    {
      key: 'ticket_number',
      header: 'Ticket #',
      render: (value, row) => (
        <span className="link" onClick={() => navigate(`/tickets/${row.id}`)}>
          {String(value)}
        </span>
      )
    },
    { key: 'title', header: 'Title' },
    { key: 'customer_name', header: 'Customer' },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`badge badge-${String(value).toLowerCase()}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value as TicketResponse['status'])}
          disabled={updatingStatus === row.id}
          className="select"
          style={{ minWidth: 'auto', fontSize: '12px', padding: '2px 4px' }}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      )
    },
    {
      key: 'sla_status',
      header: 'SLA',
      render: (value) => (
        <div className={`sla-indicator sla-${String(value)}`}>
          <div className="sla-dot"></div>
          {String(value).replace('_', ' ')}
        </div>
      )
    },
    { key: 'assigned_agent_name', header: 'Assigned To' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => openAssignModal(row)}>
            Assign
          </button>
        </div>
      )
    }
  ];

  if (loading) {
    return <div className="loading">Loading tickets...</div>;
  }

  return (
    <div>
      {error && <div className="error">{error}</div>}
      
      <div className="card">
        <div className="card-header">
          <div className="card-title">Support Tickets</div>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + New Ticket
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search tickets..."
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              />
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as TicketResponse['status'] || undefined, page: 1 })}
              >
                <option value="">All</option>
                {STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Priority</label>
              <select
                className="select"
                value={filters.priority || ''}
                onChange={(e) => setFilters({ ...filters, priority: e.target.value as TicketResponse['priority'] || undefined, page: 1 })}
              >
                <option value="">All</option>
                {PRIORITY_OPTIONS.map(priority => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Account Tier</label>
              <select
                className="select"
                value={filters.account_tier || ''}
                onChange={(e) => setFilters({ ...filters, account_tier: e.target.value as TicketResponse['customer_tier'] || undefined, page: 1 })}
              >
                <option value="">All</option>
                {ACCOUNT_TIER_OPTIONS.map(tier => (
                  <option key={tier} value={tier}>{tier}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Assigned Agent</label>
              <select
                className="select"
                value={filters.assigned_to || ''}
                onChange={(e) => setFilters({ ...filters, assigned_to: e.target.value || undefined, page: 1 })}
              >
                <option value="">All</option>
                {agents.map(agent => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable data={tickets} columns={columns} />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Create New Ticket</div>
              <button onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateTicket}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.customer_id}
                    onChange={(e) => setCreateForm({ ...createForm, customer_id: e.target.value })}
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>{customer.name} - {customer.company}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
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
                <div className="form-group">
                  <label className="form-label">Severity *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.severity}
                    onChange={(e) => setCreateForm({ ...createForm, severity: e.target.value as CreateTicketRequest['severity'] })}
                  >
                    {SEVERITY_OPTIONS.map(severity => (
                      <option key={severity} value={severity}>{severity}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Impact *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.impact}
                    onChange={(e) => setCreateForm({ ...createForm, impact: e.target.value as CreateTicketRequest['impact'] })}
                  >
                    {IMPACT_OPTIONS.map(impact => (
                      <option key={impact} value={impact}>{impact}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Channel</label>
                  <select
                    className="form-select"
                    value={createForm.channel}
                    onChange={(e) => setCreateForm({ ...createForm, channel: e.target.value as CreateTicketRequest['channel'] })}
                  >
                    {CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTicket && editForm && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Edit Ticket</div>
              <button onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditTicket}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as UpdateTicketRequest['status'] })}
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.resolution || ''}
                    onChange={(e) => setEditForm({ ...editForm, resolution: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignModal && selectedTicket && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowAssignModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Assign Ticket</div>
              <button onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select Agent</label>
                {agents.filter(agent => agent.status === 'active').map(agent => (
                  <button
                    key={agent.id}
                    className="btn btn-secondary"
                    style={{ display: 'block', width: '100%', marginBottom: '8px', textAlign: 'left' }}
                    onClick={() => handleAssignTicket(agent.id)}
                    disabled={assigningTicket === selectedTicket.id}
                  >
                    {agent.name} - {agent.role} ({agent.active_tickets} active tickets)
                  </button>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>
                Cancel
              </button>
            </div>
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