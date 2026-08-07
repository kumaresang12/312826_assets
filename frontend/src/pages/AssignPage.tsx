import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_ticket, update_ticket, delete_ticket, assign_ticket, update_ticket_status, list_ticket_comments, create_comment, list_agents, list_categories } from '../api-client';
import type { TicketResponse, TicketUpdate, CommentResponse, CommentCreate, AgentResponse, CategoryResponse } from '../types';
import { TICKET_STATUS_OPTIONS, PRIORITY_OPTIONS, RESOLUTION_CATEGORY_OPTIONS } from '../types';
export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<TicketResponse | null>(null);
  const [comments, setComments] = useState<CommentResponse[]>([]);
  const [agents, setAgents] = useState<AgentResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [editForm, setEditForm] = useState<TicketUpdate>({});
  const [statusForm, setStatusForm] = useState<{ status: string; resolution_summary?: string; resolution_category?: string }>({ status: '' });
  const [assignForm, setAssignForm] = useState({ agent_id: '' });
  const [commentForm, setCommentForm] = useState<CommentCreate>({ content: '', author_name: '', is_internal: false });
  const [saving, setSaving] = useState(false);
  const [includeInternal, setIncludeInternal] = useState(true);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [ticketData, commentsData, agentsData, catsData] = await Promise.all([
        get_ticket(id),
        list_ticket_comments(id, true),
        list_agents({ page_size: 100, is_available: true }),
        list_categories({}),
      ]);
      setTicket(ticketData);
      setComments(commentsData.items);
      setAgents(agentsData.items);
      setCategories(catsData.items);
      setEditForm({ subject: ticketData.subject, description: ticketData.description, priority: ticketData.priority, category_id: ticketData.category_id });
      setStatusForm({ status: ticketData.status });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_ticket(id, editForm);
      setTicket(updated);
      setShowEditModal(false);
      setToast('Ticket updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleStatusChange = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_ticket_status(id, statusForm);
      setTicket(updated);
      setShowStatusModal(false);
      setToast('Status updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleAssign = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await assign_ticket(id, assignForm.agent_id);
      setTicket(updated);
      setShowAssignModal(false);
      setToast('Agent assigned successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleAddComment = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const newComment = await create_comment(id, commentForm);
      setComments(c => [...c, newComment]);
      setShowCommentModal(false);
      setCommentForm({ content: '', author_name: '', is_internal: false });
      setToast('Comment added successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to delete this ticket?')) return;
    try {
      await delete_ticket(id);
      navigate('/tickets');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const filteredComments = includeInternal ? comments : comments.filter(c => !c.is_internal);
  const isResolvingStatus = statusForm.status === 'resolved' || statusForm.status === 'closed';
  if (loading) return <div className="loading">Loading ticket...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!ticket) return <div className="error">Ticket not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/tickets')} style={{ marginBottom: 12 }}>← Back to Tickets</button>
          <h1 className="detail-title">{ticket.ticket_number}: {ticket.subject}</h1>
          <div className="detail-meta">
            <span className={`pill pill-${ticket.priority}`}>{ticket.priority.toUpperCase()}</span>
            <span className={`pill pill-${ticket.status}`}>{ticket.status.replace(/_/g, ' ')}</span>
            <span className={`pill pill-${ticket.sla_status}`}>SLA: {ticket.sla_status.replace(/_/g, ' ')}</span>
          </div>
        </div>
        <div className="actions-row">
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-secondary" onClick={() => setShowStatusModal(true)}>Change Status</button>
          <button className="btn btn-secondary" onClick={() => setShowAssignModal(true)}>Assign Agent</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div>
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">Ticket Details</div>
            <div className="card-body">
              <div className="detail-row"><div className="detail-label">Description</div><div className="detail-value">{ticket.description}</div></div>
              <div className="detail-row"><div className="detail-label">Customer</div><div className="detail-value">{ticket.customer_name}</div></div>
              <div className="detail-row"><div className="detail-label">Category</div><div className="detail-value">{ticket.category_name}</div></div>
              <div className="detail-row"><div className="detail-label">Source</div><div className="detail-value">{ticket.source_channel}</div></div>
              <div className="detail-row"><div className="detail-label">Agent</div><div className="detail-value">{ticket.assigned_agent_name || 'Unassigned'}</div></div>
              <div className="detail-row"><div className="detail-label">SLA Due</div><div className="detail-value">{ticket.sla_due_at ? new Date(ticket.sla_due_at).toLocaleString() : 'N/A'}</div></div>
              <div className="detail-row"><div className="detail-label">Created</div><div className="detail-value">{new Date(ticket.created_at).toLocaleString()}</div></div>
              <div className="detail-row"><div className="detail-label">Updated</div><div className="detail-value">{new Date(ticket.updated_at).toLocaleString()}</div></div>
              {ticket.resolution_summary && <div className="detail-row"><div className="detail-label">Resolution</div><div className="detail-value">{ticket.resolution_summary}</div></div>}
              {ticket.resolution_category && <div className="detail-row"><div className="detail-label">Resolution Type</div><div className="detail-value">{ticket.resolution_category.replace(/_/g, ' ')}</div></div>}
              {ticket.resolved_at && <div className="detail-row"><div className="detail-label">Resolved At</div><div className="detail-value">{new Date(ticket.resolved_at).toLocaleString()}</div></div>}
              {ticket.closed_at && <div className="detail-row"><div className="detail-label">Closed At</div><div className="detail-value">{new Date(ticket.closed_at).toLocaleString()}</div></div>}
            </div>
          </div>
          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Comments ({filteredComments.length})</span>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <label style={{ fontSize: 13 }}>
                  <input type="checkbox" checked={includeInternal} onChange={(e) => setIncludeInternal(e.target.checked)} style={{ marginRight: 6 }} />
                  Show internal
                </label>
                <button className="btn btn-sm btn-primary" onClick={() => setShowCommentModal(true)}>Add Comment</button>
              </div>
            </div>
            <div className="card-body">
              {filteredComments.length === 0 ? (
                <div className="empty-state"><p>No comments yet.</p></div>
              ) : (
                <ul className="comment-list">
                  {filteredComments.map(c => (
                    <li key={c.id} className={`comment-item ${c.is_internal ? 'comment-internal' : ''}`}>
                      <div className="comment-header">
                        <span className="comment-author">{c.author_name} {c.is_internal && <span style={{ fontWeight: 400, color: 'var(--warning)' }}>(Internal)</span>}</span>
                        <span className="comment-date">{new Date(c.created_at).toLocaleString()}</span>
                      </div>
                      <div className="comment-content">{c.content}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
        <div>
          <div className="card">
            <div className="card-header">Quick Info</div>
            <div className="card-body">
              <div className="detail-row"><div className="detail-label">Ticket #</div><div className="detail-value">{ticket.ticket_number}</div></div>
              <div className="detail-row"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${ticket.status}`}>{ticket.status.replace(/_/g, ' ')}</span></div></div>
              <div className="detail-row"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill pill-${ticket.priority}`}>{ticket.priority.toUpperCase()}</span></div></div>
              <div className="detail-row"><div className="detail-label">SLA Status</div><div className="detail-value"><span className={`pill pill-${ticket.sla_status}`}>{ticket.sla_status.replace(/_/g, ' ')}</span></div></div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Ticket</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Subject</label><input type="text" className="form-input" value={editForm.subject || ''} onChange={(e) => setEditForm(f => ({ ...f, subject: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm(f => ({ ...f, priority: e.target.value as TicketUpdate['priority'] }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={editForm.category_id || ''} onChange={(e) => setEditForm(f => ({ ...f, category_id: e.target.value }))}>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Change Status</h2><button className="modal-close" onClick={() => setShowStatusModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={statusForm.status} onChange={(e) => setStatusForm(f => ({ ...f, status: e.target.value }))}>{TICKET_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
              {isResolvingStatus && (
                <>
                  <div className="form-group"><label className="form-label required">Resolution Summary</label><textarea className="form-textarea" value={statusForm.resolution_summary || ''} onChange={(e) => setStatusForm(f => ({ ...f, resolution_summary: e.target.value }))} placeholder="Minimum 50 characters..." /></div>
                  <div className="form-group"><label className="form-label required">Resolution Category</label><select className="form-select" value={statusForm.resolution_category || ''} onChange={(e) => setStatusForm(f => ({ ...f, resolution_category: e.target.value }))}><option value="">Select...</option>{RESOLUTION_CATEGORY_OPTIONS.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}</select></div>
                </>
              )}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleStatusChange} disabled={saving || (isResolvingStatus && (!statusForm.resolution_summary || statusForm.resolution_summary.length < 50 || !statusForm.resolution_category))}>{saving ? 'Updating...' : 'Update Status'}</button></div>
          </div>
        </div>
      )}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Assign Agent</h2><button className="modal-close" onClick={() => setShowAssignModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Agent</label><select className="form-select" value={assignForm.agent_id} onChange={(e) => setAssignForm({ agent_id: e.target.value })}><option value="">Select agent...</option>{agents.map(a => <option key={a.id} value={a.id}>{a.name} ({a.tier.toUpperCase()}) - {a.current_queue_count}/{a.max_queue_size}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAssign} disabled={saving || !assignForm.agent_id}>{saving ? 'Assigning...' : 'Assign'}</button></div>
          </div>
        </div>
      )}
      {showCommentModal && (
        <div className="modal-overlay" onClick={() => setShowCommentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Comment</h2><button className="modal-close" onClick={() => setShowCommentModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Author Name</label><input type="text" className="form-input" value={commentForm.author_name} onChange={(e) => setCommentForm(f => ({ ...f, author_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Content</label><textarea className="form-textarea" value={commentForm.content} onChange={(e) => setCommentForm(f => ({ ...f, content: e.target.value }))} /></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={commentForm.is_internal || false} onChange={(e) => setCommentForm(f => ({ ...f, is_internal: e.target.checked }))} /><span>Internal comment (not visible to customer)</span></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCommentModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleAddComment} disabled={saving || !commentForm.content || !commentForm.author_name}>{saving ? 'Adding...' : 'Add Comment'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}