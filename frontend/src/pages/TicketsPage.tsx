import { useState, useEffect } from 'react';
import { get_tickets, get_teams, create_ticket, update_ticket } from '../api-client';
import type { 
  TicketResponse, 
  TicketListParams, 
  TicketCreateRequest, 
  TicketUpdateRequest, 
  TeamResponse 
} from '../types';
import { 
  STATUS_OPTIONS, 
  CATEGORY_OPTIONS, 
  PRIORITY_OPTIONS, 
  IMPACT_OPTIONS, 
  URGENCY_OPTIONS 
} from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true
  });

  const [createForm, setCreateForm] = useState<TicketCreateRequest>({
    requester_email: '',
    requester_phone: '',
    title: '',
    description: '',
    impact: 'single_user',
    urgency: 'medium'
  });

  const [editForm, setEditForm] = useState<TicketUpdateRequest>({});

  const loadData = async (filterParams = filters) => {
    try {
      setLoading(true);
      const [ticketsData, teamsData] = await Promise.all([
        get_tickets(filterParams),
        get_teams()
      ]);
      setTickets(ticketsData.items);
      setTeams(teamsData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof TicketListParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      handleFilterChange('search', value || undefined);
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await create_ticket(createForm);
      setShowCreateModal(false);
      setCreateForm({
        requester_email: '',
        requester_phone: '',
        title: '',
        description: '',
        impact: 'single_user',
        urgency: 'medium'
      });
      setToast('Ticket created successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    try {
      setUpdating(true);
      await update_ticket(selectedTicket.id, editForm);
      setShowEditModal(false);
      setSelectedTicket(null);
      setEditForm({});
      setToast('Ticket updated successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUpdating(false);
    }
  };

  const openEditModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setEditForm({
      status: ticket.status,
      assigned_team_id: ticket.assigned_team_id,
      assigned_agent: ticket.assigned_agent,
      priority: ticket.priority,
      resolution: ticket.resolution,
      internal_notes: ''
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getBadgeClass = (type: string, value: string) => {
    return `badge badge-${value.replace('_', '')}`;
  };

  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'title', header: 'Title' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={getBadgeClass('status', String(value))}>{String(value)}</span>
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => value ? <span className={getBadgeClass('priority', String(value))}>{String(value)}</span> : '-'
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => value ? String(value) : '-'
    },
    {
      key: 'assigned_team_name',
      header: 'Team',
      render: (value) => value ? String(value) : 'Unassigned'
    },
    { key: 'requester_email', header: 'Requester' },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-small btn-primary" onClick={(e) => { e.stopPropagation(); openEditModal(row); }}>
            Edit
          </button>
        </div>
      )
    }
  ];

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  if (loading) return <div className="loading">Loading tickets...</div>;

  return (
    <div>
      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Support Tickets</h1>
        <p className="page-subtitle">Manage and track customer support requests</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters-section">
        <div className="collapsible-header" onClick={() => toggleSection('filters')}>
          <h3>Filters</h3>
          <span>{openSections.filters ? '−' : '+'}</span>
        </div>
        {openSections.filters && (
          <div className="collapsible-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="form-label">Search</label>
                <input
                  type="text"
                  className="form-input search-input"
                  placeholder="Search tickets..."
                  onChange={(e) => handleSearchChange(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  multiple
                  value={filters.status || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value);
                    handleFilterChange('status', values.length ? values : undefined);
                  }}
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  multiple
                  value={filters.category || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value);
                    handleFilterChange('category', values.length ? values : undefined);
                  }}
                >
                  {CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  multiple
                  value={filters.priority || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value);
                    handleFilterChange('priority', values.length ? values : undefined);
                  }}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Team</label>
                <select
                  className="form-select"
                  value={filters.assigned_team || ''}
                  onChange={(e) => handleFilterChange('assigned_team', e.target.value || undefined)}
                >
                  <option value="">All Teams</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="section-actions">
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          Create Ticket
        </button>
      </div>

      <DataTable data={tickets} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Ticket</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Requester Email *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={createForm.requester_email}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, requester_email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Requester Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  value={createForm.requester_phone}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, requester_phone: e.target.value }))}
                />
              </div>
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
                <label className="form-label">Impact *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.impact}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, impact: e.target.value as any }))}
                >
                  {IMPACT_OPTIONS.map(impact => (
                    <option key={impact} value={impact}>{impact}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Urgency *</label>
                <select
                  className="form-select"
                  required
                  value={createForm.urgency}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, urgency: e.target.value as any }))}
                >
                  {URGENCY_OPTIONS.map(urgency => (
                    <option key={urgency} value={urgency}>{urgency}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={createForm.category || ''}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as any || undefined }))}
                >
                  <option value="">Select Category</option>
                  {CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && selectedTicket && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket #{selectedTicket.ticket_number}</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-select"
                  value={editForm.status || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as any || undefined }))}
                >
                  <option value="">Keep Current</option>
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Team</label>
                <select
                  className="form-select"
                  value={editForm.assigned_team_id || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, assigned_team_id: e.target.value || undefined }))}
                >
                  <option value="">Unassigned</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Agent</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.assigned_agent || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, assigned_agent: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as any || undefined }))}
                >
                  <option value="">Keep Current</option>
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Resolution</label>
                <textarea
                  className="form-textarea"
                  value={editForm.resolution || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, resolution: e.target.value || undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Internal Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.internal_notes || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, internal_notes: e.target.value || undefined }))}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={updating}>
                  {updating ? 'Updating...' : 'Update Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}