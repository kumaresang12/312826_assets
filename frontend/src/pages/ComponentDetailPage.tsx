import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_component, update_component, list_metrics, create_metric, delete_metric, list_bundles } from '../api-client';
import type { ComponentResponse, ComponentUpdate, MetricResponse, MetricCreate, BundleResponse } from '../types';
import { COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS, METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [component, setComponent] = useState<ComponentResponse | null>(null);
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [bundles, setBundles] = useState<BundleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [metricsLoading, setMetricsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMetricModal, setShowMetricModal] = useState(false);
  const [form, setForm] = useState<ComponentUpdate>({});
  const [metricForm, setMetricForm] = useState<MetricCreate>({ component_id: '', metric_type: 'render_count', value: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadBundles = async () => {
      try {
        const data = await list_bundles({ page_size: 100 });
        setBundles(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadBundles();
  }, []);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_component(id);
        setComponent(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (!id) return;
    const loadMetrics = async () => {
      setMetricsLoading(true);
      try {
        const data = await list_metrics({ component_id: id, page_size: 50 });
        setMetrics(data.items);
      } catch (e) {
        console.error(e);
      } finally {
        setMetricsLoading(false);
      }
    };
    loadMetrics();
  }, [id]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openEditModal = () => {
    if (!component) return;
    setForm({
      name: component.name,
      description: component.description,
      target_path: component.target_path,
      complexity: component.complexity,
      status: component.status,
      bundle_id: component.bundle_id,
      has_memory_leak: component.has_memory_leak,
      orphaned_listeners: component.orphaned_listeners,
      notes: component.notes,
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_component(id, form);
      setComponent(updated);
      setShowEditModal(false);
      showToast('Component updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const openMetricModal = () => {
    if (!id) return;
    setMetricForm({ component_id: id, metric_type: 'render_count', value: 0 });
    setShowMetricModal(true);
  };
  const handleMetricSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_metric(metricForm);
      setMetrics((prev) => [created, ...prev]);
      setShowMetricModal(false);
      showToast('Metric recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteMetric = async (metricId: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(metricId);
      setMetrics((prev) => prev.filter((m) => m.id !== metricId));
      showToast('Metric deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const metricColumns: Column<MetricResponse>[] = [
    { key: 'metric_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'value', header: 'Value', render: (v) => <strong>{String(v)}</strong> },
    { key: 'unit', header: 'Unit', render: (v) => String(v || '-') },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(String(v)).toLocaleString() },
    {
      key: 'id',
      header: '',
      render: (_, row) => (
        <button className="icon-btn danger" title="Delete" onClick={() => handleDeleteMetric(row.id)}>🗑️</button>
      ),
    },
  ];
  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Component Details</h1>
        </div>
        <div className="card card-body">
          <div className="loading-skeleton" style={{ width: '100%', height: '200px' }}></div>
        </div>
      </div>
    );
  }
  if (error || !component) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Component Details</h1>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
        </div>
        <div className="card card-body" style={{ color: 'var(--color-danger)' }}>Error: {error || 'Component not found'}</div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{component.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card card-body" style={{ marginBottom: '1.5rem' }}>
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Status</div>
            <div className="detail-value"><span className={`pill pill-${component.status}`}>{component.status.replace('_', ' ')}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Complexity</div>
            <div className="detail-value"><span className={`pill pill-${component.complexity}`}>{component.complexity}</span></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Original Path</div>
            <div className="detail-value"><code style={{ fontSize: '0.875rem' }}>{component.original_path}</code></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Target Path</div>
            <div className="detail-value"><code style={{ fontSize: '0.875rem' }}>{component.target_path || '-'}</code></div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Bundle</div>
            <div className="detail-value">{component.bundle_name || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Memory Leak</div>
            <div className="detail-value">{component.has_memory_leak ? <span className="warning-icon">⚠️ Yes</span> : 'No'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Orphaned Listeners</div>
            <div className="detail-value">{component.orphaned_listeners || 0}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{new Date(component.updated_at).toLocaleString()}</div>
          </div>
        </div>
        {component.description && (
          <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--color-bg)', borderRadius: 'var(--radius)' }}>
            <div className="detail-label">Description</div>
            <div>{component.description}</div>
          </div>
        )}
        {component.notes && (
          <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--color-bg)', borderRadius: 'var(--radius)' }}>
            <div className="detail-label">Notes</div>
            <div>{component.notes}</div>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Performance Metrics</h2>
        <button className="btn btn-primary btn-sm" onClick={openMetricModal}>+ Record Metric</button>
      </div>
      <DataTable data={metrics} columns={metricColumns} loading={metricsLoading} emptyMessage="No metrics recorded for this component." />
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input type="text" className="form-input" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Target Path</label>
                  <input type="text" className="form-input" value={form.target_path || ''} onChange={(e) => setForm({ ...form, target_path: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity</label>
                  <select className="form-select" value={form.complexity || ''} onChange={(e) => setForm({ ...form, complexity: e.target.value as ComponentUpdate['complexity'] })}>
                    {COMPLEXITY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as ComponentUpdate['status'] })}>
                    {COMPONENT_STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Bundle</label>
                  <select className="form-select" value={form.bundle_id || ''} onChange={(e) => setForm({ ...form, bundle_id: e.target.value || undefined })}>
                    <option value="">No Bundle</option>
                    {bundles.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.has_memory_leak || false} onChange={(e) => setForm({ ...form, has_memory_leak: e.target.checked })} />
                    Has Memory Leak
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Orphaned Listeners</label>
                  <input type="number" className="form-input" min="0" value={form.orphaned_listeners || 0} onChange={(e) => setForm({ ...form, orphaned_listeners: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showMetricModal && (
        <div className="modal-overlay" onClick={() => setShowMetricModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Metric</h2>
              <button className="modal-close" onClick={() => setShowMetricModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleMetricSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Metric Type <span className="required">*</span></label>
                  <select className="form-select" required value={metricForm.metric_type} onChange={(e) => setMetricForm({ ...metricForm, metric_type: e.target.value as MetricCreate['metric_type'] })}>
                    {METRIC_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Value <span className="required">*</span></label>
                  <input type="number" className="form-input" required step="any" value={metricForm.value} onChange={(e) => setMetricForm({ ...metricForm, value: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input type="text" className="form-input" placeholder="e.g., ms, KB, count" value={metricForm.unit || ''} onChange={(e) => setMetricForm({ ...metricForm, unit: e.target.value || undefined })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowMetricModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}