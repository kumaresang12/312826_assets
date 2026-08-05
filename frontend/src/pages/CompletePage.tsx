import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, complete_task } from '../api-client';
import type { TaskResponse, TaskUpdate, TaskStatus, TaskCategory, TaskPriority, AssignedRole } from '../types';
import { TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS, ASSIGNED_ROLE_OPTIONS } from '../types';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [editForm, setEditForm] = useState<TaskUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_task(id);
      setTask(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEditModal = () => {
    if (!task) return;
    setEditForm({ title: task.title, description: task.description || '', category: task.category, priority: task.priority, status: task.status, due_date: task.due_date, assigned_to: task.assigned_to || '', assigned_role: task.assigned_role });
    setShowEditModal(true);
  };

  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_task(id, editForm);
      setTask(updated);
      setShowEditModal(false);
      setToast('Task updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async () => {
    if (!id) return;
    setCompleting(true);
    try {
      const updated = await complete_task(id);
      setTask(updated);
      setToast('Task completed');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCompleting(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!task) return <div className="error">Task not found</div>;

  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Tasks</button>
      <div className="page-header">
        <h1 className="page-title">{task.title}</h1>
        <div className="actions">
          {task.status !== 'completed' && <button className="btn btn-success" onClick={handleComplete} disabled={completing}>{completing ? 'Completing...' : 'Mark Complete'}</button>}
          <button className="btn btn-primary" onClick={openEditModal}>Edit Task</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Task Number</div><div className="detail-value">{task.task_number}</div></div>
          <div className="detail-item"><div className="detail-label">Employee</div><div className="detail-value">{task.employee_name}</div></div>
          <div className="detail-item"><div className="detail-label">Category</div><div className="detail-value"><span className="pill">{task.category}</span></div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill pill-${task.priority}`}>{task.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${task.status}`}>{task.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{task.due_date}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{task.assigned_to || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned Role</div><div className="detail-value">{task.assigned_role?.replace('_', ' ') || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Is Overdue</div><div className="detail-value">{task.is_overdue ? 'Yes' : 'No'}</div></div>
          <div className="detail-item"><div className="detail-label">Completed At</div><div className="detail-value">{task.completed_at ? new Date(task.completed_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(task.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div></div>
        </div>
        {task.description && (
          <div style={{ marginTop: '1rem' }}>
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
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Task</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label><input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={editForm.category || ''} onChange={(e) => setEditForm(f => ({ ...f, category: e.target.value as TaskCategory }))}>{TASK_CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm(f => ({ ...f, priority: e.target.value as TaskPriority }))}>{TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value as TaskStatus }))}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={editForm.due_date || ''} onChange={(e) => setEditForm(f => ({ ...f, due_date: e.target.value }))} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Assigned To</label><input type="text" className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm(f => ({ ...f, assigned_to: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Assigned Role</label><select className="form-select" value={editForm.assigned_role || ''} onChange={(e) => setEditForm(f => ({ ...f, assigned_role: e.target.value as AssignedRole || undefined }))}><option value="">Select Role</option>{ASSIGNED_ROLE_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}</select></div>
              </div>
              <div className="form-group"><label className="form-label">Completion Notes</label><textarea className="form-textarea" value={editForm.completion_notes || ''} onChange={(e) => setEditForm(f => ({ ...f, completion_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}