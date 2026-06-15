import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, create_task_comment, update_task_comment, delete_task_comment, create_task_attachment, delete_task_attachment, add_task_watcher, remove_task_watcher, create_task_assignment, delete_task_assignment, create_task_dependency, delete_task_dependency, list_task_activity, list_users, list_tasks } from '../api-client';
import type { TaskDetailResponse, TaskUpdateRequest, TaskCommentCreateRequest, TaskAttachmentCreateRequest, TaskAssignmentCreateRequest, TaskDependencyCreateRequest, TaskActivityResponse, UserResponse, TaskResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, ASSIGNMENT_ROLE_OPTIONS, DEPENDENCY_TYPE_OPTIONS } from '../types';

const CURRENT_USER_ID = '00000000-0000-0000-0000-000000000001';

export default function AssignmentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskDetailResponse | null>(null);
  const [activity, setActivity] = useState<TaskActivityResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [allTasks, setAllTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({ details: true, comments: true, attachments: false, watchers: false, dependencies: false, activity: false, assignments: false });
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);
  const [showAttachmentForm, setShowAttachmentForm] = useState(false);
  const [showWatcherForm, setShowWatcherForm] = useState(false);
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [showDependencyForm, setShowDependencyForm] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [commentForm, setCommentForm] = useState<TaskCommentCreateRequest>({ content: '', author_id: CURRENT_USER_ID });
  const [attachmentForm, setAttachmentForm] = useState<TaskAttachmentCreateRequest>({ file_name: '', file_url: '', file_size: 0, uploaded_by_id: CURRENT_USER_ID });
  const [watcherUserId, setWatcherUserId] = useState('');
  const [assignmentForm, setAssignmentForm] = useState<TaskAssignmentCreateRequest>({ user_id: '', assigned_by_id: CURRENT_USER_ID, role: 'collaborator' });
  const [dependencyForm, setDependencyForm] = useState<TaskDependencyCreateRequest>({ depends_on_task_id: '', dependency_type: 'blocks' });
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      loadTask();
      loadActivity();
      loadUsers();
      loadAllTasks();
    }
  }, [id]);

  const loadTask = async () => {
    try {
      const data = await get_task(id!);
      setTask(data);
      setEditForm({ title: data.title, description: data.description, assignee_id: data.assignee_id, status: data.status, priority: data.priority, due_date: data.due_date, estimated_hours: data.estimated_hours, actual_hours: data.actual_hours });
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadActivity = async () => {
    try {
      const res = await list_task_activity(id!);
      setActivity(res.items);
    } catch (e) { console.error(e); }
  };

  const loadUsers = async () => {
    try {
      const res = await list_users({ page_size: 100 });
      setUsers(res.items);
    } catch (e) { console.error(e); }
  };

  const loadAllTasks = async () => {
    try {
      const res = await list_tasks({ page_size: 100 });
      setAllTasks(res.items);
    } catch (e) { console.error(e); }
  };

  const handleUpdateTask = async () => {
    setSaving(true);
    try {
      await update_task(id!, editForm);
      setToast('Task updated');
      setShowEditModal(false);
      loadTask();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleStatusChange = async (status: TaskUpdateRequest['status']) => {
    try {
      await update_task(id!, { status });
      loadTask();
    } catch (e) { setToast((e as Error).message); }
  };

  const handlePriorityChange = async (priority: TaskUpdateRequest['priority']) => {
    try {
      await update_task(id!, { priority });
      loadTask();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleAddComment = async () => {
    if (!commentForm.content.trim()) return;
    setSaving(true);
    try {
      await create_task_comment(id!, commentForm);
      setCommentForm({ content: '', author_id: CURRENT_USER_ID });
      setShowCommentForm(false);
      setToast('Comment added');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleUpdateComment = async (commentId: string) => {
    setSaving(true);
    try {
      await update_task_comment(id!, commentId, { content: editingCommentContent });
      setEditingCommentId(null);
      setToast('Comment updated');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await delete_task_comment(id!, commentId);
      setToast('Comment deleted');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleAddAttachment = async () => {
    if (!attachmentForm.file_name || !attachmentForm.file_url) return;
    setSaving(true);
    try {
      await create_task_attachment(id!, attachmentForm);
      setAttachmentForm({ file_name: '', file_url: '', file_size: 0, uploaded_by_id: CURRENT_USER_ID });
      setShowAttachmentForm(false);
      setToast('Attachment added');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleDeleteAttachment = async (attachmentId: string) => {
    if (!window.confirm('Delete this attachment?')) return;
    try {
      await delete_task_attachment(id!, attachmentId);
      setToast('Attachment deleted');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleAddWatcher = async () => {
    if (!watcherUserId) return;
    setSaving(true);
    try {
      await add_task_watcher(id!, { user_id: watcherUserId });
      setWatcherUserId('');
      setShowWatcherForm(false);
      setToast('Watcher added');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleRemoveWatcher = async (watcherId: string) => {
    try {
      await remove_task_watcher(id!, watcherId);
      setToast('Watcher removed');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleAddAssignment = async () => {
    if (!assignmentForm.user_id) return;
    setSaving(true);
    try {
      await create_task_assignment(id!, assignmentForm);
      setAssignmentForm({ user_id: '', assigned_by_id: CURRENT_USER_ID, role: 'collaborator' });
      setShowAssignmentForm(false);
      setToast('Assignee added');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    try {
      await delete_task_assignment(id!, assignmentId);
      setToast('Assignee removed');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
  };

  const handleAddDependency = async () => {
    if (!dependencyForm.depends_on_task_id) return;
    setSaving(true);
    try {
      await create_task_dependency(id!, dependencyForm);
      setDependencyForm({ depends_on_task_id: '', dependency_type: 'blocks' });
      setShowDependencyForm(false);
      setToast('Dependency added');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };

  const handleRemoveDependency = async (depId: string) => {
    try {
      await delete_task_dependency(id!, depId);
      setToast('Dependency removed');
      loadTask();
    } catch (e) { setToast((e as Error).message); }
  };

  const toggleSection = (section: string) => {
    setOpenSections({ ...openSections, [section]: !openSections[section] });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (loading) return <div className="loading-spinner" />;
  if (!task) return <div className="card"><div className="card-body">Task not found</div></div>;

  const availableWatcherUsers = users.filter(u => !task.watchers?.some(w => w.user_id === u.id));
  const availableAssignmentUsers = users.filter(u => !task.assignments?.some(a => a.user_id === u.id));
  const availableDependencyTasks = allTasks.filter(t => t.id !== task.id && !task.dependencies?.some(d => d.depends_on_task_id === t.id));

  return (
    <div>
      <div className="detail-header">
        <div className="detail-title-section">
          <div className="detail-breadcrumb">
            <span style={{ cursor: 'pointer' }} onClick={() => navigate('/tasks')}>Tasks</span> / {task.task_number}
          </div>
          <h1 className="detail-title">{task.title}</h1>
          <div className="detail-meta">
            <div className="detail-meta-item">
              <select className={`pill pill-${task.status}`} style={{ background: 'inherit', border: 'none', cursor: 'pointer' }} value={task.status} onChange={e => handleStatusChange(e.target.value as TaskUpdateRequest['status'])}>
                {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="detail-meta-item">
              <select className={`pill pill-${task.priority}`} style={{ background: 'inherit', border: 'none', cursor: 'pointer' }} value={task.priority} onChange={e => handlePriorityChange(e.target.value as TaskUpdateRequest['priority'])}>
                {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            {task.due_date && <div className="detail-meta-item">📅 Due: {new Date(task.due_date).toLocaleDateString()}</div>}
            {task.is_overdue && <div className="detail-meta-item" style={{ color: 'var(--accent-red)' }}>⚠️ Overdue</div>}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>Edit</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('details')}>
              <span className="section-title">📋 Details</span>
              <span className={`section-toggle ${openSections.details ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.details && (
              <div className="section-content">
                {task.description ? (
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7 }}>{task.description}</p>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No description provided</p>
                )}
                <div className="info-grid" style={{ marginTop: '20px' }}>
                  <div className="info-item">
                    <div className="info-label">Project</div>
                    <div className="info-value">{task.project?.name}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Created By</div>
                    <div className="info-value">{task.created_by?.full_name}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Assignee</div>
                    <div className="info-value">{task.assignee?.full_name || 'Unassigned'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Est. Hours</div>
                    <div className="info-value">{task.estimated_hours ?? '-'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Actual Hours</div>
                    <div className="info-value">{task.actual_hours ?? '-'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Created</div>
                    <div className="info-value">{new Date(task.created_at).toLocaleString()}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('comments')}>
              <span className="section-title">💬 Comments <span className="section-count">{task.comments?.length || 0}</span></span>
              <span className={`section-toggle ${openSections.comments ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.comments && (
              <div className="section-content">
                <button className="btn btn-secondary btn-sm" onClick={() => setShowCommentForm(true)} style={{ marginBottom: '16px' }}>+ Add Comment</button>
                {showCommentForm && (
                  <div style={{ marginBottom: '16px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                    <textarea className="form-input" placeholder="Write a comment..." value={commentForm.content} onChange={e => setCommentForm({ ...commentForm, content: e.target.value })} style={{ marginBottom: '12px' }} />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-primary btn-sm" onClick={handleAddComment} disabled={saving}>{saving ? 'Adding...' : 'Add'}</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowCommentForm(false)}>Cancel</button>
                    </div>
                  </div>
                )}
                {task.comments?.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No comments yet</p>
                ) : (
                  task.comments?.map(c => (
                    <div key={c.id} className="comment-item">
                      <div className="avatar">{c.author?.first_name?.[0]}{c.author?.last_name?.[0]}</div>
                      <div className="comment-content">
                        <div className="comment-header">
                          <span className="comment-author">{c.author?.full_name}</span>
                          <span className="comment-time">{new Date(c.created_at).toLocaleString()}</span>
                          {c.is_edited && <span className="badge badge-edited">edited</span>}
                        </div>
                        {editingCommentId === c.id ? (
                          <div>
                            <textarea className="form-input" value={editingCommentContent} onChange={e => setEditingCommentContent(e.target.value)} style={{ marginBottom: '8px' }} />
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button className="btn btn-primary btn-sm" onClick={() => handleUpdateComment(c.id)} disabled={saving}>Save</button>
                              <button className="btn btn-secondary btn-sm" onClick={() => setEditingCommentId(null)}>Cancel</button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="comment-text">{c.content}</p>
                            <div className="comment-actions">
                              <button className="btn btn-ghost btn-sm" onClick={() => { setEditingCommentId(c.id); setEditingCommentContent(c.content); }}>Edit</button>
                              <button className="btn btn-ghost btn-sm" onClick={() => handleDeleteComment(c.id)}>Delete</button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('attachments')}>
              <span className="section-title">📎 Attachments <span className="section-count">{task.attachments?.length || 0}</span></span>
              <span className={`section-toggle ${openSections.attachments ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.attachments && (
              <div className="section-content">
                <button className="btn btn-secondary btn-sm" onClick={() => setShowAttachmentForm(true)} style={{ marginBottom: '16px' }}>+ Add Attachment</button>
                {showAttachmentForm && (
                  <div style={{ marginBottom: '16px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                    <div className="form-group">
                      <label className="form-label">File Name <span className="required">*</span></label>
                      <input className="form-input" value={attachmentForm.file_name} onChange={e => setAttachmentForm({ ...attachmentForm, file_name: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">File URL <span className="required">*</span></label>
                      <input className="form-input" value={attachmentForm.file_url} onChange={e => setAttachmentForm({ ...attachmentForm, file_url: e.target.value })} />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">File Size (bytes)</label>
                        <input className="form-input" type="number" value={attachmentForm.file_size} onChange={e => setAttachmentForm({ ...attachmentForm, file_size: Number(e.target.value) })} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">File Type</label>
                        <input className="form-input" value={attachmentForm.file_type || ''} onChange={e => setAttachmentForm({ ...attachmentForm, file_type: e.target.value || null })} />
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-primary btn-sm" onClick={handleAddAttachment} disabled={saving}>{saving ? 'Adding...' : 'Add'}</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowAttachmentForm(false)}>Cancel</button>
                    </div>
                  </div>
                )}
                {task.attachments?.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No attachments</p>
                ) : (
                  task.attachments?.map(a => (
                    <div key={a.id} className="attachment-item">
                      <div className="attachment-icon">📄</div>
                      <div className="attachment-info">
                        <div className="attachment-name">{a.file_name}</div>
                        <div className="attachment-meta">{a.file_type || 'Unknown'} • {formatFileSize(a.file_size)} • {a.uploaded_by?.full_name}</div>
                      </div>
                      <button className="btn btn-ghost btn-icon" onClick={() => handleDeleteAttachment(a.id)}>🗑️</button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('activity')}>
              <span className="section-title">📜 Activity <span className="section-count">{activity.length}</span></span>
              <span className={`section-toggle ${openSections.activity ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.activity && (
              <div className="section-content">
                {activity.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No activity yet</p>
                ) : (
                  activity.map(a => (
                    <div key={a.id} className="activity-item">
                      <div className="activity-dot" />
                      <div className="activity-content">
                        <div className="activity-text">
                          <strong>{a.user?.full_name || 'User'}</strong> {a.action.replace('_', ' ')}
                          {a.field_changed && ` ${a.field_changed}`}
                          {a.old_value && a.new_value && <> from "{a.old_value}" to "{a.new_value}"</>}
                        </div>
                        <div className="activity-time">{new Date(a.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
        <div className="detail-sidebar">
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('assignments')}>
              <span className="section-title">👥 Assignees <span className="section-count">{task.assignments?.length || 0}</span></span>
              <span className={`section-toggle ${openSections.assignments ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.assignments && (
              <div className="section-content">
                <button className="btn btn-secondary btn-sm" onClick={() => setShowAssignmentForm(true)} style={{ marginBottom: '12px' }}>+ Add Assignee</button>
                {showAssignmentForm && (
                  <div style={{ marginBottom: '12px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                    <div className="form-group">
                      <label className="form-label">User</label>
                      <select className="form-input" value={assignmentForm.user_id} onChange={e => setAssignmentForm({ ...assignmentForm, user_id: e.target.value })}>
                        <option value="">Select User</option>
                        {availableAssignmentUsers.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Role</label>
                      <select className="form-input" value={assignmentForm.role} onChange={e => setAssignmentForm({ ...assignmentForm, role: e.target.value as TaskAssignmentCreateRequest['role'] })}>
                        {ASSIGNMENT_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-primary btn-sm" onClick={handleAddAssignment} disabled={saving}>Add</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowAssignmentForm(false)}>Cancel</button>
                    </div>
                  </div>
                )}
                <div className="watcher-list">
                  {task.assignments?.map(a => (
                    <div key={a.id} className="watcher-item">
                      <div className="avatar avatar-sm">{a.user?.first_name?.[0]}{a.user?.last_name?.[0]}</div>
                      <span style={{ flex: 1 }}>{a.user?.full_name}</span>
                      <span className="badge" style={{ background: 'var(--bg-hover)', color: 'var(--text-muted)' }}>{a.role}</span>
                      <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => handleRemoveAssignment(a.id)}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('watchers')}>
              <span className="section-title">👁️ Watchers <span className="section-count">{task.watchers?.length || 0}</span></span>
              <span className={`section-toggle ${openSections.watchers ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.watchers && (
              <div className="section-content">
                <button className="btn btn-secondary btn-sm" onClick={() => setShowWatcherForm(true)} style={{ marginBottom: '12px' }}>+ Add Watcher</button>
                {showWatcherForm && (
                  <div style={{ marginBottom: '12px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                    <select className="form-input" value={watcherUserId} onChange={e => setWatcherUserId(e.target.value)} style={{ marginBottom: '8px' }}>
                      <option value="">Select User</option>
                      {availableWatcherUsers.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                    </select>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-primary btn-sm" onClick={handleAddWatcher} disabled={saving}>Add</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowWatcherForm(false)}>Cancel</button>
                    </div>
                  </div>
                )}
                <div className="watcher-list">
                  {task.watchers?.map(w => (
                    <div key={w.id} className="watcher-item">
                      <div className="avatar avatar-sm">{w.user?.first_name?.[0]}{w.user?.last_name?.[0]}</div>
                      <span>{w.user?.full_name}</span>
                      <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => handleRemoveWatcher(w.id)}>×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('dependencies')}>
              <span className="section-title">🔗 Dependencies <span className="section-count">{task.dependencies?.length || 0}</span></span>
              <span className={`section-toggle ${openSections.dependencies ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.dependencies && (
              <div className="section-content">
                <button className="btn btn-secondary btn-sm" onClick={() => setShowDependencyForm(true)} style={{ marginBottom: '12px' }}>+ Add Dependency</button>
                {showDependencyForm && (
                  <div style={{ marginBottom: '12px', padding: '12px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                    <div className="form-group">
                      <label className="form-label">Task</label>
                      <select className="form-input" value={dependencyForm.depends_on_task_id} onChange={e => setDependencyForm({ ...dependencyForm, depends_on_task_id: e.target.value })}>
                        <option value="">Select Task</option>
                        {availableDependencyTasks.map(t => <option key={t.id} value={t.id}>{t.task_number} - {t.title}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Type</label>
                      <select className="form-input" value={dependencyForm.dependency_type} onChange={e => setDependencyForm({ ...dependencyForm, dependency_type: e.target.value as TaskDependencyCreateRequest['dependency_type'] })}>
                        {DEPENDENCY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-primary btn-sm" onClick={handleAddDependency} disabled={saving}>Add</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => setShowDependencyForm(false)}>Cancel</button>
                    </div>
                  </div>
                )}
                {task.dependencies?.map(d => (
                  <div key={d.id} className="dependency-item">
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500 }}>{d.depends_on_task?.task_number}</div>
                      <div className="dependency-type">{d.dependency_type.replace('_', ' ')}</div>
                    </div>
                    <button className="btn btn-ghost btn-icon" onClick={() => handleRemoveDependency(d.id)}>×</button>
                  </div>
                ))}
              </div>
            )}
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
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select className="form-input" value={editForm.assignee_id || ''} onChange={e => setEditForm({ ...editForm, assignee_id: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={editForm.status || 'todo'} onChange={e => setEditForm({ ...editForm, status: e.target.value as TaskUpdateRequest['status'] })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={editForm.priority || 'medium'} onChange={e => setEditForm({ ...editForm, priority: e.target.value as TaskUpdateRequest['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input className="form-input" type="date" value={editForm.due_date || ''} onChange={e => setEditForm({ ...editForm, due_date: e.target.value || null })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Est. Hours</label>
                  <input className="form-input" type="number" min="0" step="0.5" value={editForm.estimated_hours || ''} onChange={e => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input className="form-input" type="number" min="0" step="0.5" value={editForm.actual_hours || ''} onChange={e => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdateTask} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast toast-success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}