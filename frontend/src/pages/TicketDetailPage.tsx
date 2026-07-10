import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { get_ticket, update_ticket, assign_ticket, add_ticket_comment, get_agents } from '../api-client'
import type { TicketDetail, UpdateTicketRequest, CreateCommentRequest, Agent, TicketStatus, Priority } from '../types'
import { TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS, AUTHOR_TYPE_OPTIONS } from '../types'

const TicketDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [ticket, setTicket] = useState<TicketDetail | null>(null)
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showCommentModal, setShowCommentModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)
  const [editForm, setEditForm] = useState<UpdateTicketRequest>({})
  const [commentForm, setCommentForm] = useState<CreateCommentRequest>({
    content: '',
    author_name: '',
    author_type: 'agent',
    is_internal: false
  })

  const loadData = async () => {
    if (!id) return
    try {
      setLoading(true)
      setError(null)
      const [ticketData, agentsData] = await Promise.all([
        get_ticket(id),
        get_agents()
      ])
      setTicket(ticketData)
      setAgents(agentsData.agents)
      setEditForm({
        subject: ticketData.subject,
        description: ticketData.description,
        status: ticketData.status,
        priority: ticketData.priority,
        team: ticketData.team || undefined
      })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast])

  const handleStatusChange = async (status: TicketStatus) => {
    if (!ticket) return
    try {
      setUpdating(true)
      const updated = await update_ticket(ticket.id, { status })
      setTicket(prev => prev ? { ...prev, ...updated } : null)
      setToast('Status updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleAssignAgent = async (agentId: string) => {
    if (!ticket) return
    try {
      setUpdating(true)
      const updated = await assign_ticket(ticket.id, { agent_id: agentId })
      setTicket(prev => prev ? { ...prev, ...updated } : null)
      setToast('Agent assigned successfully')
    } catch (err) {
      setToast((err as Error).message)
    } finally {
      setUpdating(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticket) return
    try {
      const updated = await update_ticket(ticket.id, editForm)
      setTicket(prev => prev ? { ...prev, ...updated } : null)
      setShowEditModal(false)
      setToast('Ticket updated successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticket) return
    try {
      const newComment = await add_ticket_comment(ticket.id, commentForm)
      setTicket(prev => prev ? { 
        ...prev, 
        comments: [...prev.comments, newComment] 
      } : null)
      setShowCommentModal(false)
      setCommentForm({
        content: '',
        author_name: '',
        author_type: 'agent',
        is_internal: false
      })
      setToast('Comment added successfully')
    } catch (err) {
      setToast((err as Error).message)
    }
  }

  if (loading) {
    return <div className="loading">Loading ticket details...</div>
  }

  if (error) {
    return <div className="error">Error loading ticket: {error}</div>
  }

  if (!ticket) {
    return <div className="error">Ticket not found</div>
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Ticket {ticket.ticket_number}</h1>
          <p style={{ color: 'var(--text-muted)' }}>{ticket.subject}</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back to Tickets
          </button>
          <button onClick={() => setShowEditModal(true)} className="btn btn-primary">
            Edit Ticket
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div>
          <div className="card">
            <div className="card-header">
              <h3>Ticket Details</h3>
            </div>
            <div className="card-content">
              <div className="detail-grid">
                <div className="detail-field">
                  <div className="detail-label">Status</div>
                  <select
                    value={ticket.status}
                    onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                    disabled={updating}
                    className="form-select"
                  >
                    {TICKET_STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Priority</div>
                  <div className="detail-value">
                    <span className={`badge badge-priority-${ticket.priority}`}>
                      {ticket.priority}
                    </span>
                  </div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Channel</div>
                  <div className="detail-value">{ticket.channel}</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">SLA Status</div>
                  <div className="detail-value">
                    <span className={`badge badge-sla-${ticket.sla_status}`}>
                      {ticket.sla_status}
                    </span>
                  </div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Customer</div>
                  <div className="detail-value">
                    <div>{ticket.customer_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {ticket.customer_email}
                    </div>
                  </div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Assigned Agent</div>
                  <select
                    value={ticket.assigned_to || ''}
                    onChange={(e) => e.target.value && handleAssignAgent(e.target.value)}
                    disabled={updating}
                    className="form-select"
                  >
                    <option value="">Unassigned</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                  </select>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Team</div>
                  <div className="detail-value">{ticket.team || 'None'}</div>
                </div>
                <div className="detail-field">
                  <div className="detail-label">Created</div>
                  <div className="detail-value">
                    {new Date(ticket.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
                  <div className="detail-label">Description</div>
                  <div className="detail-value">{ticket.description}</div>
                </div>
                {ticket.tags.length > 0 && (
                  <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
                    <div className="detail-label">Tags</div>
                    <div className="skills-list">
                      {ticket.tags.map((tag, index) => (
                        <span key={index} className="skill-tag">{tag}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="comments-section">
            <div className="card">
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <h3>Comments ({ticket.comments.length})</h3>
                <button onClick={() => setShowCommentModal(true)} className="btn btn-sm btn-primary">
                  Add Comment
                </button>
              </div>
              <div className="card-content">
                {ticket.comments.length === 0 ? (
                  <div className="empty-state">No comments yet</div>
                ) : (
                  ticket.comments.map(comment => (
                    <div key={comment.id} className="comment">
                      <div className="comment-header">
                        <div>
                          <span className="comment-author">{comment.author_name}</span>
                          <span className={`badge badge-${comment.author_type}`} style={{ marginLeft: '0.5rem' }}>
                            {comment.author_type}
                          </span>
                          {comment.is_internal && (
                            <span className="badge" style={{ marginLeft: '0.5rem', backgroundColor: 'var(--warning)', color: 'white' }}>
                              Internal
                            </span>
                          )}
                        </div>
                        <div className="comment-meta">
                          {new Date(comment.created_at).toLocaleString()}
                        </div>
                      </div>
                      <div className="comment-content">{comment.content}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="card">
            <div className="card-header">
              <h3>Audit Trail</h3>
            </div>
            <div className="card-content">
              {ticket.audit_events.length === 0 ? (
                <div className="empty-state">No audit events</div>
              ) : (
                <div className="audit-events">
                  {ticket.audit_events.map(event => (
                    <div key={event.id} className={`audit-event audit-event-${event.event_type}`}>
                      <div>
                        <div style={{ fontWeight: '600' }}>{event.event_type.replace('_', ' ')}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          by {event.actor} • {new Date(event.timestamp).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showEditModal && (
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
                      value={editForm.subject || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, subject: e.target.value }))}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      value={editForm.status || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as TicketStatus }))}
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
                      value={editForm.priority || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, priority: e.target.value as Priority }))}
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
                      value={editForm.team || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, team: e.target.value }))}
                      className="form-input"
                    />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Description</label>
                    <textarea
                      value={editForm.description || ''}
                      onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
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

      {showCommentModal && (
        <div className="modal-overlay" onClick={() => setShowCommentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Comment</h3>
              <button onClick={() => setShowCommentModal(false)} className="btn btn-secondary">×</button>
            </div>
            <form onSubmit={handleCommentSubmit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Author Name *</label>
                    <input
                      type="text"
                      value={commentForm.author_name}
                      onChange={(e) => setCommentForm(prev => ({ ...prev, author_name: e.target.value }))}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Author Type *</label>
                    <select
                      value={commentForm.author_type}
                      onChange={(e) => setCommentForm(prev => ({ ...prev, author_type: e.target.value as any }))}
                      className="form-select"
                      required
                    >
                      {AUTHOR_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">
                      <input
                        type="checkbox"
                        checked={commentForm.is_internal}
                        onChange={(e) => setCommentForm(prev => ({ ...prev, is_internal: e.target.checked }))}
                        style={{ marginRight: '0.5rem' }}
                      />
                      Internal Comment
                    </label>
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Comment *</label>
                    <textarea
                      value={commentForm.content}
                      onChange={(e) => setCommentForm(prev => ({ ...prev, content: e.target.value }))}
                      className="textarea"
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowCommentModal(false)} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Add Comment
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

export default TicketDetailPage