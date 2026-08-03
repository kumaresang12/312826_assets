import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_module, update_module, list_quality_metrics, create_quality_metric } from '../api-client';
import type { ModuleResponse, ModuleUpdate, QualityMetricResponse, QualityMetricCreate, ModuleStatus, MetricType } from '../types';
import { MODULE_STATUS_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [module, setModule] = useState<ModuleResponse | null>(null);
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [editForm, setEditForm] = useState<ModuleUpdate>({});
  const [metricForm, setMetricForm] = useState<QualityMetricCreate>({ module_id: '', metric_type: 'test_coverage', value: 0 });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [mod, metricsData] = await Promise.all([
          get_module(id),
          list_quality_metrics({ module_id: id }),
        ]);
        setModule(mod);
        setMetrics(metricsData.items);
        setMetricForm((f) => ({ ...f, module_id: id }));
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
      description: module.description,
      wave: module.wave,
      priority: module.priority,
      status: module.status,
      estimated_hours: module.estimated_hours,
      actual_hours: module.actual_hours,
      assigned_engineer: module.assigned_engineer,
      angular_components_count: module.angular_components_count,
      react_components_count: module.react_components_count,
      rollout_percentage: module.rollout_percentage,
      notes: module.notes,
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
  const handleCreateMetric = async () => {
    setSaving(true);
    try {
      await create_quality_metric(metricForm);
      const metricsData = await list_quality_metrics({ module_id: id });
      setMetrics(metricsData.items);
      setShowMetricModal(false);
      setMetricForm({ module_id: id || '', metric_type: 'test_coverage', value: 0 });
      setToast('Metric added successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getStatusPillClass = (status: ModuleStatus) => {
    const map: Record<ModuleStatus, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      blocked: 'pill-red',
    };
    return map[status];
  };
  const metricColumns: Column<QualityMetricResponse>[] = [
    { key: 'metric_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'value', header: 'Value' },
    { key: 'target_value', header: 'Target', render: (v) => v || '-' },
    { key: 'meets_target', header: 'Meets Target', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!module) {
    return <div className="error-message">Module not found</div>;
  }
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{module.name}</h1>
          <span className={`pill ${getStatusPillClass(module.status)}`}>{module.status.replace('_', ' ')}</span>
        </div>
        <button className="btn btn-primary" onClick={openEditModal}>Edit Module</button>
      </div>
      <div className="detail-grid">
        <div className="detail-card">
          <h3 className="detail-card-title">General Info</h3>
          <div className="detail-row"><span className="detail-label">Wave</span><span className="detail-value">Wave {module.wave}</span></div>
          <div className="detail-row"><span className="detail-label">Priority</span><span className="detail-value">{module.priority}</span></div>
          <div className="detail-row"><span className="detail-label">Engineer</span><span className="detail-value">{module.assigned_engineer || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{module.description || '-'}</span></div>
        </div>
        <div className="detail-card">
          <h3 className="detail-card-title">Progress</h3>
          <div className="detail-row"><span className="detail-label">Estimated Hours</span><span className="detail-value">{module.estimated_hours || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Actual Hours</span><span className="detail-value">{module.actual_hours || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Rollout</span><span className="detail-value">{module.rollout_percentage}%</span></div>
          <div className="detail-row">
            <span className="detail-label">Progress</span>
            <div className="progress-wrapper">
              <div className="progress-bar" style={{ width: '100px' }}><div className="progress-fill" style={{ width: `${module.rollout_percentage}%` }}></div></div>
            </div>
          </div>
        </div>
        <div className="detail-card">
          <h3 className="detail-card-title">Components</h3>
          <div className="detail-row"><span className="detail-label">Angular Components</span><span className="detail-value">{module.angular_components_count || 0}</span></div>
          <div className="detail-row"><span className="detail-label">React Components</span><span className="detail-value">{module.react_components_count || 0}</span></div>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(module.created_at).toLocaleDateString()}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(module.updated_at).toLocaleDateString()}</span></div>
        </div>
      </div>
      {module.notes && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3 className="detail-card-title">Notes</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{module.notes}</p>
        </div>
      )}
      <div style={{ marginTop: '2rem' }}>
        <div className="page-header">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Quality Metrics</h2>
          <button className="btn btn-primary" onClick={() => setShowMetricModal(true)}>+ Add Metric</button>
        </div>
        <DataTable data={metrics} columns={metricColumns} emptyMessage="No metrics recorded" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Module</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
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
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ModuleStatus })}>
                  {MODULE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-select" value={editForm.wave || ''} onChange={(e) => setEditForm({ ...editForm, wave: Number(e.target.value) })}>
                  {[1, 2, 3, 4].map((w) => <option key={w} value={w}>Wave {w}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Rollout Percentage</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.rollout_percentage || ''} onChange={(e) => setEditForm({ ...editForm, rollout_percentage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showMetricModal && (
        <div className="modal-overlay" onClick={() => setShowMetricModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Quality Metric</h2>
              <button className="btn-icon" onClick={() => setShowMetricModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Metric Type <span className="required">*</span></label>
                <select className="form-select" value={metricForm.metric_type} onChange={(e) => setMetricForm({ ...metricForm, metric_type: e.target.value as MetricType })}>
                  {METRIC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Value <span className="required">*</span></label>
                <input type="number" className="form-input" value={metricForm.value} onChange={(e) => setMetricForm({ ...metricForm, value: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input type="number" className="form-input" value={metricForm.target_value || ''} onChange={(e) => setMetricForm({ ...metricForm, target_value: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={metricForm.notes || ''} onChange={(e) => setMetricForm({ ...metricForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowMetricModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreateMetric} disabled={saving}>{saving ? 'Saving...' : 'Add'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}