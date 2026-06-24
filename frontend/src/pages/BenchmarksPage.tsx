import { useState, useEffect } from 'react';
import { list_benchmarks, create_benchmark, delete_benchmark, list_modules } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { BenchmarkResponse, BenchmarkCreate, BenchmarkListParams, MetricType, ModuleResponse } from '../types';
import { METRIC_TYPE_OPTIONS } from '../types';

export default function BenchmarksPage() {
  const [benchmarks, setBenchmarks] = useState<BenchmarkResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BenchmarkListParams>({
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<BenchmarkCreate>({
    module_id: '',
    metric_type: 'latency',
    java_value: 0,
    python_value: 0,
    unit: 'ms',
    test_iterations: 1000
  });

  const loadBenchmarks = async (params: BenchmarkListParams) => {
    setLoading(true);
    try {
      const data = await list_benchmarks(params);
      setBenchmarks(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  useEffect(() => {
    loadBenchmarks(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      await create_benchmark(createForm);
      setShowCreateModal(false);
      setCreateForm({ module_id: '', metric_type: 'latency', java_value: 0, python_value: 0, unit: 'ms', test_iterations: 1000 });
      setToast('Benchmark created successfully');
      loadBenchmarks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this benchmark?')) return;
    try {
      await delete_benchmark(id);
      setToast('Benchmark deleted successfully');
      loadBenchmarks(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<BenchmarkResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'metric_type', header: 'Metric' },
    { key: 'java_value', header: 'Java' },
    { key: 'python_value', header: 'Python' },
    { key: 'improvement_percent', header: 'Improvement', render: (v) => {
      const val = Number(v);
      return <span className={val >= 0 ? 'text-success' : 'text-error'}>{val >= 0 ? '+' : ''}{val.toFixed(1)}%</span>;
    }},
    { key: 'unit', header: 'Unit' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Benchmarks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Benchmark</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.module_id || ''}
          onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.metric_type || ''}
          onChange={e => setFilters(f => ({ ...f, metric_type: e.target.value as MetricType || undefined, page: 1 }))}
        >
          <option value="">All Metrics</option>
          {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="loading">Loading benchmarks...</div> : (
        <div className="card">
          <DataTable
            data={benchmarks}
            columns={columns}
            actions={row => (
              <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            )}
          />
          {total > filters.page_size! && (
            <div className="pagination">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
              <span>Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
              <button className="btn btn-secondary" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
            </div>
          )}
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Benchmark</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Module *</label>
              <select className="form-select" value={createForm.module_id} onChange={e => setCreateForm(f => ({ ...f, module_id: e.target.value }))}>
                <option value="">Select module...</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Metric Type *</label>
              <select className="form-select" value={createForm.metric_type} onChange={e => setCreateForm(f => ({ ...f, metric_type: e.target.value as MetricType }))}>
                {METRIC_TYPE_OPTIONS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Java Value *</label>
              <input className="form-input" type="number" step="0.01" min="0" value={createForm.java_value} onChange={e => setCreateForm(f => ({ ...f, java_value: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Python Value *</label>
              <input className="form-input" type="number" step="0.01" min="0" value={createForm.python_value} onChange={e => setCreateForm(f => ({ ...f, python_value: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Unit *</label>
              <input className="form-input" value={createForm.unit} onChange={e => setCreateForm(f => ({ ...f, unit: e.target.value }))} placeholder="e.g., ms, MB, ops/sec" />
            </div>
            <div className="form-group">
              <label className="form-label">Test Iterations</label>
              <input className="form-input" type="number" min="1" value={createForm.test_iterations} onChange={e => setCreateForm(f => ({ ...f, test_iterations: Number(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.module_id || !createForm.unit}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}