import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_tickets, 
  create_ticket, 
  update_ticket, 
  assign_ticket, 
  get_agents, 
  get_categories 
} from '../api-client';
import type { 
  TicketResponse, 
  TicketCreateRequest, 
  TicketListParams, 
  AgentResponse, 
  CategoryResponse 
} from '../types';
import { 
  TICKET_STATUS_OPTIONS, 
  PRIORITY_OPTIONS, 
  PRIMARY_CATEGORY_OPTIONS, 
  URGENCY_OPTIONS, 
  PREFERRED_CONTACT_OPTIONS 
} from '../types';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<TicketCreateRequest>({
    requester_name: '',
    requester_email: '',
    requester_phone: '',
    department: '',
    title: '',
    description: '',
    primary_category: 'hardware',
    affected_system: '',
    impact: 1,
  });

  useEffect(() => {
    loadTickets();
    loadAgents();
    loadCategories();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const data = await get_tickets(filters);
      setTickets(data.tickets);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAgents = async () => {
    try {
      const data = await get_agents();
      setAgents(data.agents);
    } catch (err) {
      console.error('Failed to load agents:', err);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newTicket = await create_ticket(createForm);
      setTickets([newTicket, ...tickets]);
      setShowCreateModal(false);
      setCreateForm({
        requester_name: '',
        requester_email: '',
        requester_phone: '',
        department: '',
        title: '',
        description: '',
        primary_category: 'hardware',
        affected_system: '',
        impact: 1,
      });
      setToast('Ticket created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (ticketId: string, status: string) => {
    try {
      const updatedTicket = await update_ticket(ticketId, { status: status as any });
      setTickets(tickets.map(t => t.id === ticketId ? updatedTicket : t));
      setToast('Status updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handlePriorityChange = async (ticketId: string, priority: number) => {
    try {
      const updatedTicket = await update_ticket(ticketId, { priority });
      setTickets(tickets.map(t => t.id === ticketId ? updatedTicket : t));
      setToast('Priority updated');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleAssignTicket = async (agentId: string) => {
    if (!selectedTicketId) return;
    try {
      const updatedTicket = await assign_ticket(selectedTicketId, agentId);
      setTickets(tickets.map(t => t.id === selectedTicketId ? updatedTicket : t));
      setShowAssignModal(false);
      setSelectedTicketId(null);
      setToast('Ticket assigned successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const renderStatusBadge = (status: string) => (
    <span className={`badge badge-status-${status}`}>{status}</span>
  );

  const renderPriorityBadge = (priority: number) => (
    <span className={`badge badge-priority-${priority}`}>P{priority}</span>
  );

  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    { key: 'requester_name', header: 'Requester' },
    { key: 'primary_category', header: 'Category' },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => renderPriorityBadge(value as number)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => renderStatusBadge(value as string)
    },
    { 
      key: 'assigned_agent_name', 
      header: 'Assigned Agent',
      render: (value) => value || 'Unassigned'
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSelectedTicketId(row.id);
              setShowAssignModal(true);
            }}
          >
            Assign
          </button>
        </div>
      )
    }
  ];

  if (loading) return <div className="loading">Loading tickets...</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <p className="page-description">Manage IT support tickets</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
          >
            <option value="">All</option>
            {TICKET_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Priority</label>
          <select
            className="select"
            value={filters.priority || ''}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">All</option>
            {PRIORITY_OPTIONS.map(priority => (
              <option key={priority} value={priority}>P{priority}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value || undefined })}
          >
            <option value="">All</option>
            {PRIMARY_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Assigned Agent</label>
          <select
            className="select"
            value={filters.assigned_agent_id || ''}
            onChange={(e) => setFilters({ ...filters, assigned_agent_id: e.target.value || undefined })}
          >
            <option value="">All</option>
            {agents.map(agent => (
              <option key={agent.id} value={agent.id}>{agent.name}</option>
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
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Ticket
        </button>
      </div>

      {tickets.length === 0 ? (
        <div className="empty-state">
          <h3>No tickets found</h3>
          <p>Create a new ticket to get started</p>
        </div>
      ) : (
        <DataTable data={tickets} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Ticket</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateTicket}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Requester Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.requester_name}
                    onChange={(e) => setCreateForm({ ...createForm, requester_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={createForm.requester_email}
                    onChange={(e) => setCreateForm({ ...createForm, requester_email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Phone *</label>
                  <input
                    type="tel"
                    className="form-input"
                    required
                    value={createForm.requester_phone}
                    onChange={(e) => setCreateForm({ ...createForm, requester_phone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.department}
                    onChange={(e) => setCreateForm({ ...createForm, department: e.target.value })}
                  />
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
                  <label className="form-label">Primary Category *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.primary_category}
                    onChange={(e) => setCreateForm({ ...createForm, primary_category: e.target.value as any })}
                  >
                    {PRIMARY_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Affected System *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.affected_system}
                    onChange={(e) => setCreateForm({ ...createForm, affected_system: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Impact Level *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.impact}
                    onChange={(e) => setCreateForm({ ...createForm, impact: Number(e.target.value) })}
                  >
                    {PRIORITY_OPTIONS.map(level => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Urgency</label>
                  <select
                    className="form-select"
                    value={createForm.urgency || ''}
                    onChange={(e) => setCreateForm({ ...createForm, urgency: e.target.value as any || undefined })}
                  >
                    <option value="">Select urgency</option>
                    {URGENCY_OPTIONS.map(urgency => (
                      <option key={urgency} value={urgency}>{urgency}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Preferred Contact</label>
                  <select
                    className="form-select"
                    value={createForm.preferred_contact || ''}
                    onChange={(e) => setCreateForm({ ...createForm, preferred_contact: e.target.value as any || undefined })}
                  >
                    <option value="">Select contact method</option>
                    {PREFERRED_CONTACT_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.location || ''}
                    onChange={(e) => setCreateForm({ ...createForm, location: e.target.value || undefined })}
                  />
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

      {showAssignModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Assign Agent</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select Agent</label>
                <select
                  className="form-select"
                  onChange={(e) => {
                    if (e.target.value) {
                      handleAssignTicket(e.target.value);
                    }
                  }}
                  defaultValue=""
                >
                  <option value="">Choose an agent...</option>
                  {agents.filter(agent => agent.status === 'available').map(agent => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name} - {agent.team_name} (Workload: {agent.current_workload})
                    </option>
                  ))}
                </select>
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
        <div className="toast success">
          {toast}
        </div>
      )}
    </div>
  );
}