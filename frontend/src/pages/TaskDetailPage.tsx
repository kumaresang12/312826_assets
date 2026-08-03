import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_task, update_task, delete_task, list_modules, list_team_members } from '../api-client';
import type { TaskResponse, TaskUpdate, ModuleResponse, TeamMemberResponse } from '../types';
import { TASK_STATUS_OPTIONS } from '../types';
const statusColors: Record<string, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-yellow', done: 'pill-green', blocked: 'pill-red' };
export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TaskUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [t, modRes, memRes] = await Promise.all([get_task(id), list_modules({ page_size: 100 }), list_team_members({ page_size: 100 })]);
      setTask(t);
      setModules(modRes.items);
      setMembers(memRes.items);
      setForm({ title: t.title, description: t.description, module_id: t.module_id, assignee_id: t.assignee_id, status: t.status, estimated_hours: t.estimated_hours, actual_hours: t.actual_hours, due_date: t.due_date });
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_task(id, form);
      setTask(updated);
      setShowModal(false);
      showToast('Task updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this task?')) return;
    try { await delete_task(id); navigate('/tasks'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!task) return <div className="empty-state">Task not found</div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/tasks')}>← Back to Tasks</a>
      <div className="page-header">
        <h2 className="page-title">{task.task_number}: {task.title}</h2>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => setShowModal(true)}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusColors[task.status]}`}>{task.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Module</div><div className="detail-value"><a className="link" onClick={() => navigate(`/modules/${task.module_id}`)}>{task.module_name || task.module_id}</a></div></div>
            <div className="detail-item"><div className="detail-label">Assignee</div><div className="detail-value">{task.assignee_name || 'Unassigned'}</div></div>
            <div className="detail-item"><div className="detail-label">Estimated Hours</div><div className="detail-value">{task.estimated_hours !== undefined ? `${task.estimated_hours}h` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Actual Hours</div><div className="detail-value">{task.actual_hours !== undefined ? `${task.actual_hours}h` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value" style={{ color: task.is_overdue ? 'var(--color-danger)' : 'inherit' }}>{task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'} {task.is_overdue && <span className="pill pill-red" style={{ marginLeft: '0.5rem' }}>Overdue</span>}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(task.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(task.updated_at).toLocaleString()}</div></div>
          </div>
          {task.description && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{task.description}</div></div>}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Task</h3><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={form.title || ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Module</label><select className="form-select" value={form.module_id || ''} onChange={e => setForm(f => ({ ...f, module_id: e.target.value }))}>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assignee</label><select className="form-select" value={form.assignee_id || ''} onChange={e => setForm(f => ({ ...f, assignee_id: e.target.value || undefined }))}><option value="">Unassigned</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'todo'} onChange={e => setForm(f => ({ ...f, status: e.target.value as TaskUpdate['status'] }))}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" min="0" step="0.5" value={form.estimated_hours ?? ''} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Actual Hours</label><input type="number" className="form-input" min="0" step="0.5" value={form.actual_hours ?? ''} onChange={e => setForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || undefined }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleUpdate}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}