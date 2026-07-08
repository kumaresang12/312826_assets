import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable, { Column } from '../components/DataTable'
import { get_tickets, create_ticket, update_ticket, assign_ticket, escalate_ticket, get_customers, get_agents } from '../api-client'
import type { TicketResponse, TicketListParams, TicketCreateRequest, TicketUpdateRequest, CustomerResponse, AgentResponse, Status, Priority, Category, Channel, Tier, AssignTicketRequest, EscalateTicketRequest } from '../types'
import { STATUS_OPTIONS, PRIORITY_OPTIONS, CATEGORY_OPTIONS, TIER_OPTIONS, CHANNEL_OPTIONS } from '../types'

export default function TicketsPage() {
  const navigate = useNavigate()
  const [tickets, setTickets] = useState<TicketResponse[]>([])
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [agents, setAgents] = useState<AgentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<TicketListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [showEscalateModal, setShowEscalateModal] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null)
  const [createForm, setCreateForm] = useState<TicketCreateRequest>({
    title: '',
    description: '',
    customer_id: '',
    category: 'general_inquiry',
    priority: 'P3',
    channel: 'web_portal'
  })
  const [editForm, setEditForm] = useState<TicketUpdateRequest>({})
  const [assignForm, setAssignForm] = useState<AssignTicketRequest>({ agent_id: '' })
  const [escalateForm, setEscalateForm] = useState<EscalateTicketRequest>({ reason: '' })
  const [toast, setToast] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const loadTickets = async () => {
    try {
      const data = await get_tickets(filters)
      setTickets(data.tickets)
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const loadCustomers = async () => {
    try {
      const data = await get_customers()
      setCustomers(data.customers)
    } catch (error) {
      console.error('Failed to load customers:', error)
    }
  }

  const loadAgents = async () => {
    try {
      const data = await get_agents()
      setAgents(data.agents)
    } catch (error) {
      console.error('Failed to load agents:', error)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([loadTickets(), loadCustomers(), loadAgents()])
      setLoading(false)
    }
    loadData()
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newTicket = await create_ticket(createForm)
      setTickets(prev => [newTicket, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        title: '',
        description: '',
        customer_id: '',
        category: 'general_inquiry',
        priority: 'P3',
        channel: 'web_portal'
      })
      setToast('Ticket created successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicket) return
    try {
      const updatedTicket = await update_ticket(selectedTicket.id, editForm)
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setShowEditModal(false)
      setSelectedTicket(null)
      setEditForm({})
      setToast('Ticket updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleStatusChange = async (ticketId: string, status: Status) => {
    setActionLoading(ticketId)
    try {
      const updatedTicket = await update_ticket(ticketId, { status })
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setToast('Status updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handlePriorityChange = async (ticketId: string, priority: Priority) => {
    setActionLoading(ticketId)
    try {
      const updatedTicket = await update_ticket(ticketId, { priority })
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setToast('Priority updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicket) return
    try {
      const updatedTicket = await assign_ticket(selectedTicket.id, assignForm)
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setShowAssignModal(false)
      setSelectedTicket(null)
      setAssignForm({ agent_id: '' })
      setToast('Ticket assigned successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicket) return
    try {
      const updatedTicket = await escalate_ticket(selectedTicket.id, escalateForm)
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setShowEscalateModal(false)
      setSelectedTicket(null)
      setEscalateForm({ reason: '' })
      setToast('Ticket escalated successfully')
    } catch (error) {
      setToast((error as Error).message)
    }
  }

  const openEditModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket)
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      resolution_notes: ticket.resolution_notes || '',
      internal_notes: ticket.internal_notes || ''
    })
    setShowEditModal(true)
  }

  const openAssignModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket)
    setAssignForm({ agent_id: ticket.assigned_to || '' })
    setShowAssignModal(true)
  }

  const openEscalateModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket)
    setEscalateForm({ reason: '' })
    setShowEscalateModal(true)
  }

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId)
    return customer?.name || 'Unknown'
  }

  const getAgentName = (agentId: string | null) => {
    if (!agentId) return 'Unassigned'
    const agent = agents.find(a => a.id === agentId)
    return agent?.name || 'Unknown'
  }

  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'title', header: 'Title' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select
          className={`badge badge-${value}`}
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value as Status)}
          disabled={actionLoading === row.id}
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
          className={`badge badge-${String(value).toLowerCase()}`}
          value={String(value)}
          onChange={(e) => handlePriorityChange(row.id, e.target.value as Priority)}
          disabled={actionLoading === row.id}
        >
          {PRIORITY_OPTIONS.map(priority => (
            <option key={priority} value={priority}>{priority}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'category', 
      header: 'Category',
      render: (value) => String(value).replace(/_/g, ' ')
    },
    {
      key: 'customer_id',
      header: 'Customer',
      render: (value) => getCustomerName(String(value))
    },
    {
      key: 'assigned_to',
      header: 'Assigned Agent',
      render: (value) => getAgentName(value as string | null)
    },
    {
      key: 'sla_resolution_due',
      header: 'SLA Due',
      render: (value, row) => {
        const due = value ? new Date(String(value)).toLocaleDateString() : 'N/A'
        return (
          <span className={row.sla_breached ? 'sla-warning' : ''}>
            {due} {row.sla_breached && '⚠️'}
          </span>
        )
      }
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-buttons">
          <button className="btn btn-sm" onClick={() => navigate(`/tickets/${row.id}`)}>
            Details
          </button>
          <button className="btn btn-sm" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-sm" onClick={() => openAssignModal(row)}>
            Assign
          </button>
          <button className="btn btn-sm" onClick={() => openEscalateModal(row)}>
            Escalate
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + New Ticket
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-select"
              value={filters.status?.[0] || ''}
              onChange={(e) => setFilters({...filters, status: e.target.value ? [e.target.value] : undefined})}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <select
              className="form-select"
              value={filters.priority?.[0] || ''}
              onChange={(e) => setFilters({...filters, priority: e.target.value ? [e.target.value] : undefined})}
            >
              <option value="">All Priorities</option>
              {PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={(e) => setFilters({...filters, category: e.target.value || undefined})}
            >
              <option value="">All Categories</option>
              {CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>{category.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Tier</label>
            <select
              className="form-select"
              value={filters.tier || ''}
              onChange={(e) => setFilters({...filters, tier: e.target.value || undefined})}
            >
              <option value="">All Tiers</option>
              {TIER_OPTIONS.map(tier => (
                <option key={tier} value={tier}>{tier}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Search</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search tickets..."
              value={filters.search || ''}
              onChange={(e) => setFilters({...filters, search: e.target.value || undefined})}
            />
          </div>
          <div className="form-checkbox">
            <input
              type="checkbox"
              id="sla_breached"
              checked={filters.sla_breached || false}
              onChange={(e) => setFilters({...filters, sla_breached: e.target.checked || undefined})}
            />
            <label htmlFor="sla_breached">SLA Breached Only</label>
          </div>
        </div>
      </div>

      <DataTable
        data={tickets}
        columns={columns}
        loading={loading}
        emptyMessage="No tickets found"
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Ticket</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    value={createForm.title}
                    onChange={(e) => setCreateForm({...createForm, title: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={createForm.description}
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.customer_id}
                    onChange={(e) => setCreateForm({...createForm, customer_id: e.target.value})}
                  >
                    <option value="">Select Customer</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>{customer.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.category}
                    onChange={(e) => setCreateForm({...createForm, category: e.target.value as Category})}
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    required
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({...createForm, priority: e.target.value as Priority})}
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
                    onChange={(e) => setCreateForm({...createForm, channel: e.target.value as Channel})}
                  >
                    {CHANNEL_OPTIONS.map(channel => (
                      <option key={channel} value={channel}>{channel.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                {createForm.channel === 'phone' && (
                  <div className="form-group">
                    <label className="form-label">Phone Number</label>
                    <input
                      type="text"
                      className="form-input"
                      value={createForm.phone_number || ''}
                      onChange={(e) => setCreateForm({...createForm, phone_number: e.target.value})}
                    />
                  </div>
                )}
                {createForm.channel === 'email' && (
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input
                      type="email"
                      className="form-input"
                      value={createForm.email_address || ''}
                      onChange={(e) => setCreateForm({...createForm, email_address: e.target.value})}
                    />
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>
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
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={(e) => setEditForm({...editForm, title: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={(e) => setEditForm({...editForm, description: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({...editForm, status: e.target.value as Status})}
                  >
                    {STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={(e) => setEditForm({...editForm, priority: e.target.value as Priority})}
                  >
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
                    onChange={(e) => setEditForm({...editForm, resolution_notes: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Internal Notes</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.internal_notes || ''}
                    onChange={(e) => setEditForm({...editForm, internal_notes: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowEditModal(false)}>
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
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Assign Ticket</h2>
              <button className="close-btn" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Agent *</label>
                  <select
                    className="form-select"
                    required
                    value={assignForm.agent_id}
                    onChange={(e) => setAssignForm({...assignForm, agent_id: e.target.value})}
                  >
                    <option value="">Select Agent</option>
                    {agents.filter(a => a.is_available).map(agent => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} ({agent.tier}) - {agent.current_tickets}/{agent.max_capacity}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowAssignModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Assign Ticket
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
              <h2 className="modal-title">Escalate Ticket</h2>
              <button className="close-btn" onClick={() => setShowEscalateModal(false)}>×</button>
            </div>
            <form onSubmit={handleEscalateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="form-textarea"
                    required
                    placeholder="Reason for escalation..."
                    value={escalateForm.reason}
                    onChange={(e) => setEscalateForm({...escalateForm, reason: e.target.value})}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn" onClick={() => setShowEscalateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Escalate Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}