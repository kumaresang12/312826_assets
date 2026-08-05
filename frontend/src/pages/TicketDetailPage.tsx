import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, update_ticket, list_ticket_comments, create_ticket_comment, assign_ticket, transition_ticket_status, list_agents } from '../api-client';
import { STATUS_OPTIONS, CATEGORY_OPTIONS, SEVERITY_OPTIONS } from '../types';
import type { TicketResponse, TicketUpdate, CommentResponse, CommentCreate, AgentResponse, Category, Severity } from '../types';
export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [comments, setComments] = useState<CommentResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editForm, setEditForm] = useState<TicketUpdate>({});
  const [commentForm, setCommentForm] = useState<CommentCreate>({ content: '', author_name: '', is_internal: false });
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [ticketData, commentsData, agentsData] = await Promise.all([
          get_ticket(id),
          list_ticket_comments(id),
          list_agents({ page_size: 100 })
        ]);
        setTicket(ticketData);
        setComments(commentsData.items);
        setAgents(agentsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleEdit = async () => {
    if (!ticket) return;
    setSubmitting(true);
    try {
      const updated = await update_ticket(ticket.id, editForm);
      setTicket(updated);
      setShowEditModal(false);
      showToast('Ticket updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleAddComment = async () => {
    if (!ticket) return;
    setSubmitting(true);
    try {
      const newComment = await create_ticket_comment(ticket.id, commentForm);
      setComments(prev => [...prev, newComment]);
      setShowCommentModal(false);
      setCommentForm({ content: '', author_name: '', is_internal: false });
      showToast('Comment added', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleAssign = async () => {
    if (!ticket || !selectedAgentId) return;
    setSubmitting(true);
    try {
      const updated = await assign_ticket(ticket.id, selectedAgentId);
      setTicket(updated);
      setShowAssignModal(false);
      showToast('Ticket assigned', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleTransition = async (newStatus: string) => {
    if (!ticket) return;
    try {
      const updated = await transition_ticket_status(ticket.id, newStatus);
      setTicket(updated);
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = () => {
    if (!ticket) return;
    setEditForm({
      title: ticket.title,
      description: ticket.description,
      category: ticket.category,
      severity: ticket.severity,
      resolution_summary: ticket.resolution_summary || ''
    });
    setShowEditModal(true);
  };
  if (loading) return <div className="loading">Loading ticket...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!ticket) return <div className="error-message">Ticket not found</div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{ticket.ticket_number}</h1>
          <span className={`badge ${ticket.status === 'NEW' ? 'badge-blue' : ticket.status === 'IN_PROGRESS' ? 'badge-indigo' : ticket.status === 'RESOLVED' ? 'badge-green' : 'badge-gray'}`}>{ticket.status.replace(/_/g, ' ')}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowAssignModal(true)}>Assign</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>{ticket.title}</h2>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>{ticket.description}</p>
        <div className="detail-section">
          <div className="detail-section-title">Ticket Details</div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Category</div><div className="detail-value">{ticket.category}</div></div>
            <div className="detail-item"><div className="detail-label">Severity</div><div className="detail-value"><span className={`badge ${ticket.severity === 'Critical' ? 'badge-red' : ticket.severity === 'High' ? 'badge-orange' : ticket.severity === 'Medium' ? 'badge-yellow' : 'badge-gray'}`}>{ticket.severity}</span></div></div>
            <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`badge ${ticket.priority_label.startsWith('P1') ? 'badge-red' : ticket.priority_label.startsWith('P2') ? 'badge-yellow' : 'badge-blue'}`}>{ticket.priority_label}</span></div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">
              <select value={ticket.status} onChange={e => handleTransition(e.target.value)} style={{ padding: '0.25rem' }}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
              </select>
            </div></div>
            <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{ticket.assigned_agent_name || 'Unassigned'}</div></div>
            <div className="detail-item"><div className="detail-label">Waiting Time</div><div className={ticket.is_sla_breached ? 'detail-value sla-breach' : 'detail-value'}>{ticket.waiting_time_minutes} minutes{ticket.is_sla_breached && ' ⚠️'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Product Information</div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Product</div><div className="detail-value">{ticket.product_name}</div></div>
            <div className="detail-item"><div className="detail-label">Version</div><div className="detail-value">{ticket.product_version || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Module</div><div className="detail-value">{ticket.product_module || '-'}</div></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-title">Reporter Information</div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{ticket.reporter_name}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{ticket.reporter_email}</div></div>
            <div className="detail-item"><div className="detail-label">Phone</div><div className="detail-value">{ticket.reporter_phone || '-'}</div></div>
          </div>
        </div>
        {ticket.resolution_summary && (
          <div className="detail-section">
            <div className="detail-section-title">Resolution</div>
            <p>{ticket.resolution_summary}</p>
          </div>
        )}
        <div className="detail-section">
          <div className="detail-section-title">Timestamps</div>
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(ticket.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(ticket.updated_at).toLocaleString()}</div></div>
            {ticket.first_response_at && <div className="detail-item"><div className="detail-label">First Response</div><div className="detail-value">{new Date(ticket.first_response_at).toLocaleString()}</div></div>}
            {ticket.resolved_at && <div className="detail-item"><div className="detail-label">Resolved</div><div className="detail-value">{new Date(ticket.resolved_at).toLocaleString()}</div></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Comments ({comments.length})</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowCommentModal(true)}>Add Comment</button>
        </div>
        {comments.length === 0 ? (
          <div className="empty-state"><p>No comments yet.</p></div>
        ) : (
          <div className="comments-list">
            {comments.map(c => (
              <div key={c.id} className={`comment-item ${c.is_internal ? 'comment-internal' : ''}`}>
                <div className="comment-header">
                  <span className="comment-author">{c.author_name}{c.is_internal && ' (Internal)'}</span>
                  <span className="comment-date">{new Date(c.created_at).toLocaleString()}</span>
                </div>
                <div className="comment-content">{c.content}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Ticket</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Title</label>
              <input value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select value={editForm.category || ''} onChange={e => setEditForm(f => ({ ...f, category: e.target.value as Category }))}>
                {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Severity</label>
              <select value={editForm.severity || ''} onChange={e => setEditForm(f => ({ ...f, severity: e.target.value as Severity }))}>
                {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Resolution Summary</label>
              <textarea value={editForm.resolution_summary || ''} onChange={e => setEditForm(f => ({ ...f, resolution_summary: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showCommentModal && (
        <div className="modal-overlay" onClick={() => setShowCommentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Comment</h2>
              <button className="modal-close" onClick={() => setShowCommentModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Author Name *</label>
              <input value={commentForm.author_name} onChange={e => setCommentForm(f => ({ ...f, author_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Content *</label>
              <textarea value={commentForm.content} onChange={e => setCommentForm(f => ({ ...f, content: e.target.value }))} />
            </div>
            <div className="form-group">
              <label><input type="checkbox" checked={commentForm.is_internal || false} onChange={e => setCommentForm(f => ({ ...f, is_internal: e.target.checked }))} style={{ marginRight: '0.5rem' }} />Internal Note</label>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCommentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddComment} disabled={submitting}>{submitting ? 'Adding...' : 'Add Comment'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Assign Ticket</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <div className="form-group">
              <label>Select Agent</label>
              <select value={selectedAgentId} onChange={e => setSelectedAgentId(e.target.value)}>
                <option value="">Select an agent...</option>
                {agents.filter(a => a.is_active).map(a => <option key={a.id} value={a.id}>{a.name} ({a.assigned_ticket_count} tickets)</option>)}
              </select>
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={submitting || !selectedAgentId}>{submitting ? 'Assigning...' : 'Assign'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}