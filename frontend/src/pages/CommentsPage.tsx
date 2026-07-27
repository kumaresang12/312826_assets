import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, add_ticket_comment, escalate_ticket } from '../api-client';
import type { 
  TicketResponse, 
  CommentCreateRequest, 
  EscalationRequest 
} from '../types';
import { 
  AUTHOR_TYPE_OPTIONS, 
  ESCALATION_REASON_OPTIONS, 
  ESCALATION_LEVEL_OPTIONS 
} from '../types';

export default function CommentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [addingComment, setAddingComment] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);

  const [commentForm, setCommentForm] = useState<CommentCreateRequest>({
    content: '',
    author_type: 'agent',
    author_name: '',
    is_internal: false
  });

  const [escalationForm, setEscalationForm] = useState<EscalationRequest>({
    reason: 'complexity',
    handoff_notes: ''
  });

  const loadTicket = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await get_ticket(id);
      setTicket(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
  }, [id]);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setAddingComment(true);
      await add_ticket_comment(id, commentForm);
      setCommentForm({
        content: '',
        author_type: 'agent',
        author_name: '',
        is_internal: false
      });
      setToast('Comment added successfully');
      loadTicket();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setAddingComment(false);
    }
  };

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      setEscalating(true);
      await escalate_ticket(id, escalationForm);
      setShowEscalateModal(false);
      setEscalationForm({
        reason: 'complexity',
        handoff_notes: ''
      });
      setToast('Ticket escalated successfully');
      loadTicket();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setEscalating(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getBadgeClass = (type: string, value: string) => {
    return `badge badge-${value.replace('_', '')}`;
  };

  if (loading) return <div className="loading">Loading ticket details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!ticket) return <div className="error">Ticket not found</div>;

  return (
    <div>
      {toast && (
        <div className="toast" onClick={() => setToast(null)}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <h1 className="page-title">Ticket #{ticket.ticket_number}</h1>
        <p className="page-subtitle">{ticket.title}</p>
      </div>

      <div className="section-actions">
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <button className="btn btn-warning" onClick={() => setShowEscalateModal(true)}>
          Escalate
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Ticket Details</h3>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div>
            <strong>Status:</strong>
            <div><span className={getBadgeClass('status', ticket.status)}>{ticket.status}</span></div>
          </div>
          <div>
            <strong>Priority:</strong>
            <div>{ticket.priority ? <span className={getBadgeClass('priority', ticket.priority)}>{ticket.priority}</span> : 'Not set'}</div>
          </div>
          <div>
            <strong>Category:</strong>
            <div>{ticket.category || 'Not categorized'}</div>
          </div>
          <div>
            <strong>Impact:</strong>
            <div><span className={getBadgeClass('impact', ticket.impact)}>{ticket.impact}</span></div>
          </div>
          <div>
            <strong>Urgency:</strong>
            <div><span className={getBadgeClass('urgency', ticket.urgency)}>{ticket.urgency}</span></div>
          </div>
          <div>
            <strong>Assigned Team:</strong>
            <div>{ticket.assigned_team_name || 'Unassigned'}</div>
          </div>
          <div>
            <strong>Assigned Agent:</strong>
            <div>{ticket.assigned_agent || 'Unassigned'}</div>
          </div>
          <div>
            <strong>Requester:</strong>
            <div>{ticket.requester_email}</div>
          </div>
          <div>
            <strong>Created:</strong>
            <div>{formatDate(ticket.created_at)}</div>
          </div>
          <div>
            <strong>Updated:</strong>
            <div>{formatDate(ticket.updated_at)}</div>
          </div>
        </div>
        {ticket.description && (
          <div style={{ marginTop: '1rem' }}>
            <strong>Description:</strong>
            <p style={{ marginTop: '0.5rem' }}>{ticket.description}</p>
          </div>
        )}
        {ticket.resolution && (
          <div style={{ marginTop: '1rem' }}>
            <strong>Resolution:</strong>
            <p style={{ marginTop: '0.5rem' }}>{ticket.resolution}</p>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Comments ({ticket.comments?.length || 0})</h3>
        </div>
        {ticket.comments && ticket.comments.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {ticket.comments.map(comment => (
              <div
                key={comment.id}
                style={{
                  padding: '1rem',
                  backgroundColor: comment.is_internal ? '#fef3c7' : '#f9fafb',
                  borderRadius: 'var(--border-radius)',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <div>
                    <strong>{comment.author_name || 'Anonymous'}</strong>
                    <span className={`badge badge-${comment.author_type}`} style={{ marginLeft: '0.5rem' }}>
                      {comment.author_type}
                    </span>
                    {comment.is_internal && (
                      <span className="badge" style={{ marginLeft: '0.5rem', backgroundColor: '#f59e0b', color: 'white' }}>
                        Internal
                      </span>
                    )}
                  </div>
                  <small style={{ color: 'var(--text-secondary)' }}>{formatDate(comment.created_at)}</small>
                </div>
                <p>{comment.content}</p>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)' }}>No comments yet.</p>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Add Comment</h3>
        </div>
        <form onSubmit={handleCommentSubmit}>
          <div className="form-group">
            <label className="form-label">Comment *</label>
            <textarea
              className="form-textarea"
              required
              value={commentForm.content}
              onChange={(e) => setCommentForm(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Enter your comment..."
            />
          </div>
          <div className="form-group">
            <label className="form-label">Author Type *</label>
            <select
              className="form-select"
              required
              value={commentForm.author_type}
              onChange={(e) => setCommentForm(prev => ({ ...prev, author_type: e.target.value as any }))}
            >
              {AUTHOR_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Author Name</label>
            <input
              type="text"
              className="form-input"
              value={commentForm.author_name}
              onChange={(e) => setCommentForm(prev => ({ ...prev, author_name: e.target.value }))}
              placeholder="Your name"
            />
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center' }}>
              <input
                type="checkbox"
                className="form-checkbox"
                checked={commentForm.is_internal || false}
                onChange={(e) => setCommentForm(prev => ({ ...prev, is_internal: e.target.checked }))}
              />
              Internal comment (not visible to customer)
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={addingComment}>
            {addingComment ? 'Adding...' : 'Add Comment'}
          </button>
        </form>
      </div>

      {showEscalateModal && (
        <div className="modal-overlay" onClick={() => setShowEscalateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Escalate Ticket</h2>
              <button className="modal-close" onClick={() => setShowEscalateModal(false)}>×</button>
            </div>
            <form onSubmit={handleEscalateSubmit}>
              <div className="form-group">
                <label className="form-label">Escalation Reason *</label>
                <select
                  className="form-select"
                  required
                  value={escalationForm.reason}
                  onChange={(e) => setEscalationForm(prev => ({ ...prev, reason: e.target.value as any }))}
                >
                  {ESCALATION_REASON_OPTIONS.map(reason => (
                    <option key={reason} value={reason}>{reason}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Handoff Notes *</label>
                <textarea
                  className="form-textarea"
                  required
                  value={escalationForm.handoff_notes}
                  onChange={(e) => setEscalationForm(prev => ({ ...prev, handoff_notes: e.target.value }))}
                  placeholder="Provide context and details for the next level..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Target Level</label>
                <select
                  className="form-select"
                  value={escalationForm.target_level || ''}
                  onChange={(e) => setEscalationForm(prev => ({ ...prev, target_level: e.target.value ? Number(e.target.value) as any : undefined }))}
                >
                  <option value="">Auto-assign next level</option>
                  {ESCALATION_LEVEL_OPTIONS.map(level => (
                    <option key={level} value={level}>Level {level}</option>
                  ))}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEscalateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-warning" disabled={escalating}>
                  {escalating ? 'Escalating...' : 'Escalate Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}