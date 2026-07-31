import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module } from '../api-client';
import type { ModuleResponse, ModuleUpdate, ModuleStatus, Priority } from '../types';
import { MODULE_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await get_module(id);
      setModule(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const openEdit = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      description: module.description || '',
      priority: module.priority,
      phase: module.phase,
      status: module.status,
      progress: module.progress,
      estimated_weeks: module.estimated_weeks,
      angular_loc: module.angular_loc || undefined,
      react_loc: module.react_loc || undefined,
      test_coverage_actual: module.test_coverage_actual || undefined,
      test_coverage_target: module.test_coverage_target,
    });
    setShowEdit(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      await update_module(id, editForm);
      setShowEdit(false);
      setToast('Module updated successfully');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="card" style={{ color: 'var(--error)' }}>Error: {error}</div>;
  if (!module) return null;
  const statusColors: Record<ModuleStatus, string> = {
    not_started: 'pill-gray', in_progress: 'pill-blue', testing: 'pill-purple', completed: 'pill-green', blocked: 'pill-red'
  };
  const priorityColors: Record<Priority, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-green' };
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>
            ← Back
          </button>
          <h1 className="detail-title">{module.name}</h1>
        </div>
        <button className="btn btn-primary" onClick={openEdit}>Edit Module</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill ${statusColors[module.status]}`}>{module.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Priority</div>
            <div className="detail-value"><span className={`pill ${priorityColors[module.priority]}`}>{module.priority}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phase</div>
            <div className="detail-value">Phase {module.phase}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Progress</div>
            <div className="detail-value">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="progress-bar" style={{ width: '100px' }}>
                  <div className="progress-fill" style={{ width: `${module.progress}%` }} />
                </div>
                <span>{module.progress}%</span>
              </div>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Estimated Weeks</div>
            <div className="detail-value">{module.estimated_weeks}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Angular LOC</div>
            <div className="detail-value">{module.angular_loc?.toLocaleString() || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">React LOC</div>
            <div className="detail-value">{module.react_loc?.toLocaleString() || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage Actual</div>
            <div className="detail-value">{module.test_coverage_actual !== null ? `${module.test_coverage_actual}%` : '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Test Coverage Target</div>
            <div className="detail-value">{module.test_coverage_target}%</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(module.created_at).toLocaleDateString()}</div>
          </div>
          <div className="detail-item" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-label">Description</div>
            <div className="detail-value">{module.description || 'No description'}</div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn btn-icon" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={editForm.phase || ''} onChange={(e) => setEditForm({ ...editForm, phase: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map(p => <option key={p} value={p}>Phase {p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Progress (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.progress || ''} onChange={(e) => setEditForm({ ...editForm, progress: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Weeks</label>
                <input type="number" className="form-input" min={1} max={52} value={editForm.estimated_weeks || ''} onChange={(e) => setEditForm({ ...editForm, estimated_weeks: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Angular LOC</label>
                <input type="number" className="form-input" min={0} value={editForm.angular_loc || ''} onChange={(e) => setEditForm({ ...editForm, angular_loc: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">React LOC</label>
                <input type="number" className="form-input" min={0} value={editForm.react_loc || ''} onChange={(e) => setEditForm({ ...editForm, react_loc: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage Actual (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.test_coverage_actual || ''} onChange={(e) => setEditForm({ ...editForm, test_coverage_actual: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage Target (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={editForm.test_coverage_target || ''} onChange={(e) => setEditForm({ ...editForm, test_coverage_target: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}