import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_request, update_request, delete_request, get_request_comments, create_comment, get_request_activity, get_users } from '../api-client';
import type { RequestDetail, RequestUpdate, Comment, CommentCreate, ActivityLog, User } from '../types';
import { REQUEST_STATUS_OPTIONS, PRIORITY_OPTIONS, COMMENT_TYPE_OPTIONS } from '../types';

type Tab = 'description' | 'comments' | 'activity';

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<RequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('description');
  const [comments, setComments] = useState<Comment[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [commentForm, setCommentForm] = useState<CommentCreate>({ content: '', author_id: '', type: 'public' });
  const [toast, setToast] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showPriorityMenu, setShowPriorityMenu] = useState(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const canEdit = user.role === 'agent' || user.role === 'admin';
  const canDelete = user.role === 'admin';
  const loadRequest = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_request(id);
      setRequest(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComments = async () => {
    if (!id) return;
    try {
      const res = await get_request_comments(id);
      setComments(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadActivity = async () => {
    if (!id) return;
    try {
      const res = await get_request_activity(id);
      setActivity(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadAgents = async () => {
    try {
      const res = await get_users({ role: 'agent', page_size: 100 });
      setAgents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadRequest();
    loadAgents();
    if (user.id) setCommentForm(f => ({ ...f, author_id: user.id }));
  }, [id, user.id]);
  useEffect(() => {
    if (tab === 'comments') loadComments();
    if (tab === 'activity') loadActivity();
  }, [tab, id]);
  const handleUpdate = async (data: RequestUpdate) => {
    if (!id) return;
    setUpdating(true);
    try {
      await update_request(id, data);
      await loadRequest();
      setToast('Request updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUpdating(false);
      setShowStatusMenu(false);
      setShowPriorityMenu(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this request?')) return;
    try {
      await delete_request(id);
      navigate('/requests');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !commentForm.content.trim()) return;
    try {
      await create_comment(id, commentForm);
      setCommentForm({ ...commentForm, content: '' });
      loadComments();
      setToast('Comment added');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleCloseRequest = async () => {
    await handleUpdate({ status: 'closed' });
  };
  if (loading) return <div>Loading...</div>;
  if (!request) return <div>Request not found</div>;
  const slaColor = request.sla_status === 'on_track' ? 'var(--success)' : request.sla_status === 'at_risk' ? 'var(--warning)' : 'var(--danger)';
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{request.ticket_id}</h1>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {user.role === 'employee' && request.status === 'resolved' && (
            <button className="btn btn-secondary" onClick={handleCloseRequest}>Close Request</button>
          )}
          {canDelete && <button className="btn btn-danger" onClick={handleDelete}>Delete</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <div className="card">
            <h2 style={{ fontSize: 20, marginBottom: 12 }}>{request.title}</h2>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <div className="dropdown">
                <span className={`badge status-${request.status}`} onClick={() => canEdit && setShowStatusMenu(!showStatusMenu)} style={{ cursor: canEdit ? 'pointer' : 'default' }}>
                  {request.status.replace('_', ' ')}
                </span>
                {showStatusMenu && canEdit && (
                  <div className="dropdown-menu">
                    {REQUEST_STATUS_OPTIONS.map(s => (
                      <button key={s} className="dropdown-item" onClick={() => handleUpdate({ status: s })} disabled={updating}>{s.replace('_', ' ')}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className="dropdown">
                <span className={`badge priority-${request.priority}`} onClick={() => canEdit && setShowPriorityMenu(!showPriorityMenu)} style={{ cursor: canEdit ? 'pointer' : 'default' }}>
                  {request.priority}
                </span>
                {showPriorityMenu && canEdit && (
                  <div className="dropdown-menu">
                    {PRIORITY_OPTIONS.map(p => (
                      <button key={p} className="dropdown-item" onClick={() => handleUpdate({ priority: p })} disabled={updating}>{p}</button>
                    ))}
                  </div>
                )}
              </div>
              <span className="badge badge-gray">{request.category.replace('_', ' ')}</span>
            </div>
            <div className="tabs">
              <button className={`tab ${tab === 'description' ? 'active' : ''}`} onClick={() => setTab('description')}>Description</button>
              <button className={`tab ${tab === 'comments' ? 'active' : ''}`} onClick={() => setTab('comments')}>Comments</button>
              <button className={`tab ${tab === 'activity' ? 'active' : ''}`} onClick={() => setTab('activity')}>Activity</button>
            </div>
            {tab === 'description' && (
              <div style={{ marginTop: 16 }}>
                <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{request.description}</p>
                {request.attachments.length > 0 && (
                  <div style={{ marginTop: 20 }}>
                    <h4 style={{ marginBottom: 8 }}>Attachments</h4>
                    {request.attachments.map(a => (
                      <a key={a.id} href={a.download_url} target="_blank" rel="noopener noreferrer" style={{ display: 'block', padding: 8, background: 'var(--gray-100)', borderRadius: 'var(--radius)', marginBottom: 8, textDecoration: 'none', color: 'var(--primary)' }}>
                        📎 {a.file_name} ({(a.file_size / 1024).toFixed(1)} KB)
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
            {tab === 'comments' && (
              <div style={{ marginTop: 16 }}>
                <div className="comment-list">
                  {comments.length === 0 && <p style={{ color: 'var(--gray-500)' }}>No comments yet</p>}
                  {comments.map(c => (
                    <div key={c.id} className="comment-item">
                      <div className="comment-header">
                        <span className="comment-author">{c.author_name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className={`badge ${c.type === 'internal' ? 'badge-orange' : 'badge-blue'} comment-badge`}>{c.type}</span>
                          <span className="comment-date">{new Date(c.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                      <p className="comment-content">{c.content}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleComment} style={{ marginTop: 20 }}>
                  <div className="form-group">
                    <textarea className="form-textarea" placeholder="Add a comment..." value={commentForm.content} onChange={e => setCommentForm({ ...commentForm, content: e.target.value })} required maxLength={2000} />
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    {canEdit && (
                      <select className="form-select" value={commentForm.type} onChange={e => setCommentForm({ ...commentForm, type: e.target.value as CommentCreate['type'] })} style={{ width: 'auto' }}>
                        {COMMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    )}
                    <button type="submit" className="btn btn-primary">Post Comment</button>
                  </div>
                </form>
              </div>
            )}
            {tab === 'activity' && (
              <div style={{ marginTop: 16 }}>
                <div className="activity-list">
                  {activity.length === 0 && <p style={{ color: 'var(--gray-500)' }}>No activity yet</p>}
                  {activity.map(a => (
                    <div key={a.id} className="activity-item">
                      <div className="activity-icon">
                        <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      </div>
                      <div className="activity-content">
                        <p className="activity-text"><strong>{a.user_name}</strong> {a.action}</p>
                        {a.old_value && a.new_value && <p style={{ fontSize: 12, color: 'var(--gray-500)' }}>{a.old_value} → {a.new_value}</p>}
                        <span className="activity-time">{new Date(a.created_at).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="detail-sidebar">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>Details</h3>
            <div className="detail-meta">
              <div className="meta-item">
                <div className="meta-label">Requester</div>
                <div className="meta-value">{request.requester.full_name}</div>
              </div>
              <div className="meta-item">
                <div className="meta-label">Assignee</div>
                {canEdit ? (
                  <select className="filter-input" value={request.assignee?.id || ''} onChange={e => handleUpdate({ assignee_id: e.target.value || null })} disabled={updating} style={{ marginTop: 4 }}>
                    <option value="">Unassigned</option>
                    {agents.map(a => <option key={a.id} value={a.id}>{a.full_name}</option>)}
                  </select>
                ) : (
                  <div className="meta-value">{request.assignee?.full_name || 'Unassigned'}</div>
                )}
              </div>
              <div className="meta-item">
                <div className="meta-label">Created</div>
                <div className="meta-value">{new Date(request.created_at).toLocaleDateString()}</div>
              </div>
              <div className="meta-item">
                <div className="meta-label">Due Date</div>
                <div className="meta-value">{request.due_date ? new Date(request.due_date).toLocaleDateString() : '-'}</div>
              </div>
            </div>
          </div>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: 16 }}>SLA Status</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ color: slaColor, fontSize: 20 }}>●</span>
              <span style={{ fontWeight: 500 }}>{request.sla_status.replace('_', ' ')}</span>
            </div>
            <div className="sla-bar">
              <div className="sla-progress" style={{ width: `${request.sla_progress_percent}%`, background: slaColor }} />
            </div>
            <span style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 4 }}>{request.sla_progress_percent}% of SLA time used</span>
          </div>
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}