import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_tickets, create_ticket, update_ticket, update_ticket_status, get_agents } from '../api-client';
import type { TicketResponse, TicketListParams, CreateTicketRequest, AgentResponse } from '../types';
import { CUSTOMER_SEGMENT_OPTIONS, SUPPORT_TIER_OPTIONS, CATEGORY_OPTIONS, PRIORITY_OPTIONS, STATUS_OPTIONS, CONTACT_METHOD_OPTIONS } from '../types';

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);
  
  const [filters, setFilters] = useState<TicketListParams>({
    page: 1,
    page_size: 20
  });
  
  const [createForm, setCreateForm] = useState<CreateTicketRequest>({
    account_id: '',
    customer_segment: 'enterprise',
    support_tier: 'standard',
    category: 'technical',
    priority: 'medium_p3',
    title: '',
    description: '',
    contact_name: '',
    contact_email: '',
    preferred_contact_method: 'email'
  });

  const [editForm, setEditForm] = useState<Partial<TicketResponse>>({});

  const loadTickets = async () => {
    try {
      setLoading(true);
      const response = await get_tickets(filters);
      setTickets(response.data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAgents = async () => {
    try {
      const response = await get_agents({ status: 'active' });
      setAgents(response.data);
    } catch (err) {
      console.error('Failed to load agents:', err);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [filters]);

  useEffect(() => {
    loadAgents();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_ticket(createForm);
      setShowCreateModal(false);
      setCreateForm({
        account_id: '',
        customer_segment: 'enterprise',
        support_tier: 'standard',
        category: 'technical',
        priority: 'medium_p3',
        title: '',
        description: '',
        contact_name: '',
        contact_email: '',
        preferred_contact_method: 'email'
      });
      loadTickets();
      setToast('Ticket created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    
    try {
      await update_ticket(selectedTicket.id, {
        priority: editForm.priority,
        assigned_to: editForm.assigned_to || undefined,
        category: editForm.category,
        subcategory: editForm.subcategory,
        title: editForm.title,
        description: editForm.description
      });
      setShowEditModal(false);
      setSelectedTicket(null);
      loadTickets();
      setToast('Ticket updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleStatusChange = async (ticketId: string, status: string) => {
    try {
      await update_ticket_status(ticketId, status);
      loadTickets();
      setToast('Status updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleAssignAgent = async (ticketId: string, agentId: string) => {
    try {
      await update_ticket(ticketId, { assigned_to: agentId || undefined });
      loadTickets();
      setToast('Agent assigned successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  const getBadgeClass = (type: string, value: string) => {
    return `badge badge-${value}`;
  };

  const columns: Column<TicketResponse>[] = [
    {
      key: 'ticket_number',
      header: 'Ticket #',
      render: (value) => <strong>{String(value)}</strong>
    },
    {
      key: 'title',
      header: 'Title',
      render: (value) => (
        <div style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {String(value)}
        </div>
      )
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
          className="select btn-sm"
          value={String(value)}
          onChange={async (e) => {
            try {
              await update_ticket(row.id, { priority: e.target.value as any });
              loadTickets();
              setToast('Priority updated');
            } catch (err) {
              setToast((err as Error).message);
            }
          }}
        >
          {PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority.replace('_', ' ')}</option>
          ))}
        </select>
      )
    },
    {
      key: 'customer_segment',
      header: 'Segment',
      render: (value) => <span className={getBadgeClass('segment', String(value))}>{String(value)}</span>
    },
    {
      key: 'support_tier',
      header: 'Tier',
      render: (value) => <span className={getBadgeClass('tier', String(value))}>{String(value)}</span>
    },
    {
      key: 'assigned_to',
      header: 'Agent',
      render: (value, row) => (
        <select 
          className="select btn-sm"
          value={String(value || '')}
          onChange={(e) => handleAssignAgent(row.id, e.target.value)}
        >
          <option value="">Unassigned</option>
          {agents.map(agent => (
            <option key={agent.id} value={agent.id}>{agent.name}</option>
          ))}
        </select>
      )
    },
    {
      key: 'age_hours',
      header: 'Age',
      render: (value) => `${value}h`
    },
    {
      key: 'is_overdue',
      header: 'SLA',
      render: (value, row) => (
        <span className={value ? 'overdue' : ''}>
          {value ? 'Overdue' : 'On Time'}
        </span>
      )
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => formatDate(String(value))
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSelectedTicket(row);
              setEditForm(row);
              setShowEditModal(true);
            }}
          >
            Edit
          </button>
        </div>
      )
    }
  ];

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Support Tickets</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Ticket
        </button>
      </div>
      
      <div className="page-content">
        {error && <div className="error">{error}</div>}
        
        <div className="card">
          <div className="card-content">
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Search</label>
                <input
                  type="search"
                  className="input"
                  placeholder="Search tickets..."
                  value={filters.search || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
                />
              </div>
              
              <div className="filter-group">
                <label className="filter-label">Status</label>
                <select
                  className="select"
                  multiple
                  value={filters.status || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value) as any[];
                    setFilters(prev => ({ ...prev, status: values.length ? values : undefined }));
                  }}
                >
                  {STATUS_OPTIONS.map(status => (
                    <option key={status} value={status}>{status.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Priority</label>
                <select
                  className="select"
                  multiple
                  value={filters.priority || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value) as any[];
                    setFilters(prev => ({ ...prev, priority: values.length ? values : undefined }));
                  }}
                >
                  {PRIORITY_OPTIONS.map(priority => (
                    <option key={priority} value={priority}>{priority.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Category</label>
                <select
                  className="select"
                  value={filters.category || ''}
                  onChange={(e) => setFilters(prev => ({ ...prev, category: e.target.value as any || undefined }))}
                >
                  <option value="">All Categories</option>
                  {CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              
              <button className="btn btn-secondary" onClick={loadTickets}>
                Refresh
              </button>
            </div>
            
            <DataTable
              data={tickets}
              columns={columns}
              loading={loading}
              emptyMessage="No tickets found"
            />
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create New Ticket</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Account ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.account_id}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, account_id: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Customer Segment</label>
                  <select
                    className="form-select"
                    value={createForm.customer_segment}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, customer_segment: e.target.value as any }))}
                    required
                  >
                    {CUSTOMER_SEGMENT_OPTIONS.map(segment => (
                      <option key={segment} value={segment}>{segment.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Support Tier</label>
                  <select
                    className="form-select"
                    value={createForm.support_tier}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, support_tier: e.target.value as any }))}
                    required
                  >
                    {SUPPORT_TIER_OPTIONS.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Category</label>
                  <select
                    className="form-select"
                    value={createForm.category}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, category: e.target.value as any }))}
                    required
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Priority</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as any }))}
                    required
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                    minLength={5}
                    maxLength={150}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    minLength={20}
                    maxLength={5000}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Contact Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.contact_name}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, contact_name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label required">Contact Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.contact_email}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, contact_email: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createForm.contact_phone || ''}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, contact_phone: e.target.value || undefined }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Preferred Contact Method</label>
                  <select
                    className="form-select"
                    value={createForm.preferred_contact_method}
                    onChange={(e) => setCreateForm(prev => ({ ...prev, preferred_contact_method: e.target.value as any }))}
                  >
                    {CONTACT_METHOD_OPTIONS.map(method => (
                      <option key={method} value={method}>{method}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-actions">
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

      {showEditModal && selectedTicket && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as any }))}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Assigned Agent</label>
                  <select
                    className="form-select"
                    value={editForm.assigned_to || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, assigned_to: e.target.value || undefined }))}
                  >
                    <option value="">Unassigned</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={editForm.category || ''}
                    onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value as any }))}
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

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
              </div>
              <div className="modal-actions">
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

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </>
  );
}