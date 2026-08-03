import { useState, useEffect } from 'react';
import { list_quality_metrics, list_modules, create_quality_metric, update_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricUpdate, QualityMetricListParams, ModuleResponse, MetricType } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<QualityMetricListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMetric, setEditingMetric] = useState<QualityMetricResponse | null>(null);
  const [createForm, setCreateForm] = useState<QualityMetricCreate>({ module_id: '', metric_type: 'test_coverage', value: 0 });
  const [editForm, setEditForm] = useState<QualityMetricUpdate>({});
  const [saving, setSaving] = useState(false);
  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error('Failed to load modules', e);
    }
  };
  const loadData = async (params: QualityMetricListParams, pageNum: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_quality_metrics({ ...params, page: pageNum, page_size: 20 });
      setMetrics(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadModules();
  }, []);
  useEffect(() => {
    loadData(filters, page);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_quality_metric(createForm);
      setShowCreateModal(false);
      setCreateForm({ module_id: '', metric_type: 'test_coverage', value: 0 });
      setToast('Metric created successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleEdit = async () => {
    if (!editingMetric) return;
    setSaving(true);
    try {
      await update_quality_metric(editingMetric.id, editForm);
      setShowEditModal(false);
      setEditingMetric(null);
      setToast('Metric updated successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      setToast('Metric deleted successfully');
      loadData(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEditModal = (metric: QualityMetricResponse) => {
    setEditingMetric(metric);
    setEditForm({ value: metric.value, target_value: metric.target_value, notes: metric.notes });
    setShowEditModal(true);
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'metric_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'value', header: 'Value' },
    { key: 'target_value', header: 'Target', render: (v) => v || '-' },
    { key: 'meets_target', header: 'Meets Target', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Metric</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.module_id || ''}
          onChange={(e) => { setFilters((f) => ({ ...f, module_id: e.target.value || undefined })); setPage(1); }}
        >
          <option value="">All Modules</option>
          {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.metric_type || ''}
          onChange={(e) => { setFilters((f) => ({ ...f, metric_type: (e.target.value as MetricType) || undefined })); setPage(1); }}
        >
          <option value="">All Types</option>
          {METRIC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <DataTable
        data={metrics}
        columns={columns}
        loading={loading}
        emptyMessage="No metrics recorded"
        actions={(row) => (
          <>
            <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
            <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Quality Metric</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Module <span className="required">*</span></label>
                <select className="form-select" value={createForm.module_id} onChange={(e) => setCreateForm({ ...createForm, module_id: e.target.value })}>
                  <option value="">Select module</option>
                  {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Metric Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.metric_type} onChange={(e) => setCreateForm({ ...createForm, metric_type: e.target.value as MetricType })}>
                  {METRIC_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Value <span className="required">*</span></label>
                <input type="number" className="form-input" value={createForm.value} onChange={(e) => setCreateForm({ ...createForm, value: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input type="number" className="form-input" value={createForm.target_value || ''} onChange={(e) => setCreateForm({ ...createForm, target_value: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.module_id}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingMetric && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Quality Metric</h2>
              <button className="btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Value</label>
                <input type="number" className="form-input" value={editForm.value || ''} onChange={(e) => setEditForm({ ...editForm, value: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input type="number" className="form-input" value={editForm.target_value || ''} onChange={(e) => setEditForm({ ...editForm, target_value: e.target.value ? Number(e.target.value) : undefined })} />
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}