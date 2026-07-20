import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import DataTable from '../components/DataTable'
import { get_tickets, create_ticket, update_ticket, delete_ticket, assign_ticket, get_agents } from '../api-client'
import type { TicketResponse, TicketListParams, TicketRequest, TicketUpdateRequest, AgentResponse, AssignTicketRequest } from '../types'
import { TICKET_CATEGORY_OPTIONS, TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([])
  const [agents, setAgents] = useState<AgentResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null)
  const [createForm, setCreateForm] = useState<TicketRequest>({
    title: '',
    description: '',
    category: 'Technical',
    priority: 'P3',
    customer_name: '',
    customer_email: ''
  })
  const [editForm, setEditForm] = useState<TicketUpdateRequest | null>(null)
  const [assignForm, setAssignForm] = useState<AssignTicketRequest>({ agent_id: '' })
  const [filters, setFilters] = useState<TicketListParams>({})
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    loadData()
    loadAgents()
  }, [])

  useEffect(() => {
    loadData()
  }, [filters])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await get_tickets(filters)
      setTickets(data.tickets)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const loadAgents = async () => {
    try {
      const data = await get_agents()
      setAgents(data.agents)
    } catch (e) {
      console.error('Failed to load agents:', e)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const newTicket = await create_ticket(createForm)
      setTickets([newTicket, ...tickets])
      setShowCreateModal(false)
      setCreateForm({
        title: '',
        description: '',
        category: 'Technical',
        priority: 'P3',
        customer_name: '',
        customer_email: ''
      })
      setToast('Ticket created successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicket || !editForm) return
    try {
      const updatedTicket = await update_ticket(selectedTicket.id, editForm)
      setTickets(tickets.map(t => t.id === selectedTicket.id ? updatedTicket : t))
      setShowEditModal(false)
      setSelectedTicket(null)
      setEditForm(null)
      setToast('Ticket updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this ticket?')) return
    try {
      await delete_ticket(id)
      setTickets(tickets.filter(t => t.id !== id))
      setToast('Ticket deleted successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTicket) return
    try {
      const updatedTicket = await assign_ticket(selectedTicket.id, assignForm)
      setTickets(tickets.map(t => t.id === selectedTicket.id ? updatedTicket : t))
      setShowAssignModal(false)
      setSelectedTicket(null)
      setAssignForm({ agent_id: '' })
      setToast('Ticket assigned successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket)
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      priority: ticket.priority,
      status: ticket.status,
      resolution: ticket.resolution || '',
      assigned_to: ticket.assigned_to
    })
    setShowEditModal(true)
  }

  const openAssignModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket)
    setAssignForm({ agent_id: ticket.assigned_to || '' })
    setShowAssignModal(true)
  }

  const handleFilterChange = (key: keyof TicketListParams, value: any) => {
    setFilters({ ...filters, [key]: value })
  }

  const handleSearchChange = (value: string) => {
    if (searchDebounce) {
      clearTimeout(searchDebounce)
    }
    const timeout = setTimeout(() => {
      handleFilterChange('search', value)
    }, 300)
    setSearchDebounce(timeout)
  }

  const handlePriorityChange = (priority: string, checked: boolean) => {
    const current = filters.priority || []
    if (checked) {
      handleFilterChange('priority', [...current, priority as any])
    } else {
      handleFilterChange('priority', current.filter(p => p !== priority))
    }
  }

  const getPriorityBadge = (priority: string) => {
    const className = `badge badge-${priority.toLowerCase()}`
    return <span className={className}>{priority}</span>
  }

  const getStatusBadge = (status: string) => {
    const className = `badge badge-${status.toLowerCase()}`
    return <span className={className}>{status}</span>
  }

  const columns = [
    {
      key: 'ticket_number' as keyof TicketResponse,
      header: 'Ticket #',
      render: (value: any, row: TicketResponse) => (
        <button 
          className="btn btn-sm btn-secondary"
          onClick={() => navigate(`/tickets/${row.id}`)}
        >
          {value}
        </button>
      )
    },
    { key: 'title' as keyof TicketResponse, header: 'Title' },
    { key: 'category' as keyof TicketResponse, header: 'Category' },
    {
      key: 'priority' as keyof TicketResponse,
      header: 'Priority',
      render: (value: any) => getPriorityBadge(value)
    },
    {
      key: 'status' as keyof TicketResponse,
      header: 'Status',
      render: (value: any) => getStatusBadge(value)
    },
    { key: 'customer_name' as keyof TicketResponse, header: 'Customer' },
    { key: 'assigned_agent_name' as keyof TicketResponse, header: 'Assigned To' },
    {
      key: 'created_at' as keyof TicketResponse,
      header: 'Created',
      render: (value: any) => new Date(value).toLocaleDateString()
    },
    {
      key: 'is_overdue' as keyof TicketResponse,
      header: 'Overdue',
      render: (value: any) => value ? <span className="overdue-icon">!</span> : null
    },
    {
      key: 'id' as keyof TicketResponse,
      header: 'Actions',
      render: (value: any, row: TicketResponse) => (
        <div style={{ display: 'flex', gap: '5px' }}>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => openAssignModal(row)}
          >
            Assign
          </button>
          <button
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ]

  if (loading) {
    return <div className="loading">Loading tickets...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tickets</h1>
        <button 
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          + New Ticket
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="filter-group">
            <label className="filter-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={e => handleFilterChange('category', e.target.value || undefined)}
            >
              <option value="">All</option>
              {TICKET_CATEGORY_OPTIONS.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={e => handleFilterChange('status', e.target.value || undefined)}
            >
              <option value="">All</option>
              {TICKET_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Priority</label>
            <div className="checkbox-group">
              {PRIORITY_OPTIONS.map(priority => (
                <div key={priority} className="checkbox-item">
                  <input
                    type="checkbox"
                    id={priority}
                    checked={(filters.priority || []).includes(priority)}
                    onChange={e => handlePriorityChange(priority, e.target.checked)}
                  />
                  <label htmlFor={priority}>{priority}</label>
                </div>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Assigned To</label>
            <select
              className="form-select"
              value={filters.assigned_to || ''}
              onChange={e => handleFilterChange('assigned_to', e.target.value || undefined)}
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
              className="form-input"
              placeholder="Search tickets..."
              onChange={e => handleSearchChange(e.target.value)}
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p>Error: {error}</p>
            <button className="btn btn-primary" onClick={loadData}>
              Retry
            </button>
          </div>
        </div>
      )}

      <DataTable data={tickets} columns={columns} />

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create New Ticket</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group required">
                  <label>Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={e => setCreateForm({...createForm, title: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group required">
                  <label>Description</label>
                  <textarea
                    className="form-textarea"
                    value={createForm.description}
                    onChange={e => setCreateForm({...createForm, description: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group required">
                  <label>Category</label>
                  <select
                    className="form-select"
                    value={createForm.category}
                    onChange={e => setCreateForm({...createForm, category: e.target.value as any})}
                    required
                  >
                    {TICKET_CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group required">
                  <label>Priority</label>
                  <select
                    className="form-select"
                    value={createForm.priority}
                    onChange={e => setCreateForm({...createForm, priority: e.target.value as any})}
                    required
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Customer Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createForm.customer_name || ''}
                    onChange={e => setCreateForm({...createForm, customer_name: e.target.value})}
                  />
                </div>

                <div className="form-group required">
                  <label>Customer Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createForm.customer_email}
                    onChange={e => setCreateForm({...createForm, customer_email: e.target.value})}
                    required
                  />
                </div>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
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

      {showEditModal && editForm && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Edit Ticket</h3>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editForm.title || ''}
                    onChange={e => setEditForm({...editForm, title: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.description || ''}
                    onChange={e => setEditForm({...editForm, description: e.target.value})}
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    className="form-select"
                    value={editForm.category || ''}
                    onChange={e => setEditForm({...editForm, category: e.target.value as any})}
                  >
                    {TICKET_CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || ''}
                    onChange={e => setEditForm({...editForm, priority: e.target.value as any})}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={e => setEditForm({...editForm, status: e.target.value as any})}
                  >
                    {TICKET_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Resolution</label>
                  <textarea
                    className="form-textarea"
                    value={editForm.resolution || ''}
                    onChange={e => setEditForm({...editForm, resolution: e.target.value})}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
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

      {showAssignModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Assign Ticket</h3>
              <button 
                className="modal-close"
                onClick={() => setShowAssignModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleAssign}>
              <div className="modal-body">
                <div className="form-group required">
                  <label>Assign to Agent</label>
                  <select
                    className="form-select"
                    value={assignForm.agent_id}
                    onChange={e => setAssignForm({...assignForm, agent_id: e.target.value})}
                    required
                  >
                    <option value="">Select an agent...</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} ({agent.category})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowAssignModal(false)}
                >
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

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '10px' }}>×</button>
        </div>
      )}
    </div>
  )
}