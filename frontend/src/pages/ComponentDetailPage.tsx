import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_quality_metrics, create_quality_metric, delete_quality_metric, list_waves } from '../api-client';
import type { ComponentResponse, ComponentUpdate, QualityMetricResponse, QualityMetricCreate, WaveResponse, ComponentStatus, Tier } from '../types';
import { COMPONENT_STATUS_OPTIONS, TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [metricModalOpen, setMetricModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [metricForm, setMetricForm] = useState<QualityMetricCreate>({
    component_id: '',
    test_coverage: 0,
    lcp_ms: 0,
    fid_ms: 0,
    cls_score: 0,
    bundle_size_kb: 0,
    accessibility_score: 0,
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [comp, metricsRes, wavesRes] = await Promise.all([
          get_component(id),
          list_quality_metrics({ component_id: id }),
          list_waves()
        ]);
        setComponent(comp);
        setMetrics(metricsRes.items);
        setWaves(wavesRes);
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
    if (!component) return;
    setEditForm({
      name: component.name,
      description: component.description || '',
      tier: component.tier,
      wave_id: component.wave_id,
      priority: component.priority,
      status: component.status,
      angular_path: component.angular_path || '',
      react_path: component.react_path || '',
      estimated_hours: component.estimated_hours || undefined,
      actual_hours: component.actual_hours || undefined,
      assignee: component.assignee || ''
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_component(id, editForm);
      setComponent(updated);
      setEditModalOpen(false);
      setToast('Component updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const openMetricModal = () => {
    setMetricForm({
      component_id: id || '',
      test_coverage: 0,
      lcp_ms: 0,
      fid_ms: 0,
      cls_score: 0,
      bundle_size_kb: 0,
      accessibility_score: 0,
      notes: ''
    });
    setMetricModalOpen(true);
  };

  const handleMetricSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_quality_metric(metricForm);
      setMetrics(prev => [created, ...prev]);
      setMetricModalOpen(false);
      setToast('Metric recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMetric = async (metric: QualityMetricResponse) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_quality_metric(metric.id);
      setMetrics(prev => prev.filter(m => m.id !== metric.id));
      setToast('Metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: ComponentStatus) => {
    const colors: Record<ComponentStatus, string> = {
      pending: 'pill-gray',
      in_progress: 'pill-blue',
      testing: 'pill-yellow',
      completed: 'pill-green',
      blocked: 'pill-red'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };

  const getTierPill = (tier: Tier) => {
    const colors: Record<Tier, string> = {
      tier_1: 'pill-purple',
      tier_2: 'pill-indigo',
      tier_3: 'pill-slate'
    };
    return <span className={`pill ${colors[tier]}`}>{tier.replace('_', ' ')}</span>;
  };

  const metricColumns: Column<QualityMetricResponse>[] = [
    { key: 'test_coverage', header: 'Coverage', render: (v) => `${v}%` },
    { key: 'lcp_ms', header: 'LCP (ms)', render: (v) => <span className={(v as number) <= 2500 ? 'coverage-good' : 'coverage-bad'}>{String(v)}</span> },
    { key: 'fid_ms', header: 'FID (ms)' },
    { key: 'cls_score', header: 'CLS' },
    { key: 'bundle_size_kb', header: 'Bundle (KB)' },
    { key: 'accessibility_score', header: 'A11y' },
    { key: 'passed_gate', header: 'Gate', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Passed' : 'Failed'}</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() }
  ];

  if (loading) return <div className="loading">Loading component...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!component) return null;

  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{component.name}</h1>
          <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
            {getTierPill(component.tier)}
            {getStatusPill(component.status)}
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <div className="detail-grid">
          <div className="detail-item"><label>Wave</label><p>{component.wave_name}</p></div>
          <div className="detail-item"><label>Priority</label><p>{component.priority}</p></div>
          <div className="detail-item"><label>Assignee</label><p>{component.assignee || '-'}</p></div>
          <div className="detail-item"><label>Test Coverage</label><p className={component.test_coverage ? (component.test_coverage > 85 ? 'coverage-good' : component.test_coverage >= 75 ? 'coverage-warn' : 'coverage-bad') : ''}>{component.test_coverage ? `${component.test_coverage}%` : '-'}</p></div>
          <div className="detail-item"><label>Angular Path</label><p>{component.angular_path || '-'}</p></div>
          <div className="detail-item"><label>React Path</label><p>{component.react_path || '-'}</p></div>
          <div className="detail-item"><label>Estimated Hours</label><p>{component.estimated_hours ?? '-'}</p></div>
          <div className="detail-item"><label>Actual Hours</label><p>{component.actual_hours ?? '-'}</p></div>
        </div>
        {component.description && <div className="detail-item" style={{ marginTop: '1rem' }}><label>Description</label><p>{component.description}</p></div>}
      </div>
      <div className="page-header">
        <h2 className="section-title" style={{ margin: 0 }}>Quality Metrics History</h2>
        <button className="btn btn-primary" onClick={openMetricModal}>+ Record Metric</button>
      </div>
      <DataTable data={metrics} columns={metricColumns} onDelete={handleDeleteMetric} />
      {editModalOpen && (
        <div className="modal-overlay" onClick={() => setEditModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setEditModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm({...editForm, name: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tier</label>
                  <select className="form-select" value={editForm.tier || ''} onChange={e => setEditForm({...editForm, tier: e.target.value as Tier})}>
                    {TIER_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Wave</label>
                  <select className="form-select" value={editForm.wave_id || ''} onChange={e => setEditForm({...editForm, wave_id: e.target.value})}>
                    {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as ComponentStatus})}>
                    {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <input className="form-input" type="number" min="1" max="10" value={editForm.priority || ''} onChange={e => setEditForm({...editForm, priority: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input className="form-input" value={editForm.assignee || ''} onChange={e => setEditForm({...editForm, assignee: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input className="form-input" type="number" min="0" value={editForm.actual_hours || ''} onChange={e => setEditForm({...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined})} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {metricModalOpen && (
        <div className="modal-overlay" onClick={() => setMetricModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Quality Metric</h2>
              <button className="btn btn-icon" onClick={() => setMetricModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleMetricSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Test Coverage (%) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" max="100" step="0.1" required value={metricForm.test_coverage} onChange={e => setMetricForm({...metricForm, test_coverage: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">LCP (ms) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" required value={metricForm.lcp_ms} onChange={e => setMetricForm({...metricForm, lcp_ms: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">FID (ms) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" required value={metricForm.fid_ms} onChange={e => setMetricForm({...metricForm, fid_ms: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">CLS Score <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" step="0.01" required value={metricForm.cls_score} onChange={e => setMetricForm({...metricForm, cls_score: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bundle Size (KB) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" required value={metricForm.bundle_size_kb} onChange={e => setMetricForm({...metricForm, bundle_size_kb: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Accessibility Score <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" max="100" required value={metricForm.accessibility_score} onChange={e => setMetricForm({...metricForm, accessibility_score: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={metricForm.notes} onChange={e => setMetricForm({...metricForm, notes: e.target.value})} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setMetricModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}