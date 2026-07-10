import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { get_tickets, create_ticket, update_ticket, assign_ticket, get_agents } from '../api-client'
import DataTable, { Column } from '../components/DataTable'
import type { Ticket, TicketListParams, CreateTicketRequest, UpdateTicketRequest, Agent, TicketStatus, Priority, Channel, CustomerTier } from '../types'
import { TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS, CHANNEL_OPTIONS, CUSTOMER_TIER_OPTIONS } from '../types'

const TicketsPage = () => {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingTicket, setEditingTicket] = useState<UpdateTicketRequest | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)
  const [assigning, setAssigning] = useState<string | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const [filters, setFilters] = useState<TicketListParams>(() => {
    const params = new URLSearchParams(location.search)
    return {
      status: params.get('status') as TicketStatus || undefined,
      priority: params.getAll('priority') as Priority[] || undefined,
      assigned_to: params.get('assigned_to') || undefined,
      channel: params.get('channel') as Channel || undefined,
      search: params.get('search') || undefined,
      page: Number(params.get('page')) || 1,
      page_size: Number(params.get('page_size')) || 20,
    }
  })

  const [createForm, setCreateForm] = useState<CreateTicketRequest>({
    subject: '',
    description: '',
    customer_name: '',
    customer_email: '',
    channel: 'email',
    priority: 'P3',
    customer_tier: 'basic',
    tags: []
  })

  const loadData = async (filterParams: TicketListParams = filters) => {
    try {
      setLoading(true)
      setError(null)
      const [ticketsData, agentsData] = await Promise.all([
        get_tickets(filterParams),
        get_agents()
      ])
      setTickets(ticketsData.tickets)
      setAgents(agentsData.agents)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleFilterChange = (newFilters: Partial<TicketListParams>) => {
    const updatedFilters = { ...filters, ...newFilters, page: 1 }
    setFilters(updatedFilters)
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newTicket = await create_ticket(createForm)
      setTickets(prev => [newTicket, ...prev])
      setShowCreateModal(false)
      setCreateForm({
        subject: '',
        description: '',
        customer_name: '',
        customer_email: '',
        channel: 'email',
        priority: 'P3',
        customer_tier: 'basic',
        tags: []
      })
      setToast('Ticket created successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingTicket || !editingTicket.id) return
    try {
      const updatedTicket = await update_ticket(editingTicket.id, editingTicket)
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setShowEditModal(false)
      setEditingTicket(null)
      setToast('Ticket updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleStatusChange = async (ticketId: string, status: TicketStatus) => {
    try {
      setUpdating(ticketId)
      const updatedTicket = await update_ticket(ticketId, { status })
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const handlePriorityChange = async (ticketId: string, priority: Priority) => {
    try {
      setUpdating(ticketId)
      const updatedTicket = await update_ticket(ticketId, { priority })
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setToast('Priority updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(null)
    }
  }

  const handleAssignAgent = async (ticketId: string, agentId: string) => {
    try {
      setAssigning(ticketId)
      const updatedTicket = await assign_ticket(ticketId, { agent_id: agentId })
      setTickets(prev => prev.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setToast('Agent assigned successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setAssigning(null)
    }
  }

  const columns: Column<Ticket>[] = [
    {
      key: 'ticket_number',
      header: 'Ticket #',
      render: (value, row) => (
        <Link to={`/tickets/${row.id}`} className="ticket-number">
          {String(value)}
        </Link>
      )
    },
    { key: 'subject', header: 'Subject' },
    {
      key: 'status',
      header: 'Status',
      render: (value, row) => (
        <select 
          value={String(value)}
          onChange={(e) => handleStatusChange(row.id, e.target.value as TicketStatus)}
          disabled={updating === row.id}
          className="form-select"
          style={{ minWidth: '120px' }}
        >
          {TICKET_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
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
          onChange={(e) => handlePriorityChange(row.id, e.target.value as Priority)}
          disabled={updating === row.id}
          className="form-select"
          style={{ minWidth: '80px' }}
        >
          {PRIORITY_OPTIONS.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      )
    },
    { 
      key: 'assigned_agent_name', 
      header: 'Assigned To',
      render: (value, row) => (
        <div>
          {String(value || 'Unassigned')}
          <select 
            value={row.assigned_to || ''}
            onChange={(e) => e.target.value && handleAssignAgent(row.id, e.target.value)}
            disabled={assigning === row.id}
            className="form-select"
            style={{ minWidth: '100px', marginLeft: '0.5rem' }}
          >
            <option value="">Assign...</option>
            {agents.map(agent => (
              <option key={agent.id} value={agent.id}>{agent.name}</option>
            ))}
          </select>
        </div>
      )
    },
    { key: 'customer_name', header: 'Customer' },
    {
      key: 'sla_status',
      header: 'SLA',
      render: (value) => (
        <span className={`badge badge-sla-${value}`}>
          {String(value)}
        </span>
      )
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
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => {
              setEditingTicket({ 
                ...row, 
                id: row.id,
                assigned_to: row.assigned_to || undefined,
                team: row.team || undefined
              })
              setShowEditModal(true)
            }}
            className="btn btn-sm btn-secondary"
          >
            Edit
          </button>
          <Link to={`/tickets/${row.id}`} className="btn btn-sm btn-primary">
            View Details
          </Link>
        </div>
      )
    },
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => loadData()} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + New Ticket
          </button>
        </div>
      </div>

      {error && <div className="error">Error: {error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => handleFilterChange({ status: e.target.value as TicketStatus || undefined })}
            className="form-select"
          >
            <option value="">All Statuses</option>
            {TICKET_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Channel</label>
          <select
            value={filters.channel || ''}
            onChange={(e) => handleFilterChange({ channel: e.target.value as Channel || undefined })}
            className="form-select"
          >
            <option value="">All Channels</option>
            {CHANNEL_OPTIONS.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Assigned To</label>
          <select
            value={filters.assigned_to || ''}
            onChange={(e) => handleFilterChange({ assigned_to: e.target.value || undefined })}
            className="form-select"
          >
            <option value="">All Agents</option>
            {agents.map(agent => (
              <option key={agent.id} value={agent.id}>{agent.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => handleFilterChange({ search: e.target.value || undefined })}
            className="form-input"
            placeholder="Search tickets..."
          />
        </div>
      </div>

      <DataTable
        data={tickets}
        columns={columns}
        loading={loading}
        emptyMessage="No tickets found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Ticket</h3>
              <button onClick={() => setShowCreateModal(false)} className="btn btn-secondary">×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Subject *</label>
                    <input
                      type="text"
                      value={createForm.subject}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, subject: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Channel *</label>
                    <select
                      value={createForm.channel}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, channel: e.target.value as Channel }))}
                      className="form-select"
                      required
                    >
                      {CHANNEL_OPTIONS.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Name *</label>
                    <input
                      type="text"
                      value={createForm.customer_name}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, customer_name: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Email *</label>
                    <input
                      type="email"
                      value={createForm.customer_email}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, customer_email: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                      value={createForm.priority || 'P3'}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as Priority }))}
                      className="form-select"
                    >
                      {PRIORITY_OPTIONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Customer Tier</label>
                    <select
                      value={createForm.customer_tier || 'basic'}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, customer_tier: e.target.value as CustomerTier }))}
                      className="form-select"
                    >
                      {CUSTOMER_TIER_OPTIONS.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description *</label>
                    <textarea
                      value={createForm.description}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                      className="textarea"
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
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

      {showEditModal && editingTicket && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Ticket</h3>
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Subject</label>
                    <input
                      type="text"
                      value={editingTicket.subject || ''}
                      onChange={(e) => setEditingTicket(prev => prev ? { ...prev, subject: e.target.value } : null)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      value={editingTicket.status || ''}
                      onChange={(e) => setEditingTicket(prev => prev ? { ...prev, status: e.target.value as TicketStatus } : null)}
                      className="form-select"
                    >
                      {TICKET_STATUS_OPTIONS.map(s => (
                        <option key={s} value={s}>{s.replace('_', ' ')}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select
                      value={editingTicket.priority || ''}
                      onChange={(e) => setEditingTicket(prev => prev ? { ...prev, priority: e.target.value as Priority } : null)}
                      className="form-select"
                    >
                      {PRIORITY_OPTIONS.map(p => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Team</label>
                    <input
                      type="text"
                      value={editingTicket.team || ''}
                      onChange={(e) => setEditingTicket(prev => prev ? { ...prev, team: e.target.value || undefined } : null)}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description</label>
                    <textarea
                      value={editingTicket.description || ''}
                      onChange={(e) => setEditingTicket(prev => prev ? { ...prev, description: e.target.value } : null)}
                      className="textarea"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowEditModal(false)} className="btn btn-secondary">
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
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  )
}

export default TicketsPage