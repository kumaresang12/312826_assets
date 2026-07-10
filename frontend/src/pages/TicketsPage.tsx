import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_tickets, create_ticket, update_ticket, delete_ticket, get_customers, get_agents } from '../api-client';
import type { TicketResponse, TicketListParams, TicketRequest, CustomerResponse, AgentResponse, TicketUpdateRequest, TicketStatus, Priority } from '../types';
import { TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS, TICKET_CATEGORY_OPTIONS, CHANNEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTicket, setEditingTicket] = useState<TicketResponse | null>(null);
  const [createForm, setCreateForm] = useState<TicketRequest>({
    customer_id: '',
    category: 'Technical Support',
    description: '',
    priority: 'Medium',
    channel: 'Email'
  });
  const [editForm, setEditForm] = useState<TicketUpdateRequest>({});
  const [filters, setFilters] = useState<TicketListParams>({});
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const loadTickets = async (params: TicketListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_tickets(params);
      setTickets(data.tickets);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const data = await get_customers();
      setCustomers(data.customers);
    } catch (e) {
      console.error('Failed to load customers:', e);
    }
  };

  const loadAgents = async () => {
    try {
      const data = await get_agents();
      setAgents(data.agents);
    } catch (e) {
      console.error('Failed to load agents:', e);
    }
  };

  useEffect(() => {
    const initialFilters: TicketListParams = {};
    const status = searchParams.get('status');
    if (status) initialFilters.status = status as TicketStatus;
    setFilters(initialFilters);
    loadTickets(initialFilters);
    loadCustomers();
    loadAgents();
  }, [searchParams]);

  useEffect(() => {
    loadTickets(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof TicketListParams, value: string) => {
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
      const newTicket = await create_ticket(createForm);
      setTickets([newTicket, ...tickets]);
      setShowCreateModal(false);
      setCreateForm({
        customer_id: '',
        category: 'Technical Support',
        description: '',
        priority: 'Medium',
        channel: 'Email'
      });
      setToast('Ticket created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTicket) return;
    try {
      const updatedTicket = await update_ticket(editingTicket.id, editForm);
      setTickets(tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowEditModal(false);
      setEditingTicket(null);
      setEditForm({});
      setToast('Ticket updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this ticket?')) return;
    try {
      await delete_ticket(id);
      setTickets(tickets.filter(t => t.id !== id));
      setToast('Ticket deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (ticket: TicketResponse) => {
    setEditingTicket(ticket);
    setEditForm({
      status: ticket.status,
      agent_id: ticket.agent_id,
      priority: ticket.priority,
      resolution_notes: ticket.resolution_notes,
      internal_notes: ticket.internal_notes
    });
    setShowEditModal(true);
  };

  const handleStatusClick = async (ticket: TicketResponse, newStatus: TicketStatus) => {
    try {
      const updatedTicket = await update_ticket(ticket.id, { status: newStatus });
      setTickets(tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setToast('Status updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handlePriorityClick = async (ticket: TicketResponse, newPriority: Priority) => {
    try {
      const updatedTicket = await update_ticket(ticket.id, { priority: newPriority });
      setTickets(tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setToast('Priority updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusClass = (status: TicketStatus) => {
    return `status-pill status-${status.toLowerCase().replace(/\s+/g, '-')}`;
  };

  const getPriorityClass = (priority: Priority) => {
    return `priority-badge priority-${priority.toLowerCase()}`;
  };

  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'subject', header: 'Subject' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <span className={getStatusClass(value as TicketStatus)}>
          {value as string}
        </span>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value, row) => (
        <span className={getPriorityClass(value as Priority)}>
          {value as string}
        </span>
      )
    },
    { key: 'category', header: 'Category' },
    { key: 'agent_name', header: 'Agent', render: (value) => value || 'Unassigned' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'sla_due_at',
      header: 'SLA Due',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          <button className="button secondary" onClick={() => navigate(`/tickets/${row.id}`)}>
            Details
          </button>
          <button className="icon-button" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="icon-button" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <div className="page-actions">
          <button className="button" onClick={() => setShowCreateModal(true)}>
            + New Ticket
          </button>
          <button className="button secondary" onClick={() => loadTickets(filters)}>
            Refresh
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="form-group">
          <input
            type="text"
            className="form-input"
            placeholder="Search tickets..."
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
            {TICKET_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.priority || ''}
            onChange={(e) => handleFilterChange('priority', e.target.value)}
          >
            <option value="">All Priority</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {TICKET_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <select
            className="form-select"
            value={filters.agent_id || ''}
            onChange={(e) => handleFilterChange('agent_id', e.target.value)}
          >
            <option value="">All Agents</option>
            {agents.map(agent => (
              <option key={agent.id} value={agent.id}>{agent.name}</option>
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
        data={tickets}
        columns={columns}
        loading={loading}
        emptyMessage="No tickets found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Ticket</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleCreateSubmit}>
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
                      <option key={customer.id} value={customer.id}>{customer.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.subject || ''}
                    onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.category}
                    onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
                  >
                    {TICKET_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value as any })}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Channel *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.channel}
                    onChange={(e) => setCreateForm({ ...createForm, channel: e.target.value as any })}
                  >
                    {CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel}</option>
                    ))}
                  </select>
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
                <div className="form-actions">
                  <button type="button" className="button secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button">
                    Create Ticket
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingTicket && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Ticket</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <form className="form" onSubmit={handleEditSubmit}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value as any })}
                  >
                    <option value="">Keep Current</option>
                    {TICKET_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Agent</label>
                  <select
                    className="form-select"
                    value={editForm.agent_id || ''}
                    onChange={(e) => setEditForm({ ...editForm, agent_id: e.target.value || null })}
                  >
                    <option value="">Unassigned</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as any })}
                  >
                    <option value="">Keep Current</option>
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.resolution_notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Internal Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.internal_notes || ''}
                    onChange={(e) => setEditForm({ ...editForm, internal_notes: e.target.value })}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="button secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="button">
                    Update Ticket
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