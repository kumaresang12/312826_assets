import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module } from '../api-client';
import type { ModuleResponse, ModuleUpdate } from '../types';
import { MODULE_STATUS_OPTIONS, MODULE_PRIORITY_OPTIONS } from '../types';
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_module(id);
        setModule(data);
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
  const openEdit = () => {
    if (!module) return;
    setEditForm({
      name: module.name,
      description: module.description,
      php_path: module.php_path,
      python_path: module.python_path,
      status: module.status,
      priority: module.priority,
      test_coverage: module.test_coverage,
      traffic_percentage: module.traffic_percentage,
      estimated_effort_hours: module.estimated_effort_hours,
      actual_effort_hours: module.actual_effort_hours,
      assigned_to: module.assigned_to
    });
    setShowEditModal(true);
  };
  const handleEdit = async () => {
    if (!id) return;
    try {
      const updated = await update_module(id, editForm);
      setModule(updated);
      setShowEditModal(false);
      setToast('Module updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading module...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!module) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{module.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${module.status}`}>{module.status.replace('_', ' ')}</span></div></div>
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill pill-${module.priority}`}>{module.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Test Coverage</div><div className="detail-value">{module.test_coverage.toFixed(1)}%</div></div>
          <div className="detail-item"><div className="detail-label">Traffic</div><div className="detail-value">{module.traffic_percentage}%</div></div>
          <div className="detail-item"><div className="detail-label">PHP Path</div><div className="detail-value">{module.php_path}</div></div>
          <div className="detail-item"><div className="detail-label">Python Path</div><div className="detail-value">{module.python_path || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Assigned To</div><div className="detail-value">{module.assigned_to || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Estimated Effort</div><div className="detail-value">{module.estimated_effort_hours ? `${module.estimated_effort_hours}h` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Actual Effort</div><div className="detail-value">{module.actual_effort_hours ? `${module.actual_effort_hours}h` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(module.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(module.updated_at).toLocaleString()}</div></div>
        </div>
        {module.description && <div style={{ marginTop: '1.5rem' }}><div className="detail-label">Description</div><div className="detail-value">{module.description}</div></div>}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Module</h2><button className="btn btn-icon" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={editForm.name || ''} readOnly /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">PHP Path</label><input className="form-input" value={editForm.php_path || ''} onChange={e => setEditForm(f => ({ ...f, php_path: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Python Path</label><input className="form-input" value={editForm.python_path || ''} onChange={e => setEditForm(f => ({ ...f, python_path: e.target.value || null }))} /></div>
              <div className="form-group"><label className="form-label required">Status</label><select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ModuleUpdate['status'] }))}>{MODULE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as ModuleUpdate['priority'] }))}>{MODULE_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Test Coverage (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.test_coverage ?? ''} onChange={e => setEditForm(f => ({ ...f, test_coverage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Traffic (%)</label><input type="number" min="0" max="100" className="form-input" value={editForm.traffic_percentage ?? ''} onChange={e => setEditForm(f => ({ ...f, traffic_percentage: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Estimated Effort (hours)</label><input type="number" className="form-input" value={editForm.estimated_effort_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, estimated_effort_hours: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Actual Effort (hours)</label><input type="number" className="form-input" value={editForm.actual_effort_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_effort_hours: e.target.value ? Number(e.target.value) : null }))} /></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value || null }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}