import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskUpdate, TaskStatus, TaskPriority, Module } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS, MODULE_OPTIONS } from '../types';
export default function MigrationTaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<MigrationTaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_migration_task(id);
        setTask(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!task) return;
    setEditForm({
      name: task.name,
      description: task.description || '',
      module: task.module,
      sprint: task.sprint,
      priority: task.priority,
      status: task.status,
      estimated_hours: task.estimated_hours || undefined,
      actual_hours: task.actual_hours || undefined,
      assignee: task.assignee || '',
      notes: task.notes || '',
    });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_migration_task(id, editForm);
      setTask(updated);
      setShowEdit(false);
      setToast('Task updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_migration_task(id);
      setToast('Task deleted');
      navigate('/tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const statusClass = (status: TaskStatus) => {
    switch (status) {
      case 'pending': return 'pill-gray';
      case 'in_progress': return 'pill-blue';
      case 'completed': return 'pill-green';
      case 'blocked': return 'pill-red';
    }
  };
  const priorityClass = (priority: TaskPriority) => {
    switch (priority) {
      case 'low': return 'pill-gray';
      case 'medium': return 'pill-yellow';
      case 'high': return 'pill-orange';
      case 'critical': return 'pill-red';
    }
  };
  if (loading) return <div className="loading">Loading task...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!task) return <div className="empty-state">Task not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{task.task_number}: {task.name}</h1>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusClass(task.status)}`}>{task.status}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill ${priorityClass(task.priority)}`}>{task.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Module</div>
            <div className="detail-value">{task.module}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Sprint</div>
            <div className="detail-value">Sprint {task.sprint}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Assignee</div>
            <div className="detail-value">{task.assignee || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{task.estimated_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Actual Hours</div>
            <div className="detail-value">{task.actual_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {task.description && (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{task.description}</div>
          </div>
        )}
        {task.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{task.notes}</div>
          </div>
        )}
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Module</label>
                <select className="form-select" value={editForm.module || ''} onChange={e => setEditForm(p => ({ ...p, module: e.target.value as Module }))}>
                  {MODULE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Sprint</label>
                <select className="form-select" value={editForm.sprint || ''} onChange={e => setEditForm(p => ({ ...p, sprint: Number(e.target.value) }))}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map(s => <option key={s} value={s}>Sprint {s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(p => ({ ...p, priority: e.target.value as TaskPriority }))}>
                  {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(p => ({ ...p, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" min="0" value={editForm.estimated_hours || ''} onChange={e => setEditForm(p => ({ ...p, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input className="form-input" type="number" min="0" value={editForm.actual_hours || ''} onChange={e => setEditForm(p => ({ ...p, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm(p => ({ ...p, assignee: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}