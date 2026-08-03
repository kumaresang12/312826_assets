import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, delete_module, list_tasks, create_task } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TaskResponse, TaskCreate } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from '../types';
const statusColors: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green', blocked: 'pill-red' };
const priorityColors: Record<string, string> = { low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red' };
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [form, setForm] = useState<ModuleUpdate>({});
  const [taskForm, setTaskForm] = useState<TaskCreate>({ title: '', module_id: id || '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [mod, taskRes] = await Promise.all([get_module(id), list_tasks({ module_id: id, page_size: 100 })]);
      setModule(mod);
      setTasks(taskRes.items);
      setForm({ name: mod.name, description: mod.description, phase: mod.phase, priority: mod.priority, status: mod.status, progress: mod.progress, angular_loc: mod.angular_loc, react_loc: mod.react_loc, test_coverage: mod.test_coverage, due_date: mod.due_date });
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_module(id, form);
      setModule(updated);
      setShowEditModal(false);
      showToast('Module updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this module?')) return;
    try { await delete_module(id); navigate('/modules'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleCreateTask = async () => {
    setSaving(true);
    try {
      await create_task({ ...taskForm, module_id: id || '' });
      const taskRes = await list_tasks({ module_id: id, page_size: 100 });
      setTasks(taskRes.items);
      setShowTaskModal(false);
      setTaskForm({ title: '', module_id: id || '' });
      showToast('Task created');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!module) return <div className="empty-state">Module not found</div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/modules')}>← Back to Modules</a>
      <div className="page-header">
        <h2 className="page-title">{module.name}</h2>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>✏️ Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill ${statusColors[module.status]}`}>{module.status.replace('_', ' ')}</span></div></div>
            <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill ${priorityColors[module.priority]}`}>{module.priority}</span></div></div>
            <div className="detail-item"><div className="detail-label">Phase</div><div className="detail-value">Phase {module.phase}</div></div>
            <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value"><div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${module.progress}%` }}></div></div>{module.progress}%</div></div></div>
            <div className="detail-item"><div className="detail-label">Test Coverage</div><div className="detail-value">{module.test_coverage !== undefined ? `${module.test_coverage.toFixed(1)}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Due Date</div><div className="detail-value">{module.due_date ? new Date(module.due_date).toLocaleDateString() : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Angular LOC</div><div className="detail-value">{module.angular_loc ?? '-'}</div></div>
            <div className="detail-item"><div className="detail-label">React LOC</div><div className="detail-value">{module.react_loc ?? '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Task Count</div><div className="detail-value">{module.task_count}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(module.created_at).toLocaleString()}</div></div>
          </div>
          {module.description && <div className="detail-item" style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><div className="detail-value">{module.description}</div></div>}
        </div>
      </div>
      <div className="page-header">
        <h3>Tasks ({tasks.length})</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>+ Add Task</button>
      </div>
      <div className="card">
        {tasks.length === 0 ? <div className="empty-state">No tasks for this module.</div> : (
          <div className="table-container">
            <table>
              <thead><tr><th>Number</th><th>Title</th><th>Status</th><th>Assignee</th><th>Due Date</th></tr></thead>
              <tbody>
                {tasks.map(t => (
                  <tr key={t.id} className="clickable" onClick={() => navigate(`/tasks/${t.id}`)}>
                    <td>{t.task_number}</td>
                    <td>{t.title}</td>
                    <td><span className={`pill ${statusColors[t.status] || 'pill-gray'}`}>{t.status.replace('_', ' ')}</span></td>
                    <td>{t.assignee_name || '-'}</td>
                    <td className={t.is_overdue ? 'overdue' : ''}>{t.due_date ? new Date(t.due_date).toLocaleDateString() : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Module</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phase</label><select className="form-select" value={form.phase ?? 0} onChange={e => setForm(f => ({ ...f, phase: Number(e.target.value) }))}>{[0,1,2,3,4].map(p => <option key={p} value={p}>Phase {p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority || 'medium'} onChange={e => setForm(f => ({ ...f, priority: e.target.value as ModuleUpdate['priority'] }))}>{MODULE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'not_started'} onChange={e => setForm(f => ({ ...f, status: e.target.value as ModuleUpdate['status'] }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Progress (%)</label><input type="number" className="form-input" min="0" max="100" value={form.progress ?? ''} onChange={e => setForm(f => ({ ...f, progress: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Test Coverage (%)</label><input type="number" className="form-input" min="0" max="100" step="0.1" value={form.test_coverage ?? ''} onChange={e => setForm(f => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={form.due_date || ''} onChange={e => setForm(f => ({ ...f, due_date: e.target.value || undefined }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving} onClick={handleUpdate}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Create Task</h3><button className="modal-close" onClick={() => setShowTaskModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={taskForm.description || ''} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={taskForm.status || 'todo'} onChange={e => setTaskForm(f => ({ ...f, status: e.target.value as TaskCreate['status'] }))}>{TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Estimated Hours</label><input type="number" className="form-input" min="0" step="0.5" value={taskForm.estimated_hours ?? ''} onChange={e => setTaskForm(f => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} /></div>
              <div className="form-group"><label className="form-label">Due Date</label><input type="date" className="form-input" value={taskForm.due_date || ''} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value || undefined }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button><button className="btn btn-primary" disabled={saving || !taskForm.title} onClick={handleCreateTask}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}