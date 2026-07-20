import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_ticket, update_ticket } from '../api-client'
import type { TicketResponse, TicketUpdateRequest } from '../types'
import { TICKET_CATEGORY_OPTIONS, TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types'

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState<TicketResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editForm, setEditForm] = useState<TicketUpdateRequest | null>(null)

  useEffect(() => {
    if (id) {
      loadTicket(id)
    }
  }, [id])

  const loadTicket = async (ticketId: string) => {
    try {
      setLoading(true)
      const data = await get_ticket(ticketId)
      setTicket(data)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticket || !editForm) return
    try {
      const updatedTicket = await update_ticket(ticket.id, editForm)
      setTicket(updatedTicket)
      setShowEditModal(false)
      setEditForm(null)
      setToast('Ticket updated successfully')
    } catch (e) {
      setToast((e as Error).message)
    }
  }

  const openEditModal = () => {
    if (!ticket) return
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

  const getPriorityBadge = (priority: string) => {
    const className = `badge badge-${priority.toLowerCase()}`
    return <span className={className}>{priority}</span>
  }

  const getStatusBadge = (status: string) => {
    const className = `badge badge-${status.toLowerCase()}`
    return <span className={className}>{status}</span>
  }

  if (loading) {
    return <div className="loading">Loading ticket...</div>
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error loading ticket: {error}</p>
          <button className="btn btn-primary" onClick={() => id && loadTicket(id)}>
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!ticket) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Ticket not found</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Ticket Details</h1>
        <div className="actions-bar">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Back
          </button>
          <button className="btn btn-primary" onClick={openEditModal}>
            Edit
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">#{ticket.ticket_number} - {ticket.title}</h3>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Ticket Number</div>
              <div className="detail-value">{ticket.ticket_number}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Title</div>
              <div className="detail-value">{ticket.title}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{ticket.category}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value">{getPriorityBadge(ticket.priority)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusBadge(ticket.status)}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Customer Name</div>
              <div className="detail-value">{ticket.customer_name}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Customer Email</div>
              <div className="detail-value">{ticket.customer_email}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Assigned Agent</div>
              <div className="detail-value">{ticket.assigned_agent_name || 'Unassigned'}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">SLA Deadline</div>
              <div className="detail-value">
                {ticket.sla_deadline ? new Date(ticket.sla_deadline).toLocaleString() : 'N/A'}
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Overdue</div>
              <div className="detail-value">
                {ticket.is_overdue ? (
                  <span className="overdue-icon">Yes</span>
                ) : (
                  'No'
                )}
              </div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Created</div>
              <div className="detail-value">{new Date(ticket.created_at).toLocaleString()}</div>
            </div>

            <div className="detail-item">
              <div className="detail-label">Updated</div>
              <div className="detail-value">{new Date(ticket.updated_at).toLocaleString()}</div>
            </div>
          </div>

          <div style={{ marginTop: '20px' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value" style={{ whiteSpace: 'pre-wrap', background: 'var(--background)', padding: '15px', borderRadius: '6px' }}>
              {ticket.description}
            </div>
          </div>

          {ticket.resolution && (
            <div style={{ marginTop: '20px' }}>
              <div className="detail-label">Resolution</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap', background: 'var(--background)', padding: '15px', borderRadius: '6px' }}>
                {ticket.resolution}
              </div>
            </div>
          )}
        </div>
      </div>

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

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '10px' }}>×</button>
        </div>
      )}
    </div>
  )
}