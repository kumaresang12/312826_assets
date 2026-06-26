import { useState, useEffect } from 'react';
import { list_metrics, list_components, create_metric, delete_metric } from '../api-client';
import type { MetricResponse, MetricCreate, MetricListParams, MetricType, ComponentResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MetricsPage() {
  const [metrics, setMetrics] = useState<MetricResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<MetricListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<MetricCreate>({ component_id: '', metric_type: 'lcp', value: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const loadData = async () => {
    try {
      const [metricsData, compsData] = await Promise.all([
        list_metrics(filters),
        list_components({ page_size: 100 })
      ]);
      setMetrics(metricsData.items);
      setComponents(compsData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreateModal = () => {
    setForm({ component_id: components[0]?.id || '', metric_type: 'lcp', value: 0 });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_metric(form);
      setMetrics(prev => [created, ...prev]);
      setShowModal(false);
      showToast('Metric recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_metric(id);
      setMetrics(prev => prev.filter(m => m.id !== id));
      showToast('Metric deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<MetricResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'metric_type', header: 'Type', render: (v) => String(v).toUpperCase() },
    { key: 'value', header: 'Value' },
    { key: 'target_value', header: 'Target', render: (v) => v || '-' },
    { key: 'unit', header: 'Unit', render: (v) => v || '-' },
    { key: 'meets_target', header: 'On Target', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions-cell">
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Metrics</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Metric</button>
      </div>
      <div className="filters-bar">
        <select className="filter-input" value={filters.component_id || ''} onChange={e => setFilters(prev => ({ ...prev, component_id: e.target.value || undefined }))}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-input" value={filters.metric_type || ''} onChange={e => setFilters(prev => ({ ...prev, metric_type: e.target.value as MetricType || undefined }))}>
          <option value="">All Types</option>
          {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={metrics} columns={columns} loading={loading} emptyMessage="No metrics recorded" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Metric</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Component <span className="required">*</span></label>
                  <select className="form-input" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })} required>
                    <option value="">Select component</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Metric Type <span className="required">*</span></label>
                  <select className="form-input" value={form.metric_type} onChange={e => setForm({ ...form, metric_type: e.target.value as MetricType })}>
                    {METRIC_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Value <span className="required">*</span></label>
                    <input type="number" step="0.01" className="form-input" value={form.value} onChange={e => setForm({ ...form, value: Number(e.target.value) })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Value</label>
                    <input type="number" step="0.01" className="form-input" value={form.target_value || ''} onChange={e => setForm({ ...form, target_value: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input type="text" className="form-input" placeholder="e.g., ms, KB, %" value={form.unit || ''} onChange={e => setForm({ ...form, unit: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-input" rows={2} value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}