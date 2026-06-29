import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_tasks } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TaskResponse, ModuleStatus, RiskLevel } from '../types';
import { MODULE_STATUS_OPTIONS, RISK_LEVEL_OPTIONS } from '../types';
function getStatusPill(status: ModuleStatus) {
  const colors: Record<ModuleStatus, string> = { pending: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow', completed: 'pill-green' };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
}
function getRiskPill(risk: RiskLevel) {
  const colors: Record<RiskLevel, string> = { low: 'pill-green', medium: 'pill-yellow', high: 'pill-red' };
  return <span className={`pill ${colors[risk]}`}>{risk}</span>;
}
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [mod, tasksRes] = await Promise.all([
          get_module(id),
          list_tasks({ module_id: id, page_size: 100 }),
        ]);
        setModule(mod);
        setTasks(tasksRes.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      description: module.description ?? '',
      status: module.status,
      risk_level: module.risk_level,
      angular_path: module.angular_path ?? '',
      react_path: module.react_path ?? '',
      progress: module.progress,
      estimated_hours: module.estimated_hours ?? undefined,
      test_coverage: module.test_coverage ?? undefined,
    });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_module(id, editForm);
      setModule(updated);
      setShowEdit(false);
      setToast('Module updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!module) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{module.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Module</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value">{getStatusPill(module.status)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Risk Level</div>
            <div className="detail-value">{getRiskPill(module.risk_level)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: 100 }}>
                  <div className="progress-fill" style={{ width: `${module.progress}%` }}></div>
                </div>
                <span>{module.progress}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage</div>
            <div className="detail-value">{module.test_coverage?.toFixed(1) ?? 0}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular Path</div>
            <div className="detail-value">{module.angular_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React Path</div>
            <div className="detail-value">{module.react_path || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Hours</div>
            <div className="detail-value">{module.estimated_hours ?? '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Task Count</div>
            <div className="detail-value">{module.task_count}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: 'span 2' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description || 'No description'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(module.created_at).toLocaleString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(module.updated_at).toLocaleString()}</div>
          </div>
        </div>
      </div>
      <h3 className="section-title">Related Tasks ({tasks.length})</h3>
      <div className="card">
        {tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks for this module</div>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Task #</th>
                <th>Title</th>
                <th>Assignee</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td>{t.task_number}</td>
                  <td>{t.title}</td>
                  <td>{t.assignee_name || '-'}</td>
                  <td><span className={`pill ${t.status === 'done' ? 'pill-green' : t.status === 'review' ? 'pill-yellow' : t.status === 'in_progress' ? 'pill-blue' : 'pill-gray'}`}>{t.status.replace('_', ' ')}</span></td>
                  <td><span className={`pill ${t.priority === 'critical' ? 'pill-red' : t.priority === 'high' ? 'pill-orange' : t.priority === 'medium' ? 'pill-blue' : 'pill-gray'}`}>{t.priority}</span></td>
                  <td>{t.due_date ? new Date(t.due_date).toLocaleDateString() : '-'} {t.is_overdue && <span className="pill pill-red">Overdue</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="icon-btn" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name ?? ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Risk Level</label>
                <select className="form-select" value={editForm.risk_level} onChange={(e) => setEditForm((f) => ({ ...f, risk_level: e.target.value as RiskLevel }))}>
                  {RISK_LEVEL_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Angular Path</label>
                <input className="form-input" value={editForm.angular_path ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, angular_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input className="form-input" value={editForm.react_path ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, react_path: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Progress (0-100)</label>
                <input className="form-input" type="number" min={0} max={100} value={editForm.progress ?? 0} onChange={(e) => setEditForm((f) => ({ ...f, progress: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input className="form-input" type="number" value={editForm.estimated_hours ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (0-100)</label>
                <input className="form-input" type="number" min={0} max={100} value={editForm.test_coverage ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}