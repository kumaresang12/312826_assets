import { useState, useEffect } from 'react';
import { list_quality_metrics, create_quality_metric, update_quality_metric, delete_quality_metric, list_phases } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricUpdate, QualityMetricListParams, PhaseResponse } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<QualityMetricListParams>({
    phase_id: '',
    recorded_after: '',
    recorded_before: '',
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState<QualityMetricResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<QualityMetricCreate>({
    phase_id: '',
    recorded_date: '',
    test_coverage: undefined,
    lighthouse_score: undefined,
    accessibility_score: undefined,
    lcp_seconds: undefined,
    bundle_size_kb: undefined,
    build_time_seconds: undefined,
    critical_bugs: undefined,
    notes: '',
  });
  const fetchMetrics = async (params: QualityMetricListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_quality_metrics(params);
      setMetrics(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const fetchPhases = async () => {
    try {
      const data = await list_phases();
      setPhases(data);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    fetchPhases();
  }, []);
  useEffect(() => {
    fetchMetrics(filters);
  }, [filters.phase_id, filters.recorded_after, filters.recorded_before, filters.page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreateModal = () => {
    setEditingMetric(null);
    setForm({
      phase_id: phases.length > 0 ? phases[0].id : '',
      recorded_date: new Date().toISOString().split('T')[0],
      test_coverage: undefined,
      lighthouse_score: undefined,
      accessibility_score: undefined,
      lcp_seconds: undefined,
      bundle_size_kb: undefined,
      build_time_seconds: undefined,
      critical_bugs: undefined,
      notes: '',
    });
    setModalOpen(true);
  };
  const openEditModal = (metric: QualityMetricResponse) => {
    setEditingMetric(metric);
    setForm({
      phase_id: metric.phase_id,
      recorded_date: metric.recorded_date,
      test_coverage: metric.test_coverage ?? undefined,
      lighthouse_score: metric.lighthouse_score ?? undefined,
      accessibility_score: metric.accessibility_score ?? undefined,
      lcp_seconds: metric.lcp_seconds ?? undefined,
      bundle_size_kb: metric.bundle_size_kb ?? undefined,
      build_time_seconds: metric.build_time_seconds ?? undefined,
      critical_bugs: metric.critical_bugs ?? undefined,
      notes: metric.notes || '',
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingMetric) {
        const updateData: QualityMetricUpdate = {
          recorded_date: form.recorded_date,
          test_coverage: form.test_coverage,
          lighthouse_score: form.lighthouse_score,
          accessibility_score: form.accessibility_score,
          lcp_seconds: form.lcp_seconds,
          bundle_size_kb: form.bundle_size_kb,
          build_time_seconds: form.build_time_seconds,
          critical_bugs: form.critical_bugs,
          notes: form.notes || undefined,
        };
        const updated = await update_quality_metric(editingMetric.id, updateData);
        setMetrics(metrics.map(m => m.id === updated.id ? updated : m));
        setToast('Quality metric updated successfully');
      } else {
        const created = await create_quality_metric(form);
        setMetrics([created, ...metrics]);
        setToast('Quality metric created successfully');
      }
      setModalOpen(false);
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
      setMetrics(metrics.filter(m => m.id !== id));
      setToast('Quality metric deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'recorded_date', header: 'Recorded Date' },
    { key: 'phase_name', header: 'Phase' },
    { key: 'test_coverage', header: 'Test Coverage', render: (v) => v !== null ? `${v}%` : '-' },
    { key: 'lighthouse_score', header: 'Lighthouse', render: (v) => v !== null ? String(v) : '-' },
    { key: 'accessibility_score', header: 'Accessibility', render: (v) => v !== null ? String(v) : '-' },
    { key: 'lcp_seconds', header: 'LCP (s)', render: (v) => v !== null ? String(v) : '-' },
    { key: 'bundle_size_kb', header: 'Bundle (KB)', render: (v) => v !== null ? String(v) : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Metric</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Phase</label>
          <select className="filter-select" value={filters.phase_id || ''} onChange={e => setFilters({ ...filters, phase_id: e.target.value, page: 1 })}>
            <option value="">All Phases</option>
            {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Recorded After</label>
          <input type="date" className="filter-input" value={filters.recorded_after || ''} onChange={e => setFilters({ ...filters, recorded_after: e.target.value, page: 1 })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Recorded Before</label>
          <input type="date" className="filter-input" value={filters.recorded_before || ''} onChange={e => setFilters({ ...filters, recorded_before: e.target.value, page: 1 })} />
        </div>
      </div>
      {loading ? (
        <div className="card"><div className="card-body"><span className="loading-spinner"></span> Loading...</div></div>
      ) : error ? (
        <div className="card"><div className="card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div></div>
      ) : (
        <>
          <DataTable
            data={metrics}
            columns={columns}
            keyField="id"
            actions={(row) => (
              <>
                <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-info">Showing {metrics.length} of {total} metrics</div>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingMetric ? 'Edit Quality Metric' : 'Record Quality Metric'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Phase <span className="required">*</span></label>
                  <select className="form-select" value={form.phase_id} onChange={e => setForm({ ...form, phase_id: e.target.value })} required disabled={!!editingMetric}>
                    <option value="">Select Phase</option>
                    {phases.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Recorded Date <span className="required">*</span></label>
                  <input type="date" className="form-input" value={form.recorded_date} onChange={e => setForm({ ...form, recorded_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%)</label>
                  <input type="number" className="form-input" value={form.test_coverage ?? ''} onChange={e => setForm({ ...form, test_coverage: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Lighthouse Score</label>
                  <input type="number" className="form-input" value={form.lighthouse_score ?? ''} onChange={e => setForm({ ...form, lighthouse_score: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">Accessibility Score</label>
                  <input type="number" className="form-input" value={form.accessibility_score ?? ''} onChange={e => setForm({ ...form, accessibility_score: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} />
                </div>
                <div className="form-group">
                  <label className="form-label">LCP (seconds)</label>
                  <input type="number" className="form-input" step="0.1" value={form.lcp_seconds ?? ''} onChange={e => setForm({ ...form, lcp_seconds: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bundle Size (KB)</label>
                  <input type="number" className="form-input" value={form.bundle_size_kb ?? ''} onChange={e => setForm({ ...form, bundle_size_kb: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Build Time (seconds)</label>
                  <input type="number" className="form-input" value={form.build_time_seconds ?? ''} onChange={e => setForm({ ...form, build_time_seconds: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Critical Bugs</label>
                  <input type="number" className="form-input" value={form.critical_bugs ?? ''} onChange={e => setForm({ ...form, critical_bugs: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} maxLength={1000} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editingMetric ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}