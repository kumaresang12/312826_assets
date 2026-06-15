import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  get_task,
  update_task,
  delete_task,
  update_task_status,
  assign_task,
  unassign_task,
  list_task_comments,
  create_task_comment,
  update_comment,
  delete_comment,
  list_task_attachments,
  upload_task_attachment,
  delete_attachment,
  get_task_history,
  list_users
} from '../api-client';
import type {
  TaskDetailResponse,
  TaskUpdateRequest,
  CommentResponse,
  AttachmentResponse,
  TaskHistoryResponse,
  UserResponse,
  TaskStatus,
  TaskPriority
} from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
type TabType = 'comments' | 'attachments' | 'history';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [task, setTask] = useState<TaskDetailResponse | null>(null);
  const [comments, setComments] = useState<CommentResponse[]>([]);
  const [attachments, setAttachments] = useState<AttachmentResponse[]>([]);
  const [history, setHistory] = useState<TaskHistoryResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('comments');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [newComment, setNewComment] = useState('');
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editCommentContent, setEditCommentContent] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadTask = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [taskData, usersData] = await Promise.all([
        get_task(id),
        list_users({ limit: 100 })
      ]);
      setTask(taskData);
      setUsers(usersData.data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadComments = async () => {
    if (!id) return;
    try {
      const data = await list_task_comments(id);
      setComments(data.data);
    } catch (e) {
      console.error(e);
    }
  };
  const loadAttachments = async () => {
    if (!id) return;
    try {
      const data = await list_task_attachments(id);
      setAttachments(data.data);
    } catch (e) {
      console.error(e);
    }
  };
  const loadHistory = async () => {
    if (!id) return;
    try {
      const data = await get_task_history(id);
      setHistory(data.data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadTask();
    loadComments();
    loadAttachments();
    loadHistory();
  }, [id]);
  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (!id) return;
    try {
      await update_task_status(id, { status: newStatus });
      loadTask();
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAssignChange = async (userId: string) => {
    if (!id) return;
    try {
      if (userId) {
        await assign_task(id, { user_id: userId });
      } else {
        await unassign_task(id);
      }
      loadTask();
      showToast('Assignee updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_task(id, editForm);
      setEditModalOpen(false);
      loadTask();
      showToast('Task updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this task?')) return;
    try {
      await delete_task(id);
      navigate('/tasks');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleAddComment = async () => {
    if (!id || !newComment.trim()) return;
    setSubmitting(true);
    try {
      await create_task_comment(id, { content: newComment });
      setNewComment('');
      loadComments();
      showToast('Comment added', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdateComment = async (commentId: string) => {
    if (!editCommentContent.trim()) return;
    setSubmitting(true);
    try {
      await update_comment(commentId, { content: editCommentContent });
      setEditingComment(null);
      loadComments();
      showToast('Comment updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await delete_comment(commentId);
      loadComments();
      showToast('Comment deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;
    setSubmitting(true);
    try {
      await upload_task_attachment(id, file);
      loadAttachments();
      showToast('File uploaded', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!window.confirm('Delete this attachment?')) return;
    try {
      await delete_attachment(attachmentId);
      loadAttachments();
      showToast('Attachment deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = () => {
    if (!task) return;
    setEditForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      project_id: task.project?.id || '',
      due_date: task.due_date ? task.due_date.slice(0, 16) : '',
      estimated_hours: task.estimated_hours ?? undefined,
      actual_hours: task.actual_hours ?? undefined,
      tags: task.tags.map(t => t.name)
    });
    setEditModalOpen(true);
  };
  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  const getStatusClass = (status: string) => `pill pill-${status.toLowerCase().replace('_', '-')}`;
  const getPriorityClass = (priority: string) => `pill pill-${priority.toLowerCase()}`;
  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }
  if (!task) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">❓</div>
        <div className="empty-state-title">Task not found</div>
        <button className="btn btn-primary" onClick={() => navigate('/tasks')}>
          Back to Tasks
        </button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <div>
            <h1 className="page-title">{task.title}</h1>
            <div className="flex gap-2 mt-4">
              <span className={getStatusClass(task.status)}>{task.status}</span>
              <span className={getPriorityClass(task.priority)}>{task.priority}</span>
              {task.is_overdue && <span className="pill pill-cancelled">OVERDUE</span>}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-secondary" onClick={openEditModal}>
            ✏️ Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            🗑️ Delete
          </button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <div className="card-body">
              <p style={{ whiteSpace: 'pre-wrap' }}>{task.description || 'No description provided.'}</p>
            </div>
          </div>
          <div className="card">
            <div className="tabs">
              <button
                className={`tab ${activeTab === 'comments' ? 'active' : ''}`}
                onClick={() => setActiveTab('comments')}
              >
                💬 Comments ({comments.length})
              </button>
              <button
                className={`tab ${activeTab === 'attachments' ? 'active' : ''}`}
                onClick={() => setActiveTab('attachments')}
              >
                📎 Attachments ({attachments.length})
              </button>
              <button
                className={`tab ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveTab('history')}
              >
                📜 History ({history.length})
              </button>
            </div>
            <div className="card-body" style={{ paddingTop: 0 }}>
              {activeTab === 'comments' && (
                <div>
                  <div className="mb-4">
                    <textarea
                      className="form-textarea"
                      placeholder="Add a comment..."
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      rows={3}
                    />
                    <div className="flex justify-between mt-4">
                      <div />
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAddComment}
                        disabled={!newComment.trim() || submitting}
                      >
                        {submitting ? 'Posting...' : 'Post Comment'}
                      </button>
                    </div>
                  </div>
                  {comments.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px' }}>
                      <div className="empty-state-text">No comments yet</div>
                    </div>
                  ) : (
                    comments.map(comment => (
                      <div key={comment.id} className="comment-item">
                        <div className="comment-header">
                          <div className="avatar avatar-sm">
                            {comment.author?.name?.charAt(0) ?? '?'}
                          </div>
                          <span className="comment-author">{comment.author?.name ?? 'Unknown'}</span>
                          <span className="comment-time">
                            {formatDate(comment.created_at)}
                            {comment.is_edited && ' (edited)'}
                          </span>
                        </div>
                        {editingComment === comment.id ? (
                          <div>
                            <textarea
                              className="form-textarea"
                              value={editCommentContent}
                              onChange={e => setEditCommentContent(e.target.value)}
                              rows={3}
                            />
                            <div className="comment-actions">
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => handleUpdateComment(comment.id)}
                                disabled={submitting}
                              >
                                Save
                              </button>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => setEditingComment(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="comment-content">{comment.content}</p>
                            <div className="comment-actions">
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => {
                                  setEditingComment(comment.id);
                                  setEditCommentContent(comment.content);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                className="btn btn-ghost btn-sm"
                                onClick={() => handleDeleteComment(comment.id)}
                              >
                                Delete
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
              {activeTab === 'attachments' && (
                <div>
                  <div className="mb-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileUpload}
                      style={{ display: 'none' }}
                    />
                    <button
                      className="btn btn-secondary"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={submitting}
                    >
                      {submitting ? 'Uploading...' : '📎 Upload Attachment'}
                    </button>
                  </div>
                  {attachments.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px' }}>
                      <div className="empty-state-text">No attachments</div>
                    </div>
                  ) : (
                    attachments.map(att => (
                      <div key={att.id} className="attachment-item">
                        <div className="attachment-info">
                          <span className="attachment-icon">📄</span>
                          <div>
                            <div className="attachment-name">{att.original_filename}</div>
                            <div className="attachment-meta">
                              {formatFileSize(att.file_size)} • {att.mime_type}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <a
                            href={att.download_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost btn-sm"
                          >
                            ⬇️ Download
                          </a>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleDeleteAttachment(att.id)}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
              {activeTab === 'history' && (
                <div>
                  {history.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px' }}>
                      <div className="empty-state-text">No history</div>
                    </div>
                  ) : (
                    history.map(item => (
                      <div key={item.id} className="history-item">
                        <div className="history-dot" />
                        <div className="history-content">
                          <div className="history-action">{item.action}</div>
                          {item.field_name && (
                            <div className="history-details">
                              Changed <strong>{item.field_name}</strong> from{' '}
                              <em>{item.old_value || 'empty'}</em> to{' '}
                              <em>{item.new_value || 'empty'}</em>
                            </div>
                          )}
                          <div className="history-time">
                            by {item.changed_by?.name ?? 'Unknown'} • {formatDate(item.created_at)}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="detail-sidebar">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Details</h3>
            </div>
            <div className="card-body">
              <div className="detail-field">
                <span className="detail-field-label">Status</span>
                <select
                  className="inline-select"
                  value={task.status}
                  onChange={e => handleStatusChange(e.target.value as TaskStatus)}
                >
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Priority</span>
                <span className={getPriorityClass(task.priority)}>{task.priority}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Assignee</span>
                <select
                  className="inline-select"
                  value={task.assigned_to?.id || ''}
                  onChange={e => handleAssignChange(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Project</span>
                <span className="detail-field-value">
                  {task.project ? (
                    <span>
                      <span className="color-dot" style={{ background: task.project.color }} />
                      {task.project.name}
                    </span>
                  ) : '-'}
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Due Date</span>
                <span className={`detail-field-value ${task.is_overdue ? 'overdue-text' : ''}`}>
                  {formatDate(task.due_date)}
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Estimated</span>
                <span className="detail-field-value">
                  {task.estimated_hours ? `${task.estimated_hours}h` : '-'}
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Actual</span>
                <span className="detail-field-value">
                  {task.actual_hours ? `${task.actual_hours}h` : '-'}
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Created By</span>
                <span className="detail-field-value">{task.created_by?.name ?? '-'}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Created</span>
                <span className="detail-field-value">{formatDate(task.created_at)}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Updated</span>
                <span className="detail-field-value">{formatDate(task.updated_at)}</span>
              </div>
            </div>
          </div>
          {task.tags.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Tags</h3>
              </div>
              <div className="card-body">
                <div className="flex flex-wrap">
                  {task.tags.map(tag => (
                    <span
                      key={tag.id}
                      className="tag"
                      style={{ background: tag.color + '20', color: tag.color }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setEditModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.title || ''}
                  onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={editForm.description || ''}
                  onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={editForm.priority || 'MEDIUM'}
                    onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}
                  >
                    {PRIORITY_OPTIONS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="datetime-local"
                    className="form-input"
                    value={editForm.due_date || ''}
                    onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className="form-input"
                    value={editForm.estimated_hours ?? ''}
                    onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    className="form-input"
                    value={editForm.actual_hours ?? ''}
                    onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}
    </div>
  );
}