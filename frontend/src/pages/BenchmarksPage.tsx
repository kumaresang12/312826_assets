import { useState, useEffect } from 'react';
import { list_benchmarks, list_applications, create_benchmark, delete_benchmark } from '../api-client';
import type { BenchmarkResponse, BenchmarkCreate, BenchmarkListParams, ApplicationResponse, BenchmarkType, BenchmarkStatus } from '../types';
import { BENCHMARK_TYPE_OPTIONS, BENCHMARK_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const statusPillClass = (s: BenchmarkStatus) => {
  const map: Record<BenchmarkStatus, string> = { passed: 'pill-green', within_threshold: 'pill-yellow', failed: 'pill-red' };
  return map[s] || 'pill-gray';
};

export default function BenchmarksPage() {
  const [data, setData] = useState<BenchmarkResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BenchmarkListParams>({ page: 1, page_size: 20 });
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<BenchmarkCreate>({ application_id: '', benchmark_type: 'api_response', endpoint_or_job_name: '', java_baseline_ms: 0, python_result_ms: 0 });

  const loadData = async (p: BenchmarkListParams) => {
    setLoading(true);
    try {
      const res = await list_benchmarks(p);
      setData(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApps(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadApps(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleCreate = async () => {
    try {
      await create_benchmark(createForm);
      setShowCreate(false);
      setCreateForm({ application_id: '', benchmark_type: 'api_response', endpoint_or_job_name: '', java_baseline_ms: 0, python_result_ms: 0 });
      setToast('Benchmark created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this benchmark?')) return;
    try {
      await delete_benchmark(id);
      setToast('Benchmark deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };

  const columns: Column<BenchmarkResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'benchmark_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'endpoint_or_job_name', header: 'Endpoint/Job' },
    { key: 'java_baseline_ms', header: 'Java (ms)', render: (v) => Number(v).toFixed(2) },
    { key: 'python_result_ms', header: 'Python (ms)', render: (v) => Number(v).toFixed(2) },
    { key: 'improvement_percentage', header: 'Improvement', render: (v) => {
      const num = Number(v);
      return <span className={num >= 0 ? 'improvement-positive' : 'improvement-negative'}>{num >= 0 ? '+' : ''}{num.toFixed(1)}%</span>;
    }},
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass(v as BenchmarkStatus)}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Benchmarks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Benchmark</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-select" value={filters.benchmark_type || ''} onChange={e => setFilters(f => ({ ...f, benchmark_type: (e.target.value as BenchmarkType) || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {BENCHMARK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: (e.target.value as BenchmarkStatus) || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {BENCHMARK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable
              data={data}
              columns={columns}
              actions={(row) => (
                <div className="actions">
                  <button className="icon-btn" onClick={() => handleDelete(row.id)}>🗑️</button>
                </div>
              )}
            />
            {total > 0 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
                <span className="pagination-info">Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
                <button className="btn btn-sm btn-secondary" disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Benchmark</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Application</label><select className="form-select" value={createForm.application_id} onChange={e => setCreateForm(f => ({ ...f, application_id: e.target.value }))}><option value="">Select...</option>{apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Type</label><select className="form-select" value={createForm.benchmark_type} onChange={e => setCreateForm(f => ({ ...f, benchmark_type: e.target.value as BenchmarkType }))}>{BENCHMARK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Endpoint/Job Name</label><input className="form-input" value={createForm.endpoint_or_job_name} onChange={e => setCreateForm(f => ({ ...f, endpoint_or_job_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Java Baseline (ms)</label><input className="form-input" type="number" step="0.01" value={createForm.java_baseline_ms} onChange={e => setCreateForm(f => ({ ...f, java_baseline_ms: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label required">Python Result (ms)</label><input className="form-input" type="number" step="0.01" value={createForm.python_result_ms} onChange={e => setCreateForm(f => ({ ...f, python_result_ms: Number(e.target.value) }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}