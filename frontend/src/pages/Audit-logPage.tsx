import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, get_task_audit_log, update_task, delete_task, list_team_members } from '../api-client';
import type { TaskResponse, TaskUpdateRequest, AuditLogEntry, TeamMemberResponse, Status, Priority } from '../types';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

const TaskDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotalPages, setAuditTotalPages] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const [updateFormData, setUpdateFormData] = useState<TaskUpdateRequest>({});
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
      const [taskData, auditData, membersData] = await Promise.all([
        get_task(id),
        get_task_audit_log(id, { page: auditPage, page_size: 20 }),
        list_team_members({ is_active: true, page_size: 100 })
      ]);
      setTask(taskData);
      setAuditLog(auditData.items);
      setAuditTotalPages(auditData.total_pages);
      setTeamMembers(membersData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLog = async () => {
    if (!id) return;
    try {
      const data = await get_task_audit_log(id, { page: auditPage, page_size: 20 });
      setAuditLog(data.items);
      setAuditTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  useEffect(() => {
    loadTask();
  }, [id]);

  useEffect(() => {
    if (id && auditPage > 1) {
      loadAuditLog();
    }
  }, [auditPage]);

  const openEditModal = () => {
    if (!task) return;
    setUpdateFormData({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assignee_id: task.assignee_id
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!task) return;
    setSubmitting(true);
    try {
      const updated = await update_task(task.id, updateFormData);
      setTask(updated);
      showToast('Task updated successfully', 'success');
      setShowEditModal(false);
      loadAuditLog();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!task || !window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_task(task.id);
      showToast('Task deleted successfully', 'success');
      navigate('/tasks');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
  });

  const getStatusPillClass = (status: Status) => {
    switch (status) {
      case 'TO_DO': return 'pill-todo';
      case 'IN_PROGRESS': return 'pill-in-progress';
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

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'CREATED': return '➕';
      case 'UPDATED': return '✏️';
      case 'DELETED': return '🗑️';
      case 'STATUS_CHANGED': return '🔄';
      case 'ASSIGNED': return '👤';
      case 'UNASSIGNED': return '👥';
      default: return '📝';
    }
  };

  const getActionText = (entry: AuditLogEntry) => {
    switch (entry.action) {
      case 'CREATED': return 'Task was created';
      case 'UPDATED': return `${entry.field_name || 'Field'} was updated`;
      case 'DELETED': return 'Task was deleted';
      case 'STATUS_CHANGED': return `Status changed from ${entry.old_value || 'none'} to ${entry.new_value}`;
      case 'ASSIGNED': return `Task was assigned`;
      case 'UNASSIGNED': return 'Task was unassigned';
      default: return entry.action;
    }
  };

  if (loading) {
    return (
      <div>
        <div className="detail-header">
          <div style={{ flex: 1 }}>
            <div className="skeleton" style={{ width: 300, height: 32, marginBottom: 12 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <div className="skeleton" style={{ width: 80, height: 24 }} />
              <div className="skeleton" style={{ width: 80, height: 24 }} />
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="skeleton" style={{ width: '100%', height: 20, marginBottom: 16 }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="empty-state">
            <div className="empty-state-icon" style={{ background: 'var(--color-danger-muted)' }}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <h3 className="empty-state-title">Task not found</h3>
            <p className="empty-state-text">The task you're looking for doesn't exist or has been deleted</p>
            <button className="btn btn-primary" onClick={() => navigate('/tasks')}>Back to Tasks</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{task.title}</h1>
          <div className="detail-meta">
            <span className={`pill ${getStatusPillClass(task.status)}`}>{task.status.replace('_', ' ')}</span>
            <span className={`pill ${getPriorityPillClass(task.priority)}`}>{task.priority}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></svg>
            Back
          </button>
          <button className="btn btn-secondary" onClick={openEditModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
            Edit
          </button>
          <button className="btn btn-danger" onClick={handleDelete}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></svg>
            Delete
          </button>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Details</h3>
          </div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">Description</span>
                <span className="detail-value">{task.description || 'No description'}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Assignee</span>
                <span className="detail-value">
                  {task.assignee ? (
                    <div className="assignee-cell" onClick={() => navigate('/team')} style={{ cursor: 'pointer' }}>
                      <div className="avatar">{task.assignee.name.charAt(0).toUpperCase()}</div>
                      <span className="assignee-name">{task.assignee.name}</span>
                    </div>
                  ) : <span className="unassigned">Unassigned</span>}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Created By</span>
                <span className="detail-value">
                  {task.creator ? (
                    <div className="assignee-cell">
                      <div className="avatar">{task.creator.name.charAt(0).toUpperCase()}</div>
                      <span className="assignee-name">{task.creator.name}</span>
                    </div>
                  ) : task.created_by}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Created At</span>
                <span className="detail-value">{formatDate(task.created_at)}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Updated At</span>
                <span className="detail-value">{formatDate(task.updated_at)}</span>
              </div>
              {task.completed_at && (
                <div className="detail-item">
                  <span className="detail-label">Completed At</span>
                  <span className="detail-value">{formatDate(task.completed_at)}</span>
                </div>
              )}
              {task.assigned_at && (
                <div className="detail-item">
                  <span className="detail-label">Assigned At</span>
                  <span className="detail-value">{formatDate(task.assigned_at)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Audit Log</h3>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {auditLog.length > 0 ? (
              <>
                <div className="activity-list" style={{ padding: '0 24px' }}>
                  {auditLog.map((entry) => (
                    <div key={entry.id} className="activity-item" style={{ cursor: 'default' }}>
                      <div className="activity-icon">{getActionIcon(entry.action)}</div>
                      <div className="activity-content">
                        <div className="activity-text">{getActionText(entry)}</div>
                        <div className="activity-time">{formatDate(entry.changed_at)}</div>
                        {entry.old_value && entry.new_value && entry.action === 'UPDATED' && (
                          <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 4 }}>
                            {entry.old_value} → {entry.new_value}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                {auditTotalPages > 1 && (
                  <div className="pagination">
                    <span />
                    <div className="pagination-controls">
                      <button className="pagination-btn" disabled={auditPage <= 1} onClick={() => setAuditPage(p => p - 1)}>Previous</button>
                      <span style={{ padding: '8px 16px', color: 'var(--color-text-muted)' }}>{auditPage} / {auditTotalPages}</span>
                      <button className="pagination-btn" disabled={auditPage >= auditTotalPages} onClick={() => setAuditPage(p => p + 1)}>Next</button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state" style={{ padding: 32 }}>
                <p className="empty-state-text">No audit history</p>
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
              <button className="modal-close" onClick={() => setShowEditModal(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title</label>
                <input type="text" className="form-input" value={updateFormData.title || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input form-textarea" value={updateFormData.description || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-input form-select" value={updateFormData.status || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, status: e.target.value as Status }))}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-input form-select" value={updateFormData.priority || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, priority: e.target.value as Priority }))}>
                    {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select className="form-input form-select" value={updateFormData.assignee_id || ''} onChange={(e) => setUpdateFormData(prev => ({ ...prev, assignee_id: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
};

export default TaskDetailPage;