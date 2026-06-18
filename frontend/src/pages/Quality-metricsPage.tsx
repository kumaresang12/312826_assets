import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_quality_metrics, list_components, create_quality_metric, delete_quality_metric } from '../api-client';
import type { QualityMetricResponse, QualityMetricCreate, ComponentResponse, QualityMetricListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function QualityPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [metrics, setMetrics] = useState<QualityMetricResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<QualityMetricCreate>({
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

  const passedGateParam = searchParams.get('passed_gate');
  const filters: QualityMetricListParams = {
    component_id: searchParams.get('component_id') || undefined,
    passed_gate: passedGateParam === 'true' ? true : passedGateParam === 'false' ? false : undefined,
    page: Number(searchParams.get('page')) || 1,
    page_size: 20
  };

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_quality_metrics(filters);
      setMetrics(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const data = await list_components({ page_size: 100 });
      setComponents(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadComponents();
  }, []);

  useEffect(() => {
    loadData();
  }, [searchParams.toString()]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const updateFilter = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    if (key !== 'page') params.delete('page');
    setSearchParams(params);
  };

  const openCreate = () => {
    setForm({
      component_id: components[0]?.id || '',
      test_coverage: 0,
      lcp_ms: 0,
      fid_ms: 0,
      cls_score: 0,
      bundle_size_kb: 0,
      accessibility_score: 0,
      notes: ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await create_quality_metric(form);
      setMetrics(prev => [created, ...prev]);
      setModalOpen(false);
      setToast('Metric recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (metric: QualityMetricResponse) => {
    if (!window.confirm('Delete this metric?')) return;
    try {
      await delete_quality_metric(metric.id);
      setMetrics(prev => prev.filter(m => m.id !== metric.id));
      setToast('Metric deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<QualityMetricResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => {
      const val = v as number;
      const cls = val > 85 ? 'coverage-good' : val >= 75 ? 'coverage-warn' : 'coverage-bad';
      return <span className={cls}>{val.toFixed(1)}%</span>;
    }},
    { key: 'lcp_ms', header: 'LCP (ms)', render: (v) => <span className={(v as number) <= 2500 ? 'coverage-good' : 'coverage-bad'}>{String(v)}</span> },
    { key: 'fid_ms', header: 'FID (ms)' },
    { key: 'cls_score', header: 'CLS' },
    { key: 'bundle_size_kb', header: 'Bundle (KB)' },
    { key: 'accessibility_score', header: 'A11y' },
    { key: 'passed_gate', header: 'Gate', render: (v) => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Passed' : 'Failed'}</span> },
    { key: 'recorded_at', header: 'Recorded', render: (v) => new Date(v as string).toLocaleDateString() }
  ];

  const currentPage = filters.page || 1;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Quality Metrics ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Metric</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="select" value={filters.component_id || ''} onChange={(e) => updateFilter('component_id', e.target.value)}>
            <option value="">All Components</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Quality Gate</label>
          <select className="select" value={passedGateParam || ''} onChange={(e) => updateFilter('passed_gate', e.target.value)}>
            <option value="">All</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading metrics...</div>
      ) : (
        <>
          <DataTable data={metrics} columns={columns} onDelete={handleDelete} />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={currentPage === 1} onClick={() => updateFilter('page', String(currentPage - 1))}>Prev</button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const p = i + 1;
                return (
                  <button key={p} className={`page-btn ${p === currentPage ? 'active' : ''}`} onClick={() => updateFilter('page', String(p))}>{p}</button>
                );
              })}
              <button className="page-btn" disabled={currentPage === totalPages} onClick={() => updateFilter('page', String(currentPage + 1))}>Next</button>
            </div>
          )}
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Quality Metric</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Component <span className="required">*</span></label>
                  <select className="form-select" required value={form.component_id} onChange={e => setForm({...form, component_id: e.target.value})}>
                    <option value="">Select component</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Coverage (%) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" max="100" step="0.1" required value={form.test_coverage} onChange={e => setForm({...form, test_coverage: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">LCP (ms) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" required value={form.lcp_ms} onChange={e => setForm({...form, lcp_ms: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">FID (ms) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" required value={form.fid_ms} onChange={e => setForm({...form, fid_ms: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">CLS Score <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" step="0.01" required value={form.cls_score} onChange={e => setForm({...form, cls_score: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bundle Size (KB) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" required value={form.bundle_size_kb} onChange={e => setForm({...form, bundle_size_kb: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Accessibility Score <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" max="100" required value={form.accessibility_score} onChange={e => setForm({...form, accessibility_score: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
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