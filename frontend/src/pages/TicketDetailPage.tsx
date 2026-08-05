import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, update_ticket, list_ticket_comments, create_ticket_comment, assign_ticket, escalate_ticket, resolve_ticket, list_agents } from '../api-client';
import type { TicketResponse, TicketUpdate, CommentResponse, CommentCreate, AgentResponse, Status, Priority, Category } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS, CATEGORY_OPTIONS } from '../types';
export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [comments, setComments] = useState<CommentResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [editForm, setEditForm] = useState<TicketUpdate>({});
  const [assignAgentId, setAssignAgentId] = useState('');
  const [escalateReason, setEscalateReason] = useState('');
  const [resolveNotes, setResolveNotes] = useState('');
  const [commentForm, setCommentForm] = useState<CommentCreate>({ content: '', author_name: '', is_internal: false });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [ticketData, commentsData, agentsData] = await Promise.all([
        get_ticket(id),
        list_ticket_comments(id),
        list_agents({ is_available: true, page_size: 100 }),
      ]);
      setTicket(ticketData);
      setComments(commentsData.items);
      setAgents(agentsData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_ticket(id, editForm);
      setTicket(updated);
      setShowEditModal(false);
      setToast('Ticket updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleAssign = async () => {
    if (!id || !assignAgentId) return;
    setSubmitting(true);
    try {
      const updated = await assign_ticket(id, { agent_id: assignAgentId });
      setTicket(updated);
      setShowAssignModal(false);
      setAssignAgentId('');
      setToast('Ticket assigned');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEscalate = async () => {
    if (!id || !escalateReason) return;
    setSubmitting(true);
    try {
      const updated = await escalate_ticket(id, { reason: escalateReason });
      setTicket(updated);
      setShowEscalateModal(false);
      setEscalateReason('');
      setToast('Ticket escalated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleResolve = async () => {
    if (!id || !resolveNotes) return;
    setSubmitting(true);
    try {
      const updated = await resolve_ticket(id, { resolution_notes: resolveNotes });
      setTicket(updated);
      setShowResolveModal(false);
      setResolveNotes('');
      setToast('Ticket resolved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleAddComment = async () => {
    if (!id || !commentForm.content || !commentForm.author_name) return;
    setSubmitting(true);
    try {
      const newComment = await create_ticket_comment(id, commentForm);
      setComments([...comments, newComment]);
      setShowCommentModal(false);
      setCommentForm({ content: '', author_name: '', is_internal: false });
      setToast('Comment added');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openEditModal = () => {
    if (!ticket) return;
    setEditForm({
      subject: ticket.subject,
      description: ticket.description,
      status: ticket.status,
      category: ticket.category || undefined,
      priority: ticket.priority,
      tags: ticket.tags,
    });
    setShowEditModal(true);
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading ticket...</div>;
  if (!ticket) return <div className="empty-state"><p>Ticket not found</p></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{ticket.ticket_number}</h1>
        </div>
      </div>
      <div className="actions-bar">
        <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
        <button className="btn btn-secondary" onClick={() => setShowAssignModal(true)}>Assign</button>
        <button className="btn btn-secondary" onClick={() => setShowEscalateModal(true)}>Escalate</button>
        <button className="btn btn-primary" onClick={() => setShowResolveModal(true)}>Resolve</button>
      </div>
      <div className="detail-grid">
        <div>
          <div className="card">
            <div className="card-header">Ticket Details</div>
            <div className="card-body">
              <h2 style={{ marginBottom: '16px' }}>{ticket.subject}</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', whiteSpace: 'pre-wrap' }}>{ticket.description}</p>
              <div className="detail-section">
                <div className="detail-row">
                  <span className="detail-label">Status</span>
                  <span className={`pill pill-${ticket.status}`}>{ticket.status.replace('_', ' ')}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Priority</span>
                  <span className={`pill pill-${ticket.priority}`}>{ticket.priority.toUpperCase()}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Category</span>
                  <span className="detail-value">{ticket.category?.replace('_', ' ') || '-'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Support Tier</span>
                  <span className={`pill pill-${ticket.support_tier}`}>{ticket.support_tier.toUpperCase()}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Channel</span>
                  <span className="detail-value">{ticket.channel.replace('_', ' ')}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Tags</span>
                  <span className="detail-value">{ticket.tags.length > 0 ? ticket.tags.join(', ') : '-'}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Comments ({comments.length})</span>
              <button className="btn btn-sm btn-primary" onClick={() => setShowCommentModal(true)}>Add Comment</button>
            </div>
            <div className="card-body">
              {comments.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>No comments yet</p>
              ) : (
                <div className="comment-list">
                  {comments.map(comment => (
                    <div key={comment.id} className="comment-item">
                      <div className="comment-header">
                        <span>
                          <span className="comment-author">{comment.author_name}</span>
                          {comment.is_internal && <span className="comment-internal">Internal</span>}
                        </span>
                        <span className="comment-date">{new Date(comment.created_at).toLocaleString()}</span>
                      </div>
                      <div className="comment-content">{comment.content}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div>
          <div className="card">
            <div className="card-header">Customer Info</div>
            <div className="card-body">
              <div className="detail-row">
                <span className="detail-label">Name</span>
                <span className="detail-value">{ticket.customer_name}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Email</span>
                <span className="detail-value">{ticket.customer_email}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Phone</span>
                <span className="detail-value">{ticket.customer_phone || '-'}</span>
              </div>
            </div>
          </div>
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">Assignment</div>
            <div className="card-body">
              <div className="detail-row">
                <span className="detail-label">Assigned To</span>
                <span className="detail-value">{ticket.assigned_agent_name || 'Unassigned'}</span>
              </div>
            </div>
          </div>
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">Timeline</div>
            <div className="card-body">
              <div className="detail-row">
                <span className="detail-label">Created</span>
                <span className="detail-value">{new Date(ticket.created_at).toLocaleString()}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Updated</span>
                <span className="detail-value">{new Date(ticket.updated_at).toLocaleString()}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">First Response</span>
                <span className="detail-value">{ticket.first_response_at ? new Date(ticket.first_response_at).toLocaleString() : '-'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Resolved</span>
                <span className="detail-value">{ticket.resolved_at ? new Date(ticket.resolved_at).toLocaleString() : '-'}</span>
              </div>
            </div>
          </div>
          {ticket.resolution_notes && (
            <div className="card" style={{ marginTop: '24px' }}>
              <div className="card-header">Resolution Notes</div>
              <div className="card-body">
                <p style={{ whiteSpace: 'pre-wrap' }}>{ticket.resolution_notes}</p>
              </div>
            </div>
          )}
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Subject *</label>
                <input type="text" className="input" value={editForm.subject || ''} onChange={e => setEditForm(f => ({ ...f, subject: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Description *</label>
                <textarea className="textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Status *</label>
                  <select className="select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority *</label>
                  <select className="select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Category</label>
                <select className="select" value={editForm.category || ''} onChange={e => setEditForm(f => ({ ...f, category: e.target.value as Category || undefined }))}>
                  <option value="">Select...</option>
                  {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Tags (comma-separated)</label>
                <input type="text" className="input" value={(editForm.tags || []).join(', ')} onChange={e => setEditForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Ticket</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Select Agent *</label>
                <select className="select" value={assignAgentId} onChange={e => setAssignAgentId(e.target.value)}>
                  <option value="">Select an agent...</option>
                  {agents.map(agent => (
                    <option key={agent.id} value={agent.id}>{agent.name} ({agent.tier.toUpperCase()} - {agent.team})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !assignAgentId}>{submitting ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {showEscalateModal && (
        <div className="modal-overlay" onClick={() => setShowEscalateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Escalate Ticket</h2>
              <button className="modal-close" onClick={() => setShowEscalateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Escalation Reason *</label>
                <textarea className="textarea" value={escalateReason} onChange={e => setEscalateReason(e.target.value)} placeholder="Why is this ticket being escalated?" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEscalateModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleEscalate} disabled={submitting || !escalateReason}>{submitting ? 'Escalating...' : 'Escalate'}</button>
            </div>
          </div>
        </div>
      )}
      {showResolveModal && (
        <div className="modal-overlay" onClick={() => setShowResolveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Resolve Ticket</h2>
              <button className="modal-close" onClick={() => setShowResolveModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Resolution Notes *</label>
                <textarea className="textarea" value={resolveNotes} onChange={e => setResolveNotes(e.target.value)} placeholder="Describe how the ticket was resolved..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowResolveModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleResolve} disabled={submitting || !resolveNotes}>{submitting ? 'Resolving...' : 'Resolve'}</button>
            </div>
          </div>
        </div>
      )}
      {showCommentModal && (
        <div className="modal-overlay" onClick={() => setShowCommentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Comment</h2>
              <button className="modal-close" onClick={() => setShowCommentModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Author Name *</label>
                <input type="text" className="input" value={commentForm.author_name} onChange={e => setCommentForm(f => ({ ...f, author_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label>Comment *</label>
                <textarea className="textarea" value={commentForm.content} onChange={e => setCommentForm(f => ({ ...f, content: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="checkbox-group">
                  <input type="checkbox" checked={commentForm.is_internal} onChange={e => setCommentForm(f => ({ ...f, is_internal: e.target.checked }))} />
                  Internal comment (not visible to customer)
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCommentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddComment} disabled={submitting || !commentForm.content || !commentForm.author_name}>{submitting ? 'Adding...' : 'Add Comment'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}