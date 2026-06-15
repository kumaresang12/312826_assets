import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, list_task_comments, list_task_attachments, list_task_activity, update_task, delete_task, create_task_comment, delete_task_assignment, remove_task_watcher, delete_task_dependency, list_users, list_projects, list_teams } from '../api-client';
import type { TaskDetailResponse, TaskCommentResponse, TaskAttachmentResponse, TaskActivityResponse, TaskUpdateRequest, UserResponse, ProjectResponse, TeamResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
const CURRENT_USER_ID = 'demo-user-id';
export default function ActivityPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskDetailResponse | null>(null);
  const [comments, setComments] = useState<TaskCommentResponse[]>([]);
  const [attachments, setAttachments] = useState<TaskAttachmentResponse[]>([]);
  const [activityLog, setActivityLog] = useState<TaskActivityResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [_projects, setProjects] = useState<ProjectResponse[]>([]);
  const [_teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [openSections, setOpenSections] = useState({ details: true, comments: true, attachments: false, activity: false, dependencies: false });
  const [commentText, setCommentText] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<TaskUpdateRequest>({});
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const [taskData, commentsData, attachmentsData, activityData, usersData, projectsData, teamsData] = await Promise.all([
        get_task(taskId),
        list_task_comments(taskId),
        list_task_attachments(taskId),
        list_task_activity(taskId),
        list_users({ page_size: 100 }),
        list_projects({ page_size: 100 }),
        list_teams({ page_size: 100 })
      ]);
      setTask(taskData);
      setComments(commentsData.items);
      setAttachments(attachmentsData.items);
      setActivityLog(activityData.items);
      setUsers(usersData.items);
      setProjects(projectsData.items);
      setTeams(teamsData.items);
      setForm({ title: taskData.title, description: taskData.description, status: taskData.status, priority: taskData.priority, project_id: taskData.project_id, team_id: taskData.team_id, assignee_id: taskData.assignee_id, due_date: taskData.due_date, estimated_hours: taskData.estimated_hours });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [taskId]);
  const handleUpdate = async (updates: Partial<TaskUpdateRequest>) => {
    if (!taskId) return;
    try {
      await update_task(taskId, updates);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!taskId) return;
    if (!window.confirm('Delete this task?')) return;
    try {
      await delete_task(taskId);
      navigate('/tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleAddComment = async () => {
    if (!taskId || !commentText.trim()) return;
    try {
      await create_task_comment(taskId, { content: commentText, author_id: CURRENT_USER_ID });
      setCommentText('');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveAssignment = async (assignmentId: string) => {
    if (!taskId) return;
    try {
      await delete_task_assignment(taskId, assignmentId);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveWatcher = async (watcherId: string) => {
    if (!taskId) return;
    try {
      await remove_task_watcher(taskId, watcherId);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemoveDependency = async (depId: string) => {
    if (!taskId) return;
    try {
      await delete_task_dependency(taskId, depId);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  if (!task) return <div className="empty-state"><div className="empty-title">Task not found</div></div>;
  return (
    <div className="detail-page">
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
      <div className="detail-header">
        <div className="detail-title-section">
          <div className="detail-breadcrumb">
            <a onClick={() => navigate('/tasks')}>Tasks</a>
            <span>/</span>
            <span>{task.task_number}</span>
          </div>
          <div className="detail-number">{task.task_number}</div>
          <h1 className="detail-title">{task.title}</h1>
          <div className="detail-meta">
            <span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span>
            <span className={`pill pill-${task.priority}`}>{task.priority}</span>
            {task.is_overdue && <span className="overdue-badge">⚠️ Overdue</span>}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('details')}>
              <span className="section-title">📋 Description</span>
              <span className={`section-toggle ${openSections.details ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.details && (
              <div className="section-content">
                <p style={{ whiteSpace: 'pre-wrap' }}>{task.description || 'No description provided.'}</p>
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('comments')}>
              <span className="section-title">💬 Comments <span className="section-badge">{comments.length}</span></span>
              <span className={`section-toggle ${openSections.comments ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.comments && (
              <div className="section-content">
                <div className="comment-list">
                  {comments.map(c => (
                    <div key={c.id} className="comment-item">
                      <div className="avatar">{c.author_name.charAt(0)}</div>
                      <div className="comment-content">
                        <div className="comment-header">
                          <span className="comment-author">{c.author_name}</span>
                          <span className="comment-time">{new Date(c.created_at).toLocaleString()}</span>
                        </div>
                        <p className="comment-text">{c.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="comment-form">
                  <textarea className="input form-input" placeholder="Add a comment..." value={commentText} onChange={(e) => setCommentText(e.target.value)} />
                  <button className="btn btn-primary" onClick={handleAddComment} disabled={!commentText.trim()}>Add Comment</button>
                </div>
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('attachments')}>
              <span className="section-title">📎 Attachments <span className="section-badge">{attachments.length}</span></span>
              <span className={`section-toggle ${openSections.attachments ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.attachments && (
              <div className="section-content">
                {attachments.length === 0 ? (
                  <div className="empty-state"><div className="empty-text">No attachments</div></div>
                ) : (
                  <div className="attachment-list">
                    {attachments.map(a => (
                      <div key={a.id} className="attachment-item">
                        <div className="attachment-info">
                          <div className="attachment-icon">📄</div>
                          <div>
                            <div className="attachment-name">{a.file_name}</div>
                            <div className="attachment-meta">{a.uploaded_by_name}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('activity')}>
              <span className="section-title">📜 Activity <span className="section-badge">{activityLog.length}</span></span>
              <span className={`section-toggle ${openSections.activity ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.activity && (
              <div className="section-content">
                <div className="activity-list">
                  {activityLog.map(a => (
                    <div key={a.id} className="activity-item">
                      <div className="activity-icon">📝</div>
                      <div className="activity-content">
                        <div className="activity-text">
                          <span className="activity-actor">{a.actor_name}</span> {a.action.replace('_', ' ')}
                          {a.field_changed && ` ${a.field_changed}`}
                          {a.new_value && ` to "${a.new_value}"`}
                        </div>
                        <div className="activity-time">{new Date(a.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="section">
            <div className="section-header" onClick={() => toggleSection('dependencies')}>
              <span className="section-title">🔗 Dependencies <span className="section-badge">{task.dependencies.length}</span></span>
              <span className={`section-toggle ${openSections.dependencies ? 'open' : ''}`}>▼</span>
            </div>
            {openSections.dependencies && (
              <div className="section-content">
                {task.dependencies.length === 0 ? (
                  <div className="empty-state"><div className="empty-text">No dependencies</div></div>
                ) : (
                  <div className="dependency-list">
                    {task.dependencies.map(d => (
                      <div key={d.id} className="dependency-item">
                        <div className="dependency-info">
                          <span className="dependency-type">{d.dependency_type}</span>
                          <span onClick={() => navigate(`/tasks/${d.depends_on_task_id}`)} style={{ cursor: 'pointer', color: 'var(--accent-blue)' }}>{d.depends_on_task_title}</span>
                        </div>
                        <button className="action-btn danger" onClick={() => handleRemoveDependency(d.id)}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="detail-sidebar">
          <div className="section">
            <div className="sidebar-section">
              <div className="sidebar-label">Status</div>
              <select className="input sidebar-select" value={task.status} onChange={(e) => handleUpdate({ status: e.target.value as TaskDetailResponse['status'] })}>
                {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="sidebar-section">
              <div className="sidebar-label">Priority</div>
              <select className="input sidebar-select" value={task.priority} onChange={(e) => handleUpdate({ priority: e.target.value as TaskDetailResponse['priority'] })}>
                {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="sidebar-section">
              <div className="sidebar-label">Assignee</div>
              <select className="input sidebar-select" value={task.assignee_id || ''} onChange={(e) => handleUpdate({ assignee_id: e.target.value || null })}>
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
              </select>
            </div>
            <div className="sidebar-section">
              <div className="sidebar-label">Due Date</div>
              <div className="sidebar-value">{task.due_date ? new Date(task.due_date).toLocaleDateString() : '—'}</div>
            </div>
            <div className="sidebar-section">
              <div className="sidebar-label">Project</div>
              <div className="sidebar-value">{task.project_name || '—'}</div>
            </div>
            <div className="sidebar-section">
              <div className="sidebar-label">Team</div>
              <div className="sidebar-value">{task.team_name || '—'}</div>
            </div>
            <div className="sidebar-section">
              <div className="sidebar-label">Created By</div>
              <div className="sidebar-value">{task.created_by_name}</div>
            </div>
          </div>
          <div className="section">
            <div className="sidebar-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div className="sidebar-label" style={{ marginBottom: 0 }}>Assignees</div>
                <button className="btn btn-sm btn-ghost" onClick={() => navigate(`/tasks/${taskId}/assignments`)}>+ Add</button>
              </div>
              <div className="user-list">
                {task.assignments.map(a => (
                  <div key={a.id} className="user-item" style={{ padding: '4px 0' }}>
                    <div className="user-info">
                      <div className="avatar" style={{ width: '24px', height: '24px', fontSize: '10px' }}>{a.user_name.charAt(0)}</div>
                      <span>{a.user_name}</span>
                    </div>
                    <button className="action-btn danger" onClick={() => handleRemoveAssignment(a.id)}>✕</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="sidebar-section">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div className="sidebar-label" style={{ marginBottom: 0 }}>Watchers</div>
                <button className="btn btn-sm btn-ghost" onClick={() => navigate(`/tasks/${taskId}/watchers`)}>+ Add</button>
              </div>
              <div className="user-list">
                {task.watchers.map(w => (
                  <div key={w.id} className="user-item" style={{ padding: '4px 0' }}>
                    <div className="user-info">
                      <div className="avatar" style={{ width: '24px', height: '24px', fontSize: '10px' }}>{w.user_name.charAt(0)}</div>
                      <span>{w.user_name}</span>
                    </div>
                    <button className="action-btn danger" onClick={() => handleRemoveWatcher(w.id)}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input className="input form-input" value={form.title || ''} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="input form-input" rows={4} value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="input form-input" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as TaskUpdateRequest['status'] })}>
                    {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="input form-input" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as TaskUpdateRequest['priority'] })}>
                    {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="input form-input" value={form.due_date ? form.due_date.split('T')[0] : ''} onChange={e => setForm({ ...form, due_date: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="input form-input" value={form.estimated_hours ?? ''} onChange={e => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : null })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={async () => { await handleUpdate(form); setShowEditModal(false); }}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}