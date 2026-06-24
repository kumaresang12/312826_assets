import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get_quality_metrics, get_applications, create_quality_metric, update_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, QualityMetricUpdate, QualityMetricListParams, GateStatus, ApplicationResponse } from '../types';
import { GATE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function QualityMetricsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingMetric, setEditingMetric] = useState<QualityMetricResponse | null>(null);
  const [formData, setFormData] = useState<QualityMetricCreate>({ application_id: '', test_coverage: 0, critical_defects: 0, high_defects: 0 });
  const [filters, setFilters] = useState<QualityMetricListParams>({
    application_id: searchParams.get('application_id') || undefined,
    gate_status: (searchParams.get('gate_status') as GateStatus) || undefined,
    sort_by: 'recorded_at',
    order: 'desc',
    page: 1,
    page_size: 20
  });
  useEffect(() => {
    const loadApps = async () => {
      try {
        const data = await get_applications({ page_size: 100 });
        setApplications(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadApps();
  }, []);
  const loadMetrics = async (params: QualityMetricListParams) => {
    setLoading(true);
    try {
      const data = await get_quality_metrics(params);
      setMetrics(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadMetrics(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleFilterChange = (key: keyof QualityMetricListParams, value: string) => {
    setFilters(f => ({ ...f, [key]: value || undefined, page: 1 }));
    setSearchParams(prev => { value ? prev.set(key, value) : prev.delete(key); return prev; });
  };
  const handleSort = (key: string) => {
    setFilters(f => ({
      ...f,
      sort_by: key as QualityMetricListParams['sort_by'],
      order: f.sort_by === key && f.order === 'asc' ? 'desc' : 'asc'
    }));
  };
  const openCreateModal = () => {
    setFormData({ application_id: applications[0]?.id || '', test_coverage: 0, critical_defects: 0, high_defects: 0 });
    setEditingMetric(null);
    setModalMode('create');
  };
  const openEditModal = (metric: QualityMetricResponse) => {
    setEditingMetric(metric);
    setFormData({
      application_id: metric.application_id,
      test_coverage: metric.test_coverage,
      critical_defects: metric.critical_defects,
      high_defects: metric.high_defects,
      performance_variance: metric.performance_variance,
      cyclomatic_complexity: metric.cyclomatic_complexity,
      linting_score: metric.linting_score,
      security_issues: metric.security_issues,
      notes: metric.notes
    });
    setModalMode('edit');
  };
  const handleSubmit = async () => {
    try {
      if (modalMode === 'create') {
        const created = await create_quality_metric(formData);
        setMetrics(m => [created, ...m]);
        setToast({ type: 'success', message: 'Metric recorded successfully' });
      } else if (modalMode === 'edit' && editingMetric) {
        const updateData: QualityMetricUpdate = {
          test_coverage: formData.test_coverage,
          critical_defects: formData.critical_defects,
          high_defects: formData.high_defects,
          performance_variance: formData.performance_variance,
          cyclomatic_complexity: formData.cyclomatic_complexity,
          linting_score: formData.linting_score,
          security_issues: formData.security_issues,
          notes: formData.notes
        };
        const updated = await update_quality_metric(editingMetric.id, updateData);
        setMetrics(m => m.map(x => x.id === updated.id ? updated : x));
        setToast({ type: 'success', message: 'Metric updated successfully' });
      }
      setModalMode(null);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this metric?')) return;
    try {
      await delete_quality_metric(id);
      setMetrics(m => m.filter(x => x.id !== id));
      setToast({ type: 'success', message: 'Metric deleted successfully' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const getGateStatusPill = (status: GateStatus) => {
    const colors: Record<GateStatus, string> = { passed: 'pill-green', failed: 'pill-red', pending: 'pill-gray' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const getCoverageClass = (coverage: number) => {
    if (coverage >= 85) return 'green';
    if (coverage >= 70) return 'yellow';
    return 'red';
  };
  const getVarianceClass = (variance?: number) => {
    if (variance === undefined) return '';
    const abs = Math.abs(variance);
    if (abs <= 10) return 'variance-positive';
    if (abs <= 15) return 'variance-warning';
    return 'variance-negative';
  };
  const columns: Column<QualityMetricResponse>[] = [
    { key: 'application_name', header: 'Application', render: (_, row) => row.application_name || '-' },
    {
      key: 'test_coverage', header: 'Coverage',
      render: (_, row) => (
        <div className="coverage-cell">
          <span>{row.test_coverage.toFixed(1)}%</span>
          <div className="progress-bar"><div className={`progress-fill ${getCoverageClass(row.test_coverage)}`} style={{ width: `${row.test_coverage}%` }} /></div>
        </div>
      )
    },
    { key: 'critical_defects', header: 'Critical' },
    { key: 'high_defects', header: 'High' },
    {
      key: 'performance_variance', header: 'Perf Variance',
      render: (_, row) => row.performance_variance !== undefined ? (
        <span className={getVarianceClass(row.performance_variance)}>
          {row.performance_variance >= 0 ? '+' : ''}{row.performance_variance.toFixed(1)}%
        </span>
      ) : '-'
    },
    { key: 'linting_score', header: 'Lint Score', render: (_, row) => row.linting_score?.toFixed(1) ?? '-' },
    { key: 'security_issues', header: 'Security', render: (_, row) => row.security_issues ?? '-' },
    { key: 'gate_status', header: 'Gate', render: (_, row) => getGateStatusPill(row.gate_status) },
    { key: 'recorded_at', header: 'Recorded', render: (_, row) => formatDate(row.recorded_at) },
    {
      key: 'id', header: 'Actions', sortable: false,
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)} title="Delete">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Metric</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.application_id || ''} onChange={e => handleFilterChange('application_id', e.target.value)}>
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.gate_status || ''} onChange={e => handleFilterChange('gate_status', e.target.value)}>
          <option value="">All Gate Statuses</option>
          {GATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        <DataTable data={metrics} columns={columns} sortBy={filters.sort_by} order={filters.order} onSort={handleSort} loading={loading} emptyMessage="No quality metrics found. Record your first metric to get started." />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {metrics.length} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalMode && (
        <div className="modal-overlay" onClick={() => setModalMode(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{modalMode === 'create' ? 'Record Metric' : 'Edit Metric'}</h2>
              <button className="icon-btn" onClick={() => setModalMode(null)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <div className="modal-body">
              {modalMode === 'create' && (
                <div className="form-group">
                  <label className="form-label required">Application</label>
                  <select className="form-select" value={formData.application_id} onChange={e => setFormData(f => ({ ...f, application_id: e.target.value }))}>
                    <option value="">Select Application</option>
                    {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Test Coverage (%)</label>
                <input type="number" className="form-input" value={formData.test_coverage} onChange={e => setFormData(f => ({ ...f, test_coverage: Number(e.target.value) }))} min={0} max={100} step={0.1} />
              </div>
              <div className="form-group">
                <label className="form-label required">Critical Defects</label>
                <input type="number" className="form-input" value={formData.critical_defects} onChange={e => setFormData(f => ({ ...f, critical_defects: Number(e.target.value) }))} min={0} />
              </div>
              <div className="form-group">
                <label className="form-label required">High Defects</label>
                <input type="number" className="form-input" value={formData.high_defects} onChange={e => setFormData(f => ({ ...f, high_defects: Number(e.target.value) }))} min={0} />
              </div>
              <div className="form-group">
                <label className="form-label">Performance Variance (%)</label>
                <input type="number" className="form-input" value={formData.performance_variance ?? ''} onChange={e => setFormData(f => ({ ...f, performance_variance: e.target.value ? Number(e.target.value) : undefined }))} min={-100} max={100} step={0.1} />
              </div>
              <div className="form-group">
                <label className="form-label">Cyclomatic Complexity</label>
                <input type="number" className="form-input" value={formData.cyclomatic_complexity ?? ''} onChange={e => setFormData(f => ({ ...f, cyclomatic_complexity: e.target.value ? Number(e.target.value) : undefined }))} min={0} step={0.1} />
              </div>
              <div className="form-group">
                <label className="form-label">Linting Score (0-10)</label>
                <input type="number" className="form-input" value={formData.linting_score ?? ''} onChange={e => setFormData(f => ({ ...f, linting_score: e.target.value ? Number(e.target.value) : undefined }))} min={0} max={10} step={0.1} />
              </div>
              <div className="form-group">
                <label className="form-label">Security Issues</label>
                <input type="number" className="form-input" value={formData.security_issues ?? ''} onChange={e => setFormData(f => ({ ...f, security_issues: e.target.value ? Number(e.target.value) : undefined }))} min={0} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={formData.notes || ''} onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalMode(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{modalMode === 'create' ? 'Record' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}