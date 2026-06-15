import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, get_task_audit_log, update_task, delete_task, list_users } from '../api-client';
import type { TaskResponse, TaskUpdateRequest, AuditLogEntry, UserResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditTotalPages, setAuditTotalPages] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };
  const loadTask = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_task(id);
      setTask(data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadAuditLog = async () => {
    if (!id) return;
    try {
      const data = await get_task_audit_log(id, auditPage, 10);
      setAuditLog(data.items);
      setAuditTotal(data.total);
      setAuditTotalPages(data.total_pages);
    } catch (e) {
      console.error('Failed to load audit log:', e);
    }
  };
  const loadUsers = async () => {
    try {
      const res = await list_users({ is_active: true, page_size: 100 });
      setUsers(res.items);
    } catch (e) {
      console.error('Failed to load users:', e);
    }
  };
  useEffect(() => {
    loadTask();
    loadUsers();
  }, [id]);
  useEffect(() => {
    loadAuditLog();
  }, [id, auditPage]);
  const handleEdit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await update_task(id, editForm);
      showToast('Task updated successfully', 'success');
      setShowEditModal(false);
      loadTask();
      loadAuditLog();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id) return;
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(id);
      showToast('Task deleted successfully', 'success');
      navigate('/tasks');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = () => {
    if (!task) return;
    setEditForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee_id,
    });
    setShowEditModal(true);
  };
  const getStatusPillClass = (status: Status) => {
    switch (status) {
      case 'TO_DO': return 'pill-todo';
      case 'IN_PROGRESS': return 'pill-inprogress';
      case 'DONE': return 'pill-done';
      default: return '';
    }
  };
  const getPriorityPillClass = (priority: Priority) => {
    switch (priority) {
      case 'HIGH': return 'pill-high';
      case 'MEDIUM': return 'pill-medium';
      case 'LOW': return 'pill-low';
      default: return '';
    }
  };
  const formatDateTime = (date: string) => new Date(date).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const getActionLabel = (action: string) => {
    switch (action) {
      case 'CREATED': return 'Task Created';
      case 'UPDATED': return 'Task Updated';
      case 'STATUS_CHANGED': return 'Status Changed';
      case 'ASSIGNED': return 'Task Assigned';
      case 'UNASSIGNED': return 'Task Unassigned';
      case 'DELETED': return 'Task Deleted';
      default: return action;
    }
  };
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <div className="loading-skeleton" style={{ width: 200, height: 32 }} />
        </div>
        <div className="card">
          <div className="card-body">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="loading-skeleton" style={{ width: '100%', height: 24, marginBottom: 16 }} />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (!task) {
    return (
      <div className="empty-state">
        <div className="empty-icon">🔍</div>
        <div className="empty-title">Task not found</div>
        <div className="empty-text">The task you're looking for doesn't exist or has been deleted</div>
        <button className="btn btn-primary" onClick={() => navigate('/tasks')}>Back to Tasks</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{task.title}</h1>
          <p className="page-subtitle">Task Details</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-secondary" onClick={openEditModal}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Task Information</h3>
          </div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-label">Status</div>
              <div className="detail-value"><span className={`pill ${getStatusPillClass(task.status)}`}>{task.status.replace('_', ' ')}</span></div>
              <div className="detail-label">Priority</div>
              <div className="detail-value"><span className={`pill ${getPriorityPillClass(task.priority)}`}>{task.priority}</span></div>
              <div className="detail-label">Description</div>
              <div className="detail-value">{task.description || <span style={{ color: 'var(--text-muted)' }}>No description</span>}</div>
              <div className="detail-label">Assignee</div>
              <div className="detail-value">
                {task.assignee ? (
                  <div className="user-cell">
                    <div className="avatar">{task.assignee.avatar_url ? <img src={task.assignee.avatar_url} alt="" /> : task.assignee.name.charAt(0).toUpperCase()}</div>
                    <span>{task.assignee.name}</span>
                  </div>
                ) : <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}
              </div>
              <div className="detail-label">Created By</div>
              <div className="detail-value">
                {task.creator ? (
                  <div className="user-cell">
                    <div className="avatar">{task.creator.avatar_url ? <img src={task.creator.avatar_url} alt="" /> : task.creator.name.charAt(0).toUpperCase()}</div>
                    <span>{task.creator.name}</span>
                  </div>
                ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
              </div>
              <div className="detail-label">Created At</div>
              <div className="detail-value">{formatDateTime(task.created_at)}</div>
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{formatDateTime(task.updated_at)}</div>
              {task.completed_at && (
                <>
                  <div className="detail-label">Completed At</div>
                  <div className="detail-value">{formatDateTime(task.completed_at)}</div>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Audit Log</h3>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{auditTotal} entries</span>
          </div>
          <div className="card-body">
            {auditLog.length > 0 ? (
              <>
                <div>
                  {auditLog.map((entry) => (
                    <div key={entry.id} className="audit-entry">
                      <div className="audit-dot" />
                      <div className="audit-content">
                        <div className="audit-action">{getActionLabel(entry.action)}</div>
                        {entry.field_name && (
                          <div className="audit-details">
                            {entry.field_name}: {entry.old_value || '—'} → {entry.new_value || '—'}
                          </div>
                        )}
                        <div className="audit-meta">
                          by {entry.changed_by_user?.name || 'Unknown'} • {formatDateTime(entry.changed_at)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {auditTotalPages > 1 && (
                  <div className="pagination" style={{ borderTop: 'none', paddingTop: 16 }}>
                    <div className="pagination-controls" style={{ width: '100%', justifyContent: 'center' }}>
                      <button className="pagination-btn" disabled={auditPage === 1} onClick={() => setAuditPage(auditPage - 1)}>Prev</button>
                      <span style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>Page {auditPage} of {auditTotalPages}</span>
                      <button className="pagination-btn" disabled={auditPage === auditTotalPages} onClick={() => setAuditPage(auditPage + 1)}>Next</button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📜</div>
                <div className="empty-title">No audit entries</div>
              </div>
            )}
          </div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input" value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as Status })}>
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input" value={editForm.priority} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input" value={editForm.assignee_id || ''} onChange={(e) => setEditForm({ ...editForm, assignee_id: e.target.value || null })}>
                  <option value="">Unassigned</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>
            {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
          </div>
        </div>
      )}
    </div>
  );
}