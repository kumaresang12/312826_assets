import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, delete_module, list_tasks } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TaskResponse, TaskListParams } from '../types';
import { MODULE_STATUS_OPTIONS, PHASE_OPTIONS, TASK_STATUS_OPTIONS } from '../types';
const statusPillClass = (s: string) => {
  const map: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-orange', completed: 'pill-green', rolled_back: 'pill-red' };
  return map[s] || 'pill-gray';
};
const taskStatusPillClass = (s: string) => {
  const map: Record<string, string> = { todo: 'pill-gray', in_progress: 'pill-blue', review: 'pill-purple', done: 'pill-green', blocked: 'pill-red' };
  return map[s] || 'pill-gray';
};
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ModuleUpdate>({});
  const loadModule = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_module(id);
      setModule(data);
      setForm({
        name: data.name,
        description: data.description,
        phase: data.phase,
        status: data.status,
        progress_percent: data.progress_percent,
        target_date: data.target_date,
        test_coverage_percent: data.test_coverage_percent,
        notes: data.notes,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadTasks = async () => {
    if (!id) return;
    try {
      const params: TaskListParams = { module_id: id, page_size: 50 };
      const data = await list_tasks(params);
      setTasks(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadModule();
    loadTasks();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSubmit = async () => {
    if (!id) return;
    try {
      const updated = await update_module(id, form);
      setModule(updated);
      setShowModal(false);
      setToast('Module updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async () => {
    if (!id || !module) return;
    if (!window.confirm(`Delete module "${module.name}"?`)) return;
    try {
      await delete_module(id);
      setToast('Module deleted');
      navigate('/modules');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading module...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!module) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/modules')}>← Back</button>
          <h1 className="page-title">{module.name}</h1>
          <span className={`pill ${statusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span>
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">{module.phase.replace('_', ' ')}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">{module.progress_percent}%</div>
            <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
              <div className="progress-fill" style={{ width: `${module.progress_percent}%` }} />
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">{module.test_coverage_percent != null ? `${module.test_coverage_percent.toFixed(1)}%` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Date</div>
            <div className="detail-value">{module.target_date || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Task Count</div>
            <div className="detail-value">{module.task_count}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(module.created_at).toLocaleDateString()}</div>
          </div>
        </div>
        {module.description && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <p>{module.description}</p>
          </div>
        )}
        {module.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <p>{module.notes}</p>
          </div>
        )}
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Tasks ({tasks.length})</h3>
        {tasks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No tasks for this module.</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id} className="clickable" onClick={() => navigate(`/tasks/${task.id}`)}>
                    <td>{task.task_number}</td>
                    <td>{task.title}</td>
                    <td><span className={`pill ${taskStatusPillClass(task.status)}`}>{task.status.replace('_', ' ')}</span></td>
                    <td>{task.priority}</td>
                    <td>{task.assignee || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Name</label>
                <input type="text" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Phase</label>
                <select value={form.phase || ''} onChange={(e) => setForm({ ...form, phase: e.target.value as ModuleUpdate['phase'] })}>
                  {PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ModuleUpdate['status'] })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Progress (%)</label>
                <input type="number" min="0" max="100" value={form.progress_percent || 0} onChange={(e) => setForm({ ...form, progress_percent: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label>Target Date</label>
                <input type="date" value={form.target_date || ''} onChange={(e) => setForm({ ...form, target_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Test Coverage (%)</label>
                <input type="number" min="0" max="100" step="0.1" value={form.test_coverage_percent || ''} onChange={(e) => setForm({ ...form, test_coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}