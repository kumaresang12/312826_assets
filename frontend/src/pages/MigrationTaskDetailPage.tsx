import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, delete_migration_task } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskUpdate, TaskStatus, TaskPhase, Priority } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PHASE_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function MigrationTaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<MigrationTaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (id) loadTask();
  }, [id]);
  const loadTask = async () => {
    setLoading(true);
    try {
      const data = await get_migration_task(id!);
      setTask(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openEdit = () => {
    if (!task) return;
    setEditForm({
      name: task.name,
      description: task.description,
      phase: task.phase,
      status: task.status,
      priority: task.priority,
      assigned_to: task.assigned_to,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      actual_hours: task.actual_hours,
      completion_notes: task.completion_notes
    });
    setShowEdit(true);
  };
  const handleUpdate = async () => {
    if (!task) return;
    setSubmitting(true);
    try {
      await update_migration_task(task.id, editForm);
      setShowEdit(false);
      setToast('Task updated');
      loadTask();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!task || !window.confirm('Delete this task?')) return;
    try {
      await delete_migration_task(task.id);
      navigate('/migration-tasks');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!task) return null;
  const getStatusPill = (status: TaskStatus) => {
    const colors: Record<TaskStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', failed: 'pill-red', blocked: 'pill-orange' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getPhasePill = (phase: TaskPhase) => {
    const colors: Record<TaskPhase, string> = { security_hardening: 'pill-purple', operational_readiness: 'pill-blue', dependency_decoupling: 'pill-teal', production_cutover: 'pill-green' };
    return <span className={`pill ${colors[phase]}`}>{phase.replace(/_/g, ' ')}</span>;
  };
  const getPriorityPill = (priority: Priority) => {
    const colors: Record<Priority, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
    return <span className={`pill ${colors[priority]}`}>{priority}</span>;
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{task.task_number}: {task.name}</h1>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Task Number</div>
              <div className="detail-value">{task.task_number}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Name</div>
              <div className="detail-value">{task.name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Phase</div>
              <div className="detail-value">{getPhasePill(task.phase)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(task.status)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Priority</div>
              <div className="detail-value">{getPriorityPill(task.priority)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Assigned To</div>
              <div className="detail-value">{task.assigned_to || '-'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Due Date</div>
              <div className="detail-value">
                {task.due_date || '-'}
                {task.is_overdue && <span className="badge-overdue">OVERDUE</span>}
              </div>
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
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(task.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div>
            </div>
          </div>
          {task.description && (
            <div style={{ marginTop: '1.5rem' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{task.description}</div>
            </div>
          )}
          {task.completion_notes && (
            <div style={{ marginTop: '1rem' }}>
              <div className="detail-label">Completion Notes</div>
              <div className="detail-value">{task.completion_notes}</div>
            </div>
          )}
          <div className="detail-actions">
            <button className="btn btn-secondary" onClick={() => navigate('/migration-tasks')}>← Back</button>
            <button className="btn btn-primary" onClick={openEdit}>Edit</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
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
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-input" value={editForm.phase || ''} onChange={e => setEditForm(f => ({ ...f, phase: e.target.value as TaskPhase }))}>
                  {TASK_PHASE_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-input" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>
                  {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-input" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-input" value={editForm.due_date || ''} onChange={e => setEditForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={editForm.estimated_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" min="0" step="0.5" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Completion Notes</label>
                <textarea className="form-input" rows={3} value={editForm.completion_notes || ''} onChange={e => setEditForm(f => ({ ...f, completion_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}