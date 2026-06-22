import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_migration_task, update_migration_task, delete_migration_task, execute_migration_task, cancel_migration_task } from '../api-client';
import type { MigrationTaskResponse, MigrationTaskUpdate } from '../types';
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<MigrationTaskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<MigrationTaskUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [executing, setExecuting] = useState(false);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const t = await get_migration_task(id);
        setTask(t);
      } catch (e) { showToast((e as Error).message, 'error'); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const openEditModal = () => {
    if (!task) return;
    setEditForm({ name: task.name, description: task.description, priority: task.priority, configuration: task.configuration });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!task) return;
    setSubmitting(true);
    try {
      const updated = await update_migration_task(task.id, editForm);
      setTask(updated);
      setShowEditModal(false);
      showToast('Task updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async () => {
    if (!task || !window.confirm(`Delete task "${task.name}"?`)) return;
    try {
      await delete_migration_task(task.id);
      navigate('/tasks');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleExecute = async () => {
    if (!task || !window.confirm(`Execute task "${task.name}"?`)) return;
    setExecuting(true);
    try {
      const updated = await execute_migration_task(task.id);
      setTask(updated);
      showToast('Task execution started');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setExecuting(false); }
  };
  const handleCancel = async () => {
    if (!task || !window.confirm(`Cancel task "${task.name}"?`)) return;
    setExecuting(true);
    try {
      const updated = await cancel_migration_task(task.id);
      setTask(updated);
      showToast('Task cancelled');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setExecuting(false); }
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleString() : '-';
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!task) return <div className="card"><p>Task not found</p></div>;
  return (
    <div>
      <span className="back-link" onClick={() => navigate('/tasks')}>← Back to Tasks</span>
      <div className="page-header">
        <h1 className="page-title">{task.task_number}: {task.name}</h1>
        <div className="actions">
          {task.status === 'queued' && <button className="btn btn-success" onClick={handleExecute} disabled={executing}>{executing ? 'Starting...' : 'Execute'}</button>}
          {(task.status === 'queued' || task.status === 'running') && <button className="btn btn-secondary" onClick={handleCancel} disabled={executing}>Cancel</button>}
          <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete} disabled={['running', 'completed', 'failed'].includes(task.status)}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${task.status}`}>{task.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Task Type</div><div className="detail-value"><span className={`pill pill-${task.task_type}`}>{task.task_type.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`priority-badge priority-${task.priority}`}>{task.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Service</div><div className="detail-value"><span className="back-link" onClick={() => navigate(`/services/${task.service_id}`)}>{task.service_name}</span></div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(task.created_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Started</div><div className="detail-value">{formatDate(task.started_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Completed</div><div className="detail-value">{formatDate(task.completed_at)}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{formatDate(task.updated_at)}</div></div>
        </div>
        {task.description && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{task.description}</div></div>}
        {task.error_message && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Error Message</div><div className="detail-value" style={{ color: 'var(--danger)' }}>{task.error_message}</div></div>}
        <div className="detail-item" style={{ marginTop: '1rem' }}>
          <div className="detail-label">Configuration</div>
          <div className="code-block">{JSON.stringify(task.configuration, null, 2)}</div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Task</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Priority (1-5)</label><select className="form-select" value={editForm.priority ?? 3} onChange={e => setEditForm(f => ({ ...f, priority: Number(e.target.value) }))}>{[1,2,3,4,5].map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Configuration (JSON)</label><textarea className="form-textarea" value={JSON.stringify(editForm.configuration || {}, null, 2)} onChange={e => { try { setEditForm(f => ({ ...f, configuration: JSON.parse(e.target.value) })); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}