import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_tasks } from '../api-client';
import type { ModuleResponse, ModuleUpdate, TaskResponse, ModuleStatus, Epic } from '../types';
import { MODULE_STATUS_OPTIONS, EPIC_OPTIONS } from '../types';
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [moduleData, tasksData] = await Promise.all([
          get_module(id),
          list_tasks({ module_id: id, page_size: 100 }),
        ]);
        setModule(moduleData);
        setTasks(tasksData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openEditModal = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      epic: module.epic,
      description: module.description,
      status: module.status,
      progress_percent: module.progress_percent,
      target_date: module.target_date,
      rollout_percentage: module.rollout_percentage,
      lighthouse_score: module.lighthouse_score,
      code_coverage: module.code_coverage,
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_module(id, editForm);
      setModule(updated);
      setShowEditModal(false);
      setToast('Module updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-yellow',
      deployed: 'pill-green', rolled_back: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };
  const getTaskStatusPillClass = (status: string) => {
    const map: Record<string, string> = {
      todo: 'pill-gray', in_progress: 'pill-blue', in_review: 'pill-yellow',
      completed: 'pill-green', blocked: 'pill-red',
    };
    return map[status] || 'pill-gray';
  };
  const getScoreColor = (score: number | null, t1: number, t2: number) => {
    if (score === null) return '';
    if (score >= t1) return 'success';
    if (score >= t2) return 'warning';
    return 'error';
  };
  if (loading) return <div className="loading">Loading module...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!module) return null;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/modules')}>← Back</button>
          <h1 className="page-title">{module.name}</h1>
          <span className={`pill ${getStatusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Module</button>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Epic</div>
              <div className="detail-value"><span className="pill pill-indigo">{module.epic}</span></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Progress</div>
              <div className="detail-value">
                <div className="progress-bar" style={{ width: '150px' }}>
                  <div className="progress-fill blue" style={{ width: `${module.progress_percent}%` }} />
                </div>
                <div className="progress-label">{module.progress_percent}%</div>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Rollout</div>
              <div className="detail-value">
                <div className="progress-bar" style={{ width: '150px' }}>
                  <div className="progress-fill green" style={{ width: `${module.rollout_percentage}%` }} />
                </div>
                <div className="progress-label">{module.rollout_percentage}%</div>
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Target Date</div>
              <div className="detail-value">{module.target_date ? new Date(module.target_date).toLocaleDateString() : 'Not set'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Lighthouse Score</div>
              <div className={`detail-value ${getScoreColor(module.lighthouse_score, 90, 50)}`}>
                {module.lighthouse_score !== null ? module.lighthouse_score : 'N/A'}
              </div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Code Coverage</div>
              <div className={`detail-value ${getScoreColor(module.code_coverage, 80, 50)}`}>
                {module.code_coverage !== null ? `${module.code_coverage}%` : 'N/A'}
              </div>
            </div>
          </div>
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description}</div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">Module Tasks ({tasks.length})</div>
        {tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No tasks found</div>
            <div className="empty-state-text">Add tasks to this module from the Tasks page</div>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Task #</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="clickable" onClick={() => navigate(`/tasks?module_id=${module.id}`)}>
                    <td>{t.task_number}</td>
                    <td>{t.title}</td>
                    <td><span className={`pill ${getTaskStatusPillClass(t.status)}`}>{t.status.replace('_', ' ')}</span></td>
                    <td>{t.assignee_name || '-'}</td>
                    <td>
                      {t.due_date ? new Date(t.due_date).toLocaleDateString() : '-'}
                      {t.is_overdue && <span className="overdue-badge">Overdue</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Edit Module</div>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Epic <span className="required">*</span></label>
                <select className="form-select" value={editForm.epic || ''} onChange={(e) => setEditForm((f) => ({ ...f, epic: e.target.value as Epic }))}>
                  {EPIC_OPTIONS.map((e) => <option key={e} value={e}>{e}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description <span className="required">*</span></label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as ModuleStatus }))}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress %</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.progress_percent ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, progress_percent: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Date</label>
                <input type="date" className="form-input" value={editForm.target_date || ''} onChange={(e) => setEditForm((f) => ({ ...f, target_date: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Rollout %</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.rollout_percentage ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, rollout_percentage: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Lighthouse Score</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.lighthouse_score ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, lighthouse_score: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Code Coverage %</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.code_coverage ?? ''} onChange={(e) => setEditForm((f) => ({ ...f, code_coverage: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving} onClick={handleEdit}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}