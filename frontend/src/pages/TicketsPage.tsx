import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_tickets, create_ticket, update_ticket, assign_ticket, resolve_ticket, get_agents, get_customers } from '../api-client';
import { TicketResponse, TicketCreateRequest, TicketUpdateRequest, TicketListParams, AgentResponse, CustomerResponse, STATUS_OPTIONS, PRIORITY_OPTIONS, CUSTOMER_TIER_OPTIONS, CHANNEL_OPTIONS, RESOLUTION_CATEGORY_OPTIONS } from '../types';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketListParams>({});
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  const [createForm, setCreateForm] = useState<TicketCreateRequest>({
    title: '',
    description: '',
    customer_id: '',
    priority: 'p3',
    category: '',
    channel: 'portal'
  });
  const [editForm, setEditForm] = useState<TicketUpdateRequest>({});
  const [assignForm, setAssignForm] = useState({ assigned_to: '' });
  const [resolveForm, setResolveForm] = useState({ resolution_category: 'self_service', resolution_notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadData = async (params: TicketListParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await get_tickets({ ...params, page: pagination.page, page_size: pagination.page_size });
      setTickets(response.tickets);
      setPagination(prev => ({ ...prev, total: response.total }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAgentsAndCustomers = async () => {
    try {
      const [agentsRes, customersRes] = await Promise.all([
        get_agents(),
        get_customers()
      ]);
      setAgents(agentsRes.agents);
      setCustomers(customersRes.customers);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters, pagination.page]);

  useEffect(() => {
    loadAgentsAndCustomers();
  }, []);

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
      const newTicket = await create_ticket(createForm);
      setTickets(prev => [newTicket, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        title: '',
        description: '',
        customer_id: '',
        priority: 'p3',
        category: '',
        channel: 'portal'
      });
      setToast('Ticket created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSubmitting(true);
    try {
      const updatedTicket = await update_ticket(selectedTicket.id, editForm);
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowEditModal(false);
      setSelectedTicket(null);
      setEditForm({});
      setToast('Ticket updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSubmitting(true);
    try {
      const updatedTicket = await assign_ticket(selectedTicket.id, assignForm);
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowAssignModal(false);
      setSelectedTicket(null);
      setAssignForm({ assigned_to: '' });
      setToast('Ticket assigned successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSubmitting(true);
    try {
      const updatedTicket = await resolve_ticket(selectedTicket.id, resolveForm);
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setShowResolveModal(false);
      setSelectedTicket(null);
      setResolveForm({ resolution_category: 'self_service', resolution_notes: '' });
      setToast('Ticket resolved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (ticket: TicketResponse, newStatus: string) => {
    setUpdatingId(ticket.id);
    try {
      const updatedTicket = await update_ticket(ticket.id, { status: newStatus as any });
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setToast('Status updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePriorityChange = async (ticket: TicketResponse, newPriority: string) => {
    setUpdatingId(ticket.id);
    try {
      const updatedTicket = await update_ticket(ticket.id, { priority: newPriority as any });
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t));
      setToast('Priority updated');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAssign = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setAssignForm({ assigned_to: ticket.assigned_to || '' });
    setShowAssignModal(true);
  };

  const handleResolve = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setShowResolveModal(true);
  };

  const openEditModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
      category: ticket.category,
      subcategory: ticket.subcategory,
      status: ticket.status,
      assigned_to: ticket.assigned_to,
      tags: ticket.tags
    });
    setShowEditModal(true);
  };

  const getStatusBadgeClass = (status: string) => `badge badge-${status.replace('_', '-')}`;
  const getPriorityBadgeClass = (priority: string) => `badge badge-${priority}`;
  const getTierBadgeClass = (tier: string) => `badge badge-${tier}`;

  const columns: Column<TicketResponse>[] = [
    {
      key: 'ticket_number',
      header: 'Ticket #',
      render: (value) => (
        <span className="ticket-number">{String(value)}</span>
      )
    },
    { key: 'title', header: 'Title' },
    { key: 'customer_name', header: 'Customer' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className="form-select"
          disabled={updatingId === row.id}
        >
          {STATUS_OPTIONS.map(status => (
            <option key={status} value={status}>{status.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value, row) => (
        <select
          value={String(value)}
          onChange={(e) => handlePriorityChange(row, e.target.value)}
          className="form-select"
          disabled={updatingId === row.id}
        >
          {PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority.toUpperCase()}</option>
          ))}
        </select>
      )
    },
    { key: 'assigned_agent_name', header: 'Assigned To', render: (value) => String(value || 'Unassigned') },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'sla_due_at',
      header: 'SLA Due',
      render: (value, row) => {
        if (!value) return '-';
        const date = new Date(String(value)).toLocaleDateString();
        return (
          <span className={row.sla_breached ? 'sla-breached' : ''}>
            {date}
          </span>
        );
      }
    },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="action-buttons">
          <button
            onClick={() => handleAssign(row)}
            className="btn btn-sm btn-secondary"
            disabled={assigningId === String(value)}
          >
            Assign
          </button>
          <button
            onClick={() => openEditModal(row)}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          {row.status !== 'resolved' && row.status !== 'closed' && (
            <button
              onClick={() => handleResolve(row)}
              className="btn btn-sm btn-primary"
              disabled={resolvingId === String(value)}
            >
              Resolve
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <div className="action-buttons">
          <button onClick={() => loadData(filters)} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Ticket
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
              placeholder="Search tickets..."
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
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select
              className="form-select"
              value={filters.priority || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value as any || undefined }))}
            >
              <option value="">All</option>
              {PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority.toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Customer Tier</label>
            <select
              className="form-select"
              value={filters.customer_tier || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, customer_tier: e.target.value as any || undefined }))}
            >
              <option value="">All</option>
              {CUSTOMER_TIER_OPTIONS.map(tier => (
                <option key={tier} value={tier}>{tier}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Assigned To</label>
            <select
              className="form-select"
              value={filters.assigned_to || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, assigned_to: e.target.value || undefined }))}
            >
              <option value="">All</option>
              {agents.map(agent => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <DataTable
        data={tickets}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No tickets found"
      />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Ticket</h2>
              <button onClick={() => setShowCreateModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.title}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.customer_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, customer_id: e.target.value }))}
                >
                  <option value="">Select Customer</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>{customer.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.priority}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.category}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Channel</label>
                <select
                  className="form-select"
                  value={createForm.channel}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, channel: e.target.value as any }))}
                >
                  {CHANNEL_OPTIONS.map(channel => (
                    <option key={channel} value={channel}>{channel.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Creating...' : 'Create Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTicket && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button onClick={() => setShowEditModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as any || undefined }))}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.category || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Updating...' : 'Update Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignModal && selectedTicket && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Assign Ticket</h2>
              <button onClick={() => setShowAssignModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="form-group">
                <label className="form-label">Assign To</label>
                <select
                  className="form-select"
                  value={assignForm.assigned_to}
                  onChange={(e) => setAssignForm({ assigned_to: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {agents.filter(a => a.status === 'active').map(agent => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name} ({agent.current_ticket_count}/{agent.max_concurrent_tickets})
                    </option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowAssignModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Assigning...' : 'Assign'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showResolveModal && selectedTicket && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Resolve Ticket</h2>
              <button onClick={() => setShowResolveModal(false)} className="modal-close">&times;</button>
            </div>
            <form onSubmit={handleResolveSubmit}>
              <div className="form-group">
                <label className="form-label">Resolution Category</label>
                <select
                  className="form-select"
                  value={resolveForm.resolution_category}
                  onChange={(e) => setResolveForm(prev => ({ ...prev, resolution_category: e.target.value }))}
                >
                  {RESOLUTION_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea
                  className="form-textarea"
                  required
                  minLength={10}
                  value={resolveForm.resolution_notes}
                  onChange={(e) => setResolveForm(prev => ({ ...prev, resolution_notes: e.target.value }))}
                  placeholder="Provide details about the resolution..."
                />
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowResolveModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn btn-primary">
                  {submitting ? 'Resolving...' : 'Resolve Ticket'}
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