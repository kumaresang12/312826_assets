import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_tickets, create_ticket, update_ticket, escalate_ticket, get_customers } from '../api-client';
import type { TicketResponse, TicketListParams, TicketCreateRequest, TicketUpdateRequest, CustomerResponse, Priority, TicketStatus, ProductCategory, Environment, CustomerTier } from '../types';
import { PRIORITY_OPTIONS, TICKET_STATUS_OPTIONS, PRODUCT_CATEGORY_OPTIONS, ENVIRONMENT_OPTIONS, CUSTOMER_TIER_OPTIONS } from '../types';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  const [createForm, setCreateForm] = useState<TicketCreateRequest>({
    customer_id: '',
    issue_summary: '',
    priority: 'P3',
    product_category: 'CORE'
  });
  const [editForm, setEditForm] = useState<TicketUpdateRequest | null>(null);
  const [escalateForm, setEscalateForm] = useState({ reason: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [escalating, setEscalating] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const loadTickets = async (params: TicketListParams = filters) => {
    try {
      setError(null);
      const response = await get_tickets(params);
      setTickets(response.tickets);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomers = async () => {
    try {
      const response = await get_customers({ page_size: 100 });
      setCustomers(response.customers);
    } catch (e) {
      console.error('Failed to load customers:', e);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const initialFilters: TicketListParams = {};
    if (params.get('status')) initialFilters.status = params.get('status')!;
    if (params.get('priority')) initialFilters.priority = [params.get('priority')!];
    if (params.get('assigned_team')) initialFilters.assigned_team = params.get('assigned_team')!;
    if (params.get('customer_tier')) initialFilters.customer_tier = params.get('customer_tier')!;
    if (params.get('search')) initialFilters.search = params.get('search')!;
    setFilters(initialFilters);
    loadTickets(initialFilters);
    loadCustomers();
  }, [location.search]);

  useEffect(() => {
    loadTickets(filters);
  }, [filters]);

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
      await create_ticket(createForm);
      setShowCreateModal(false);
      setCreateForm({
        customer_id: '',
        issue_summary: '',
        priority: 'P3',
        product_category: 'CORE'
      });
      loadTickets();
      setToast('Ticket created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !editForm) return;
    setSubmitting(true);
    try {
      const updated = await update_ticket(selectedTicket.id, editForm);
      setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      setShowEditModal(false);
      setSelectedTicket(null);
      setEditForm(null);
      setToast('Ticket updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setEscalating(selectedTicket.id);
    try {
      const updated = await escalate_ticket(selectedTicket.id, escalateForm);
      setTickets(prev => prev.map(t => t.id === updated.id ? updated : t));
      setShowEscalateModal(false);
      setSelectedTicket(null);
      setEscalateForm({ reason: '', notes: '' });
      setToast('Ticket escalated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setEscalating(null);
    }
  };

  const handleEditClick = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setEditForm({
      status: ticket.status,
      assigned_team: ticket.assigned_team,
      assigned_agent: ticket.assigned_agent,
      priority: ticket.priority,
      resolution_notes: ticket.resolution_notes,
      internal_notes: ticket.internal_notes
    });
    setShowEditModal(true);
  };

  const handleEscalateClick = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setShowEscalateModal(true);
  };

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const isOverdue = date < now;
    const formatted = date.toLocaleString();
    return isOverdue ? 
      <span className="sla-overdue">⚠️ {formatted}</span> : 
      formatted;
  };

  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'issue_summary', header: 'Issue Summary' },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => <span className={`pill pill-${String(value).toLowerCase()}`}>{String(value)}</span>
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => <span className={`pill pill-${String(value).toLowerCase()}`}>{String(value).replace('_', ' ')}</span>
    },
    { key: 'assigned_team', header: 'Team' },
    { 
      key: 'sla_response_due', 
      header: 'Response Due',
      render: (value) => formatDateTime(String(value))
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, ticket) => (
        <div className="actions">
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => navigate(`/tickets/${ticket.id}`)}
          >
            View
          </button>
          <button 
            className="btn btn-sm btn-secondary" 
            onClick={() => handleEditClick(ticket)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-primary" 
            onClick={() => handleEscalateClick(ticket)}
            disabled={escalating === ticket.id}
          >
            {escalating === ticket.id ? 'Escalating...' : 'Escalate'}
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading tickets...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <p className="page-description">Manage support tickets and track resolution progress</p>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="page-actions">
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Ticket
        </button>
        <button className="btn btn-secondary" onClick={() => loadTickets()}>
          Refresh
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="filter-select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {TICKET_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select 
            className="filter-select"
            value={filters.priority?.[0] || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value ? [e.target.value] : undefined }))}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>{priority}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Customer Tier</label>
          <select 
            className="filter-select"
            value={filters.customer_tier || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, customer_tier: e.target.value || undefined }))}
          >
            <option value="">All</option>
            {CUSTOMER_TIER_OPTIONS.map(tier => (
              <option key={tier} value={tier}>{tier}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Team</label>
          <input 
            type="text" 
            className="filter-input"
            placeholder="Assigned team"
            value={filters.assigned_team || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, assigned_team: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input 
            type="text" 
            className="filter-input"
            placeholder="Search tickets"
            value={filters.search || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
      </div>

      <DataTable 
        data={tickets} 
        columns={columns} 
        emptyMessage="No tickets found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Create New Ticket</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select 
                  className="form-select" 
                  required
                  value={createForm.customer_id}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, customer_id: e.target.value }))}
                >
                  <option value="">Select customer</option>
                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} - {customer.company}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Issue Summary *</label>
                <input 
                  type="text" 
                  className="form-input" 
                  required
                  maxLength={500}
                  value={createForm.issue_summary}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, issue_summary: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea 
                  className="form-textarea"
                  maxLength={2000}
                  value={createForm.description || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select 
                  className="form-select" 
                  required
                  value={createForm.priority}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as Priority }))}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Product Category *</label>
                <select 
                  className="form-select" 
                  required
                  value={createForm.product_category}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, product_category: e.target.value as ProductCategory }))}
                >
                  {PRODUCT_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Affected Users Count</label>
                <input 
                  type="number" 
                  className="form-input"
                  min="0"
                  value={createForm.affected_users_count || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, affected_users_count: Number(e.target.value) || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Revenue Impact per Hour</label>
                <input 
                  type="number" 
                  className="form-input"
                  min="0"
                  step="0.01"
                  value={createForm.revenue_impact_per_hour || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, revenue_impact_per_hour: Number(e.target.value) || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Environment</label>
                <select 
                  className="form-select"
                  value={createForm.environment || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, environment: e.target.value as Environment || undefined }))}
                >
                  <option value="">Select environment</option>
                  {ENVIRONMENT_OPTIONS.map(env => (
                    <option key={env} value={env}>{env}</option>
                  ))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTicket && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Edit Ticket</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select 
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, status: e.target.value as TicketStatus || undefined }))}
                >
                  <option value="">Select status</option>
                  {TICKET_STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.assigned_team || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, assigned_team: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Agent</label>
                <input 
                  type="text" 
                  className="form-input"
                  maxLength={100}
                  value={editForm.assigned_agent || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, assigned_agent: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select 
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, priority: e.target.value as Priority || undefined }))}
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
                  className="form-textarea"
                  maxLength={2000}
                  value={editForm.resolution_notes || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, resolution_notes: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Internal Notes</label>
                <textarea 
                  className="form-textarea"
                  maxLength={2000}
                  value={editForm.internal_notes || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev!, internal_notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Updating...' : 'Update Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEscalateModal && selectedTicket && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Escalate Ticket</h3>
              <button className="modal-close" onClick={() => setShowEscalateModal(false)}>×</button>
            </div>
            <form onSubmit={handleEscalateSubmit}>
              <div className="form-group">
                <label className="form-label">Reason *</label>
                <textarea 
                  className="form-textarea"
                  required
                  maxLength={500}
                  value={escalateForm.reason}
                  onChange={(e) => setEscalateForm(prev => ({ ...prev, reason: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Additional Notes</label>
                <textarea 
                  className="form-textarea"
                  maxLength={1000}
                  value={escalateForm.notes}
                  onChange={(e) => setEscalateForm(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEscalateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger" disabled={!!escalating}>
                  {escalating ? 'Escalating...' : 'Escalate Ticket'}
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