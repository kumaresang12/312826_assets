import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, get_comments, get_users, get_categories, update_task, update_task_status, assign_task, create_comment, delete_comment } from '../api-client';
import type { TaskResponse, TaskUpdateRequest, CommentResponse, UserResponse, CategoryResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [comments, setComments] = useState<CommentResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [commentText, setCommentText] = useState('');
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState('');
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [t, c, u, cat] = await Promise.all([
          get_task(id),
          get_comments({ task_id: id }),
          get_users({ page_size: 100 }),
          get_categories({ page_size: 100 }),
        ]);
        setTask(t);
        setComments(c.items);
        setUsers(u.items);
        setCategories(cat.items);
      } catch (e) { setToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const openEditModal = () => {
    if (!task) return;
    setEditForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status,
      due_date: task.due_date,
      assignee_id: task.assignee_id,
      category_id: task.category_id,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      tags: task.tags,
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_task(id, editForm);
      setTask(updated);
      setShowEditModal(false);
      setToast('Task updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleStatusChange = async (status: Status) => {
    if (!id) return;
    try {
      const updated = await update_task_status(id, { status });
      setTask(updated);
      setToast('Status updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAssignChange = async (assigneeId: string) => {
    if (!id) return;
    try {
      const updated = await assign_task(id, { assignee_id: assigneeId });
      setTask(updated);
      setToast('Assignee updated');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleAddComment = async () => {
    if (!id || !commentText.trim()) return;
    const mockUserId = users[0]?.id;
    if (!mockUserId) { setToast('No users available'); return; }
    try {
      const comment = await create_comment({ task_id: id, user_id: mockUserId, content: commentText });
      setComments(c => [...c, comment]);
      setCommentText('');
      setShowCommentForm(false);
      setToast('Comment added');
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await delete_comment(commentId);
      setComments(c => c.filter(x => x.id !== commentId));
      setToast('Comment deleted');
    } catch (e) { setToast((e as Error).message); }
  };
  const addTag = () => {
    if (!tagInput.trim()) return;
    setEditForm(f => ({ ...f, tags: [...(f.tags || []), tagInput.trim()] }));
    setTagInput('');
  };
  const removeTag = (index: number) => {
    setEditForm(f => ({ ...f, tags: (f.tags || []).filter((_, i) => i !== index) }));
  };
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!task) return <div className="empty-state"><div className="empty-state-title">Task not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <div>
            <h1 className="page-title">{task.task_number}: {task.title}</h1>
            <p className="page-subtitle">Created {new Date(task.created_at).toLocaleString()}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Task</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        <div>
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ marginBottom: 16, fontWeight: 600 }}>Description</h3>
            <p style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{task.description || 'No description provided.'}</p>
          </div>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontWeight: 600 }}>Comments ({comments.length})</h3>
              <button className="btn btn-secondary" onClick={() => setShowCommentForm(!showCommentForm)}>+ Add Comment</button>
            </div>
            {showCommentForm && (
              <div className="comment-form" style={{ marginBottom: 20 }}>
                <textarea className="form-textarea" placeholder="Write a comment..." value={commentText} onChange={e => setCommentText(e.target.value)} />
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button className="btn btn-primary" onClick={handleAddComment} disabled={!commentText.trim()}>Submit</button>
                  <button className="btn btn-secondary" onClick={() => { setShowCommentForm(false); setCommentText(''); }}>Cancel</button>
                </div>
              </div>
            )}
            {comments.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No comments yet.</p>
            ) : (
              comments.map(c => (
                <div key={c.id} className="comment-item">
                  <div className="avatar">{c.user?.avatar_url ? <img src={c.user.avatar_url} alt="" /> : (c.user?.full_name?.charAt(0) || '?')}</div>
                  <div className="comment-content">
                    <div className="comment-header">
                      <span className="comment-author">{c.user?.full_name || 'Unknown'}</span>
                      <span className="comment-time">{new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    <p>{c.content}</p>
                  </div>
                  <button className="btn-icon danger" onClick={() => handleDeleteComment(c.id)}>🗑️</button>
                </div>
              ))
            )}
          </div>
        </div>
        <div>
          <div className="card">
            <h3 style={{ marginBottom: 20, fontWeight: 600 }}>Details</h3>
            <div className="detail-section">
              <div className="detail-label">Status</div>
              <select className="form-select" value={task.status} onChange={e => handleStatusChange(e.target.value as Status)}>
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="detail-section">
              <div className="detail-label">Priority</div>
              <span className={`pill priority-${task.priority}`}>{task.priority}</span>
            </div>
            <div className="detail-section">
              <div className="detail-label">Assignee</div>
              <select className="form-select" value={task.assignee_id || ''} onChange={e => handleAssignChange(e.target.value)}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
              </select>
            </div>
            <div className="detail-section">
              <div className="detail-label">Category</div>
              <div className="detail-value">
                {task.category ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="color-swatch" style={{ background: task.category.color, width: 16, height: 16 }} />
                    {task.category.name}
                  </span>
                ) : '-'}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">Due Date</div>
              <div className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {task.due_date ? new Date(task.due_date).toLocaleString() : '-'}
                {task.is_overdue && <span className="overdue-icon">⚠️ Overdue</span>}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">Estimated Hours</div>
              <div className="detail-value">{task.estimated_hours ?? '-'}</div>
            </div>
            <div className="detail-section">
              <div className="detail-label">Actual Hours</div>
              <div className="detail-value">{task.actual_hours ?? '-'}</div>
            </div>
            <div className="detail-section">
              <div className="detail-label">Tags</div>
              <div className="tags-container">
                {task.tags?.length ? task.tags.map((t, i) => <span key={i} className="tag">{t}</span>) : <span style={{ color: 'var(--text-muted)' }}>No tags</span>}
              </div>
            </div>
            <div className="detail-section">
              <div className="detail-label">Last Updated</div>
              <div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={editForm.priority} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="datetime-local" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input type="number" className="form-input" min="0" step="0.5" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-select" value={editForm.assignee_id || ''} onChange={e => setEditForm(f => ({ ...f, assignee_id: e.target.value || undefined }))}>
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={editForm.category_id || ''} onChange={e => setEditForm(f => ({ ...f, category_id: e.target.value || undefined }))}>
                  <option value="">No category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input type="text" className="form-input" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="Add tag..." />
                  <button type="button" className="btn btn-secondary" onClick={addTag}>Add</button>
                </div>
                <div className="tags-container">
                  {(editForm.tags || []).map((tag, i) => (
                    <span key={i} className="tag">{tag}<button className="tag-remove" onClick={() => removeTag(i)}>×</button></span>
                  ))}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}