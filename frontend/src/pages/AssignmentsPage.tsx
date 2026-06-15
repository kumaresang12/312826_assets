import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, update_task_status, create_task_assignment, delete_task_assignment, create_task_comment, update_task_comment, delete_task_comment, create_task_attachment, delete_task_attachment, add_task_watcher, remove_task_watcher, add_task_dependency, remove_task_dependency, list_task_activity, list_users, list_tasks } from '../api-client';
import type { TaskDetail, TaskUpdate, TaskStatus, TaskPriority, User, Task, ActivityLog, TaskComment, TaskAttachment, TaskWatcher, TaskDependency, DependencyType } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, DEPENDENCY_TYPE_OPTIONS } from '../types';
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000001';
export default function AssignmentsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ details: true, comments: true, attachments: false, activity: false, dependencies: false, watchers: false, assignees: true });
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssigneeModal, setShowAssigneeModal] = useState(false);
  const [showWatcherModal, setShowWatcherModal] = useState(false);
  const [showDependencyModal, setShowDependencyModal] = useState(false);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdate>({});
  const [newComment, setNewComment] = useState('');
  const [editingComment, setEditingComment] = useState<TaskComment | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedDepType, setSelectedDepType] = useState<DependencyType>('blocks');
  const [attachmentForm, setAttachmentForm] = useState({ file_name: '', file_url: '', file_size: 0, mime_type: '' });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const [taskRes, usersRes, tasksRes, activityRes] = await Promise.all([
        get_task(taskId),
        list_users({ page_size: 100 }),
        list_tasks({ page_size: 100 }),
        list_task_activity(taskId)
      ]);
      setTask(taskRes);
      setUsers(usersRes.items);
      setAllTasks(tasksRes.items.filter(t => t.id !== taskId));
      setActivity(activityRes.items);
      setEditForm({ title: taskRes.title, description: taskRes.description, status: taskRes.status, priority: taskRes.priority, project_id: taskRes.project_id, due_date: taskRes.due_date, estimated_hours: taskRes.estimated_hours, actual_hours: taskRes.actual_hours, tags: taskRes.tags });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [taskId]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdate = async () => {
    if (!taskId) return;
    setSubmitting(true);
    try {
      await update_task(taskId, editForm);
      setShowEditModal(false);
      setToast({ message: 'Task updated', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setSubmitting(false); }
  };
  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (!taskId) return;
    try {
      await update_task_status(taskId, { status: newStatus });
      setToast({ message: 'Status updated', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleAddAssignee = async () => {
    if (!taskId || !selectedUserId) return;
    setSubmitting(true);
    try {
      await create_task_assignment(taskId, { user_id: selectedUserId, assigned_by_id: MOCK_USER_ID });
      setShowAssigneeModal(false);
      setSelectedUserId('');
      setToast({ message: 'Assignee added', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setSubmitting(false); }
  };
  const handleRemoveAssignee = async (assignmentId: string) => {
    if (!taskId || !window.confirm('Remove this assignee?')) return;
    try {
      await delete_task_assignment(taskId, assignmentId);
      setToast({ message: 'Assignee removed', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleAddWatcher = async () => {
    if (!taskId || !selectedUserId) return;
    setSubmitting(true);
    try {
      await add_task_watcher(taskId, { user_id: selectedUserId });
      setShowWatcherModal(false);
      setSelectedUserId('');
      setToast({ message: 'Watcher added', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setSubmitting(false); }
  };
  const handleRemoveWatcher = async (watcherId: string) => {
    if (!taskId) return;
    try {
      await remove_task_watcher(taskId, watcherId);
      setToast({ message: 'Watcher removed', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleAddDependency = async () => {
    if (!taskId || !selectedTaskId) return;
    setSubmitting(true);
    try {
      await add_task_dependency(taskId, { depends_on_task_id: selectedTaskId, dependency_type: selectedDepType });
      setShowDependencyModal(false);
      setSelectedTaskId('');
      setToast({ message: 'Dependency added', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setSubmitting(false); }
  };
  const handleRemoveDependency = async (depId: string) => {
    if (!taskId) return;
    try {
      await remove_task_dependency(taskId, depId);
      setToast({ message: 'Dependency removed', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleAddComment = async () => {
    if (!taskId || !newComment.trim()) return;
    setSubmitting(true);
    try {
      await create_task_comment(taskId, { user_id: MOCK_USER_ID, content: newComment });
      setNewComment('');
      setToast({ message: 'Comment added', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setSubmitting(false); }
  };
  const handleUpdateComment = async () => {
    if (!taskId || !editingComment) return;
    setSubmitting(true);
    try {
      await update_task_comment(taskId, editingComment.id, { content: editingComment.content });
      setEditingComment(null);
      setToast({ message: 'Comment updated', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setSubmitting(false); }
  };
  const handleDeleteComment = async (commentId: string) => {
    if (!taskId || !window.confirm('Delete this comment?')) return;
    try {
      await delete_task_comment(taskId, commentId);
      setToast({ message: 'Comment deleted', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const handleAddAttachment = async () => {
    if (!taskId) return;
    setSubmitting(true);
    try {
      await create_task_attachment(taskId, { ...attachmentForm, uploaded_by_id: MOCK_USER_ID });
      setShowAttachmentModal(false);
      setAttachmentForm({ file_name: '', file_url: '', file_size: 0, mime_type: '' });
      setToast({ message: 'Attachment added', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); } finally { setSubmitting(false); }
  };
  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!taskId || !window.confirm('Delete this attachment?')) return;
    try {
      await delete_task_attachment(taskId, attachmentId);
      setToast({ message: 'Attachment deleted', type: 'success' });
      loadData();
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
  };
  const toggleSection = (section: string) => setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  if (loading) return <div className="skeleton" style={{ height: 400, borderRadius: 'var(--radius-lg)' }} />;
  if (!task) return <div className="card">Task not found</div>;
  const assigneeIds = new Set(task.assignees?.map(a => a.id) || []);
  const watcherIds = new Set(task.watchers?.map(w => w.id) || []);
  const depTaskIds = new Set(task.dependencies?.map(d => d.depends_on_task_id) || []);
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div className="detail-title-group">
          <div className="detail-back" onClick={() => navigate(-1)}>← Back</div>
          <h1 className="detail-title">
            <span style={{ color: 'var(--text-muted)' }}>{task.task_number}</span>
            {task.title}
            {task.is_overdue && <span className="overdue-badge"><span className="overdue-dot" /> Overdue</span>}
          </h1>
        </div>
        <div className="detail-actions">
          <select className="input" value={task.status} onChange={e => handleStatusChange(e.target.value as TaskStatus)} style={{ minWidth: 140 }}>
            {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit Task</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('details')}>
              <span className="section-title">📋 Details</span>
              <span className={`section-toggle ${openSections.details ? 'open' : ''}`}>▼</span>
            </div>
            <div className={`section-content ${!openSections.details ? 'collapsed' : ''}`}>
              <div className="info-grid">
                <div className="info-item"><span className="info-label">Status</span><span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span></div>
                <div className="info-item"><span className="info-label">Priority</span><span className={`pill pill-${task.priority}`}>{task.priority}</span></div>
                <div className="info-item"><span className="info-label">Project</span><span className="info-value">{task.project?.name || 'None'}</span></div>
                <div className="info-item"><span className="info-label">Due Date</span><span className="info-value">{task.due_date ? new Date(task.due_date).toLocaleDateString() : 'Not set'}</span></div>
                <div className="info-item"><span className="info-label">Estimated</span><span className="info-value">{task.estimated_hours ? `${task.estimated_hours}h` : 'Not set'}</span></div>
                <div className="info-item"><span className="info-label">Actual</span><span className="info-value">{task.actual_hours ? `${task.actual_hours}h` : 'Not tracked'}</span></div>
                <div className="info-item"><span className="info-label">Created By</span><span className="info-value">{task.created_by?.full_name || 'Unknown'}</span></div>
                <div className="info-item"><span className="info-label">Created</span><span className="info-value">{new Date(task.created_at).toLocaleString()}</span></div>
              </div>
              {task.description && <div style={{ marginTop: 16 }}><span className="info-label">Description</span><p style={{ marginTop: 8, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{task.description}</p></div>}
              {task.tags && task.tags.length > 0 && <div style={{ marginTop: 16 }}><span className="info-label">Tags</span><div className="tag-list" style={{ marginTop: 8 }}>{task.tags.map(t => <span key={t} className="tag">{t}</span>)}</div></div>}
            </div>
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('comments')}>
              <span className="section-title">💬 Comments ({task.comments?.length || 0})</span>
              <span className={`section-toggle ${openSections.comments ? 'open' : ''}`}>▼</span>
            </div>
            <div className={`section-content ${!openSections.comments ? 'collapsed' : ''}`}>
              {(!task.comments || task.comments.length === 0) ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No comments yet</div>
              ) : (
                <div className="comment-list">
                  {task.comments.map((c: TaskComment) => (
                    <div key={c.id} className="comment-item">
                      <div className="avatar">{c.user?.full_name?.charAt(0) || '?'}</div>
                      <div className="comment-content">
                        <div className="comment-header">
                          <span className="comment-author">{c.user?.full_name}</span>
                          <div className="comment-meta">
                            <span>{new Date(c.created_at).toLocaleString()}</span>
                            {c.is_edited && <span className="comment-edited">(edited)</span>}
                          </div>
                        </div>
                        {editingComment?.id === c.id ? (
                          <div>
                            <textarea className="form-input" value={editingComment.content} onChange={e => setEditingComment({ ...editingComment, content: e.target.value })} />
                            <div className="comment-actions">
                              <button className="btn btn-sm btn-primary" onClick={handleUpdateComment} disabled={submitting}>Save</button>
                              <button className="btn btn-sm btn-secondary" onClick={() => setEditingComment(null)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="comment-text">{c.content}</p>
                            <div className="comment-actions">
                              <button className="btn btn-sm btn-secondary" onClick={() => setEditingComment(c)}>Edit</button>
                              <button className="btn btn-sm btn-secondary" onClick={() => handleDeleteComment(c.id)}>Delete</button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="comment-form">
                <textarea className="form-input" placeholder="Add a comment..." value={newComment} onChange={e => setNewComment(e.target.value)} />
                <button className="btn btn-primary" onClick={handleAddComment} disabled={submitting || !newComment.trim()}>Post</button>
              </div>
            </div>
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('attachments')}>
              <span className="section-title">📎 Attachments ({task.attachments?.length || 0})</span>
              <span className={`section-toggle ${openSections.attachments ? 'open' : ''}`}>▼</span>
            </div>
            <div className={`section-content ${!openSections.attachments ? 'collapsed' : ''}`}>
              <button className="btn btn-sm btn-primary" onClick={() => setShowAttachmentModal(true)} style={{ marginBottom: 16 }}>+ Add Attachment</button>
              {(!task.attachments || task.attachments.length === 0) ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No attachments</div>
              ) : (
                <div className="attachment-list">
                  {task.attachments.map((a: TaskAttachment) => (
                    <div key={a.id} className="attachment-item">
                      <div className="attachment-info">
                        <div className="attachment-icon">📄</div>
                        <div>
                          <div className="attachment-name">{a.file_name}</div>
                          <div className="attachment-size">{formatBytes(a.file_size)} • {a.mime_type}</div>
                        </div>
                      </div>
                      <div className="attachment-actions">
                        <a href={a.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary">Open</a>
                        <button className="btn btn-sm btn-secondary" onClick={() => handleDeleteAttachment(a.id)}>🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('activity')}>
              <span className="section-title">📜 Activity ({activity.length})</span>
              <span className={`section-toggle ${openSections.activity ? 'open' : ''}`}>▼</span>
            </div>
            <div className={`section-content ${!openSections.activity ? 'collapsed' : ''}`}>
              {activity.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No activity</div>
              ) : (
                <div className="activity-list">
                  {activity.map((a: ActivityLog) => (
                    <div key={a.id} className="activity-item">
                      <div className="avatar">{a.user?.full_name?.charAt(0) || '?'}</div>
                      <div className="activity-content">
                        <div className="activity-text"><strong>{a.user?.full_name}</strong> {a.action.replace('_', ' ')}{a.field_changed ? ` ${a.field_changed}` : ''}{a.old_value && a.new_value ? `: ${a.old_value} → ${a.new_value}` : ''}</div>
                        <div className="activity-time">{new Date(a.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="detail-sidebar">
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('assignees')}>
              <span className="section-title">👤 Assignees ({task.assignees?.length || 0})</span>
              <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); setShowAssigneeModal(true); }}>+ Add</button>
            </div>
            <div className={`section-content ${!openSections.assignees ? 'collapsed' : ''}`}>
              {(!task.assignees || task.assignees.length === 0) ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No assignees</div>
              ) : (
                <div className="user-list">
                  {task.assignees.map((a: User, idx: number) => (
                    <div key={a.id} className="user-item">
                      <div className="user-info">
                        <div className="avatar">{a.full_name.charAt(0)}</div>
                        <div className="user-name">{a.full_name}</div>
                      </div>
                      <button className="remove-btn" onClick={() => handleRemoveAssignee(String(idx))}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('watchers')}>
              <span className="section-title">👁️ Watchers ({task.watchers?.length || 0})</span>
              <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); setShowWatcherModal(true); }}>+ Add</button>
            </div>
            <div className={`section-content ${!openSections.watchers ? 'collapsed' : ''}`}>
              {(!task.watchers || task.watchers.length === 0) ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No watchers</div>
              ) : (
                <div className="user-list">
                  {task.watchers.map((w: TaskWatcher | User) => {
                    const user = 'user' in w ? (w as TaskWatcher).user : w as User;
                    const watcherId = 'id' in w ? w.id : (w as User).id;
                    return (
                      <div key={watcherId} className="user-item">
                        <div className="user-info">
                          <div className="avatar">{user?.full_name?.charAt(0) || '?'}</div>
                          <div className="user-name">{user?.full_name}</div>
                        </div>
                        <button className="remove-btn" onClick={() => handleRemoveWatcher(watcherId)}>×</button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('dependencies')}>
              <span className="section-title">🔗 Dependencies ({task.dependencies?.length || 0})</span>
              <button className="btn btn-sm btn-primary" onClick={e => { e.stopPropagation(); setShowDependencyModal(true); }}>+ Add</button>
            </div>
            <div className={`section-content ${!openSections.dependencies ? 'collapsed' : ''}`}>
              {(!task.dependencies || task.dependencies.length === 0) ? (
                <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>No dependencies</div>
              ) : (
                <div className="dependency-list">
                  {task.dependencies.map((d: TaskDependency) => (
                    <div key={d.id} className="dependency-item">
                      <div className="dependency-info">
                        <span className="dependency-type">{d.dependency_type.replace('_', ' ')}</span>
                        <span className="dependency-task">{d.depends_on_task?.task_number} - {d.depends_on_task?.title}</span>
                      </div>
                      <button className="remove-btn" onClick={() => handleRemoveDependency(d.id)}>×</button>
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
              <h3 className="modal-title">Edit Task</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm({ ...editForm, status: e.target.value as TaskStatus })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={editForm.priority || ''} onChange={e => setEditForm({ ...editForm, priority: e.target.value as TaskPriority })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={editForm.actual_hours || ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showAssigneeModal && (
        <div className="modal-overlay" onClick={() => setShowAssigneeModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Assignee</h3>
              <button className="modal-close" onClick={() => setShowAssigneeModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select User</label>
                <select className="form-input" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}>
                  <option value="">Select...</option>
                  {users.filter(u => !assigneeIds.has(u.id)).map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssigneeModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddAssignee} disabled={!selectedUserId || submitting}>{submitting ? 'Adding...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {showWatcherModal && (
        <div className="modal-overlay" onClick={() => setShowWatcherModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Watcher</h3>
              <button className="modal-close" onClick={() => setShowWatcherModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Select User</label>
                <select className="form-input" value={selectedUserId} onChange={e => setSelectedUserId(e.target.value)}>
                  <option value="">Select...</option>
                  {users.filter(u => !watcherIds.has(u.id)).map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowWatcherModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddWatcher} disabled={!selectedUserId || submitting}>{submitting ? 'Adding...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {showDependencyModal && (
        <div className="modal-overlay" onClick={() => setShowDependencyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Dependency</h3>
              <button className="modal-close" onClick={() => setShowDependencyModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-input" value={selectedDepType} onChange={e => setSelectedDepType(e.target.value as DependencyType)}>
                  {DEPENDENCY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Task</label>
                <select className="form-input" value={selectedTaskId} onChange={e => setSelectedTaskId(e.target.value)}>
                  <option value="">Select...</option>
                  {allTasks.filter(t => !depTaskIds.has(t.id)).map(t => <option key={t.id} value={t.id}>{t.task_number} - {t.title}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDependencyModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddDependency} disabled={!selectedTaskId || submitting}>{submitting ? 'Adding...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {showAttachmentModal && (
        <div className="modal-overlay" onClick={() => setShowAttachmentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Attachment</h3>
              <button className="modal-close" onClick={() => setShowAttachmentModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input className="form-input" value={attachmentForm.file_name} onChange={e => setAttachmentForm({ ...attachmentForm, file_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input className="form-input" value={attachmentForm.file_url} onChange={e => setAttachmentForm({ ...attachmentForm, file_url: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label required">File Size (bytes)</label>
                  <input type="number" className="form-input" value={attachmentForm.file_size} onChange={e => setAttachmentForm({ ...attachmentForm, file_size: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">MIME Type</label>
                  <input className="form-input" value={attachmentForm.mime_type} onChange={e => setAttachmentForm({ ...attachmentForm, mime_type: e.target.value })} placeholder="e.g. application/pdf" />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAttachmentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddAttachment} disabled={!attachmentForm.file_name || !attachmentForm.file_url || submitting}>{submitting ? 'Adding...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}