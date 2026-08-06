import { useState, useEffect } from 'react'
import DataTable, { Column } from '../components/DataTable'
import { get_tickets, create_ticket, update_ticket } from '../api-client'
import type { 
  TicketResponse, 
  TicketListParams, 
  TicketCreate,
  TicketUpdate
} from '../types'
import { TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS, CATEGORY_OPTIONS } from '../types'

function TicketsPage() {
  const [tickets, setTickets] = useState<TicketResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [filters, setFilters] = useState<TicketListParams>({})
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingTicket, setEditingTicket] = useState<TicketResponse | null>(null)
  const [createForm, setCreateForm] = useState<TicketCreate>({
    category: 'account_locked',
    priority: 'P3',
    title: '',
    description: '',
    user_email: '',
    reset_request_id: '',
    assigned_team: ''
  })
  const [editForm, setEditForm] = useState<TicketUpdate>({})
  const [toast, setToast] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)

  const loadData = async (currentFilters: TicketListParams = {}) => {
    try {
      setLoading(true)
      const response = await get_tickets({ ...currentFilters, page })
      setTickets(response.items)
      setTotal(response.total)
      setTotalPages(response.total_pages)
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(filters)
  }, [filters, page])

  const handleFilterChange = (key: keyof TicketListParams, value: string | string[]) => {
    const newFilters = {
      ...filters,
      [key]: Array.isArray(value) ? (value.length === 0 ? undefined : value) : (value === '' || value === 'all' ? undefined : value)
    }
    setFilters(newFilters)
    setPage(1)
  }

  const handlePriorityChange = (priority: string, checked: boolean) => {
    const currentPriorities = filters.priority || []
    const newPriorities = checked 
      ? [...currentPriorities, priority as any]
      : currentPriorities.filter(p => p !== priority)
    handleFilterChange('priority', newPriorities)
  }

  const handleCreate = async () => {
    try {
      setCreating(true)
      const newTicket = await create_ticket(createForm)
      setTickets([newTicket, ...tickets])
      setShowCreateModal(false)
      setCreateForm({
        category: 'account_locked',
        priority: 'P3',
        title: '',
        description: '',
        user_email: '',
        reset_request_id: '',
        assigned_team: ''
      })
      setToast('Ticket created successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const handleEdit = (ticket: TicketResponse) => {
    setEditingTicket(ticket)
    setEditForm({
      status: ticket.status,
      assigned_team: ticket.assigned_team || '',
      assignee: ticket.assignee || '',
      resolution_notes: ticket.resolution_notes || '',
      resolved_at: ticket.resolved_at || ''
    })
    setShowEditModal(true)
  }

  const handleUpdate = async () => {
    if (!editingTicket) return
    try {
      setUpdating(true)
      const updatedTicket = await update_ticket(editingTicket.id, editForm)
      setTickets(tickets.map(t => t.id === updatedTicket.id ? updatedTicket : t))
      setShowEditModal(false)
      setEditingTicket(null)
      setToast('Ticket updated successfully')
    } catch (error) {
      setToast((error as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString() + ' ' + new Date(dateStr).toLocaleTimeString()
  }

  const getStatusBadge = (status: string) => {
    return <span className={`badge badge-${status.replace('_', '-')}`}>{status}</span>
  }

  const getPriorityBadge = (priority: string) => {
    return <span className={`badge badge-${priority.toLowerCase()}`}>{priority}</span>
  }

  const getSLAIndicator = (slaDate: string | undefined, status: string) => {
    if (!slaDate || status === 'resolved') return null
    const isOverdue = new Date(slaDate) < new Date()
    return isOverdue ? <span style={{color: 'red', fontWeight: 'bold'}}>OVERDUE</span> : null
  }

  const columns: Column<TicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'category', header: 'Category' },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => getPriorityBadge(String(value))
    },
    { key: 'title', header: 'Title' },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusBadge(String(value))
    },
    { key: 'user_email', header: 'User Email' },
    { key: 'assigned_team', header: 'Team' },
    { 
      key: 'sla_due_date', 
      header: 'SLA',
      render: (value, row) => (
        <div>
          {value ? formatDate(String(value)) : 'N/A'}
          {getSLAIndicator(String(value || ''), row.status)}
        </div>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="icon-btn" 
            onClick={() => handleEdit(row)}
            title="Edit"
          >
            ✏️
          </button>
        </div>
      )
    }
  ]

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">ServiceNow Tickets</h1>
        <button 
          className="btn"
          onClick={() => setShowCreateModal(true)}
        >
          + New Ticket
        </button>
      </div>

      <div className="filters">
        <div className="filters-grid">
          <div className="form-group">
            <label className="form-label">Status</label>
            <select 
              className="form-select"
              value={filters.status || 'all'}
              onChange={(e) => handleFilterChange('status', e.target.value)}
            >
              <option value="all">All Statuses</option>
              {TICKET_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Priority</label>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem'}}>
              {PRIORITY_OPTIONS.map(priority => (
                <label key={priority} className="form-checkbox">
                  <input 
                    type="checkbox"
                    checked={(filters.priority || []).includes(priority)}
                    onChange={(e) => handlePriorityChange(priority, e.target.checked)}
                  />
                  {priority}
                </label>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select 
              className="form-select"
              value={filters.category || 'all'}
              onChange={(e) => handleFilterChange('category', e.target.value)}
            >
              <option value="all">All Categories</option>
              {CATEGORY_OPTIONS.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Assigned Team</label>
            <input 
              type="text"
              className="form-input"
              placeholder="Search by team..."
              value={filters.assigned_team || ''}
              onChange={(e) => handleFilterChange('assigned_team', e.target.value)}
            />
          </div>
          <div className="form-group">
            <button 
              className="btn-secondary"
              onClick={() => loadData(filters)}
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      <DataTable 
        data={tickets}
        columns={columns}
        loading={loading}
        emptyMessage="No tickets found"
      />

      {totalPages > 1 && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {tickets.length} of {total} results
          </div>
          <div className="pagination-controls">
            <button 
              className="btn-secondary btn-sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {totalPages}</span>
            <button 
              className="btn-secondary btn-sm"
              disabled={page === totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create Ticket</h2>
              <button 
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select 
                    className="form-select"
                    value={createForm.category}
                    onChange={(e) => setCreateForm({...createForm, category: e.target.value as any})}
                  >
                    {CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select 
                    className="form-select"
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({...createForm, priority: e.target.value as any})}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.title}
                    onChange={(e) => setCreateForm({...createForm, title: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">User Email *</label>
                  <input 
                    type="email"
                    className="form-input"
                    value={createForm.user_email}
                    onChange={(e) => setCreateForm({...createForm, user_email: e.target.value})}
                  />
                </div>
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label className="form-label">Description *</label>
                  <textarea 
                    className="form-input"
                    rows={4}
                    value={createForm.description}
                    onChange={(e) => setCreateForm({...createForm, description: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Reset Request ID</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.reset_request_id || ''}
                    onChange={(e) => setCreateForm({...createForm, reset_request_id: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Team</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={createForm.assigned_team || ''}
                    onChange={(e) => setCreateForm({...createForm, assigned_team: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn"
                onClick={handleCreate}
                disabled={creating || !createForm.title || !createForm.description || !createForm.user_email}
              >
                {creating ? 'Creating...' : 'Create Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingTicket && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button 
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select 
                    className="form-select"
                    value={editForm.status || ''}
                    onChange={(e) => setEditForm({...editForm, status: e.target.value as any})}
                  >
                    <option value="">Select status</option>
                    {TICKET_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assigned Team</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.assigned_team || ''}
                    onChange={(e) => setEditForm({...editForm, assigned_team: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input 
                    type="text"
                    className="form-input"
                    value={editForm.assignee || ''}
                    onChange={(e) => setEditForm({...editForm, assignee: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolved At</label>
                  <input 
                    type="datetime-local"
                    className="form-input"
                    value={editForm.resolved_at || ''}
                    onChange={(e) => setEditForm({...editForm, resolved_at: e.target.value})}
                  />
                </div>
                <div className="form-group" style={{gridColumn: '1 / -1'}}>
                  <label className="form-label">Resolution Notes</label>
                  <textarea 
                    className="form-input"
                    rows={4}
                    value={editForm.resolution_notes || ''}
                    onChange={(e) => setEditForm({...editForm, resolution_notes: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button 
                className="btn-secondary"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </button>
              <button 
                className="btn"
                onClick={handleUpdate}
                disabled={updating}
              >
                {updating ? 'Updating...' : 'Update Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button 
            className="modal-close"
            onClick={() => setToast(null)}
            style={{marginLeft: '1rem'}}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}

export default TicketsPage