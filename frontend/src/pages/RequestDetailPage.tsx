import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_request, update_request, delete_request, create_comment, update_comment, delete_comment, get_categories, get_users } from '../api-client';
import type { RequestDetailResponse, RequestUpdate, CommentCreate, CategoryResponse, UserResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<RequestDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<RequestUpdate>({});
  const [newComment, setNewComment] = useState<CommentCreate>({ content: '', is_internal: false, author_id: '' });
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editCommentContent, setEditCommentContent] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [req, cats, usersRes] = await Promise.all([
          get_request(id),
          get_categories(),
          get_users({ page_size: 100 })
        ]);
        setRequest(req);
        setCategories(cats);
        setUsers(usersRes.items.filter(u => u.role === 'agent' || u.role === 'admin'));
        const currentUser = localStorage.getItem('current_user');
        if (currentUser) {
          const user = JSON.parse(currentUser);
          setNewComment(prev => ({ ...prev, author_id: user.id }));
        }
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleStatusChange = async (status: Status) => {
    if (!id || !request) return;
    setSaving(true);
    try {
      await update_request(id, { status });
      setRequest({ ...request, status });
      setToast({ type: 'success', message: 'Status updated' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleAssigneeChange = async (assignee_id: string | null) => {
    if (!id || !request) return;
    setSaving(true);
    try {
      await update_request(id, { assignee_id });
      const assignee = users.find(u => u.id === assignee_id);
      setRequest({ ...request, assignee_id, assignee_name: assignee?.name || null });
      setToast({ type: 'success', message: 'Assignee updated' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleEditSubmit = async () => {
    if (!id || !request) return;
    setSaving(true);
    try {
      await update_request(id, editForm);
      const updated = await get_request(id);
      setRequest(updated);
      setEditModal(false);
      setToast({ type: 'success', message: 'Request updated' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this request?')) return;
    try {
      await delete_request(id);
      navigate('/requests');
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleAddComment = async () => {
    if (!id || !newComment.content.trim()) return;
    setSaving(true);
    try {
      const comment = await create_comment(id, newComment);
      setRequest({ ...request!, comments: [...request!.comments, comment] });
      setNewComment({ ...newComment, content: '' });
      setToast({ type: 'success', message: 'Comment added' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleUpdateComment = async (commentId: string) => {
    setSaving(true);
    try {
      const updated = await update_comment(commentId, { content: editCommentContent });
      setRequest({
        ...request!,
        comments: request!.comments.map(c => c.id === commentId ? updated : c)
      });
      setEditingComment(null);
      setToast({ type: 'success', message: 'Comment updated' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await delete_comment(commentId);
      setRequest({ ...request!, comments: request!.comments.filter(c => c.id !== commentId) });
      setToast({ type: 'success', message: 'Comment deleted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  if (loading) {
    return (
      <div className="detail-grid">
        <div className="card"><div className="skeleton" style={{ height: 300 }}></div></div>
        <div className="card"><div className="skeleton" style={{ height: 200 }}></div></div>
      </div>
    );
  }
  if (error || !request) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error || 'Request not found'}</p></div>;
  }
  return (
    <div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => { setEditForm(request); setEditModal(true); }}>Edit Request</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{request.ticket_id}</span>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginTop: '0.25rem' }}>{request.title}</h2>
              </div>
              <span className={`pill pill-${request.sla_status}`}>{request.sla_status.replace('_', ' ')}</span>
            </div>
            <div className="grid-2" style={{ marginBottom: '1rem' }}>
              <div className="detail-section">
                <div className="detail-label">Status</div>
                <select
                  className="form-select"
                  value={request.status}
                  onChange={e => handleStatusChange(e.target.value as Status)}
                  disabled={saving}
                >
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="detail-section">
                <div className="detail-label">Priority</div>
                <span className={`pill pill-${request.priority}`}>{request.priority}</span>
              </div>
              <div className="detail-section">
                <div className="detail-label">Category</div>
                <div className="detail-value">{request.category_name}{request.sub_category && ` / ${request.sub_category}`}</div>
              </div>
              <div className="detail-section">
                <div className="detail-label">Due Date</div>
                <div className="detail-value">{request.due_date ? new Date(request.due_date).toLocaleDateString() : 'Not set'}</div>
              </div>
              <div className="detail-section">
                <div className="detail-label">Requester</div>
                <div className="detail-value">{request.requester_name}</div>
              </div>
              <div className="detail-section">
                <div className="detail-label">Assignee</div>
                <select
                  className="form-select"
                  value={request.assignee_id || ''}
                  onChange={e => handleAssigneeChange(e.target.value || null)}
                  disabled={saving}
                >
                  <option value="">Unassigned</option>
                  {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">Description</div>
              <div className="detail-value" style={{ whiteSpace: 'pre-wrap' }}>{request.description}</div>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
              Created: {new Date(request.created_at).toLocaleString()} • Updated: {new Date(request.updated_at).toLocaleString()}
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Comments</h3>
            </div>
            <div className="comment-list">
              {request.comments.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No comments yet</p>
              ) : (
                request.comments.map(comment => (
                  <div key={comment.id} className={`comment ${comment.is_internal ? 'internal' : ''}`}>
                    <div className="comment-header">
                      <div>
                        <span className="comment-author">{comment.author_name}</span>
                        {comment.is_internal && <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: 'var(--warning)' }}>Internal</span>}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="comment-date">{new Date(comment.created_at).toLocaleString()}</span>
                        {comment.can_edit && (
                          <>
                            <button className="btn-icon" onClick={() => { setEditingComment(comment.id); setEditCommentContent(comment.content); }}>✏️</button>
                            <button className="btn-icon" onClick={() => handleDeleteComment(comment.id)}>🗑️</button>
                          </>
                        )}
                      </div>
                    </div>
                    {editingComment === comment.id ? (
                      <div>
                        <textarea
                          className="form-textarea"
                          value={editCommentContent}
                          onChange={e => setEditCommentContent(e.target.value)}
                        />
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                          <button className="btn btn-primary btn-sm" onClick={() => handleUpdateComment(comment.id)} disabled={saving}>Save</button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditingComment(null)}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div className="comment-content">{comment.content}</div>
                    )}
                  </div>
                ))
              )}
            </div>
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={!newComment.is_internal}
                    onChange={() => setNewComment({ ...newComment, is_internal: false })}
                  />
                  Public Reply
                </label>
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={newComment.is_internal}
                    onChange={() => setNewComment({ ...newComment, is_internal: true })}
                  />
                  Internal Note
                </label>
              </div>
              <textarea
                className="form-textarea"
                placeholder="Write a comment..."
                value={newComment.content}
                onChange={e => setNewComment({ ...newComment, content: e.target.value })}
              />
              <button className="btn btn-primary" style={{ marginTop: '0.5rem' }} onClick={handleAddComment} disabled={saving || !newComment.content.trim()}>
                Add Comment
              </button>
            </div>
          </div>
        </div>
        <div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Activity Log</h3>
            </div>
            <div className="activity-list">
              {request.activity_log.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No activity yet</p>
              ) : (
                request.activity_log.map(activity => (
                  <div key={activity.id} className="activity-item">
                    <div className="activity-dot"></div>
                    <div className="activity-content">
                      <div><strong>{activity.user_name}</strong> {activity.action}</div>
                      {activity.field_changed && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {activity.field_changed}: {activity.old_value} → {activity.new_value}
                        </div>
                      )}
                      <div className="activity-time">{new Date(activity.created_at).toLocaleString()}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Request</h3>
              <button className="btn-icon" onClick={() => setEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title || ''}
                  onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                  maxLength={100}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={editForm.category_id || ''}
                  onChange={e => setEditForm({ ...editForm, category_id: e.target.value })}
                >
                  {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority *</label>
                <select
                  className="form-select"
                  value={editForm.priority || ''}
                  onChange={e => setEditForm({ ...editForm, priority: e.target.value as Priority })}
                >
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.due_date || ''}
                  onChange={e => setEditForm({ ...editForm, due_date: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}