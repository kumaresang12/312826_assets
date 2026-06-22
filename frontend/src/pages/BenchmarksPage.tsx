import { useState, useEffect } from 'react';
import { list_benchmarks, list_applications, create_benchmark, update_benchmark, delete_benchmark } from '../api-client';
import type { BenchmarkResponse, BenchmarkCreate, BenchmarkUpdate, BenchmarkListParams, ApplicationResponse, TestType, BenchmarkResult } from '../types';
import { TEST_TYPE_OPTIONS, BENCHMARK_RESULT_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
const TEST_TYPE_PILL: Record<TestType, string> = {
  load: 'pill-blue',
  stress: 'pill-orange',
  endurance: 'pill-purple',
};
const RESULT_PILL: Record<BenchmarkResult, string> = {
  pass: 'pill-green',
  fail: 'pill-red',
  pending: 'pill-gray',
};
export default function BenchmarksPage() {
  const [benchmarks, setBenchmarks] = useState<BenchmarkResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BenchmarkListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<BenchmarkResponse | null>(null);
  const [form, setForm] = useState<BenchmarkCreate & { result?: BenchmarkResult }>({
    application_id: '',
    test_type: 'load',
    java_response_time_p95: 0,
    python_response_time_p95: 0,
    java_throughput: 0,
    python_throughput: 0,
    java_error_rate: 0,
    python_error_rate: 0,
  });
  const [saving, setSaving] = useState(false);
  const loadData = async (params: BenchmarkListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [bRes, aRes] = await Promise.all([list_benchmarks(params), list_applications({ page_size: 100 })]);
      setBenchmarks(bRes.items);
      setTotal(bRes.total);
      setApps(aRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({
      application_id: apps[0]?.id || '',
      test_type: 'load',
      java_response_time_p95: 0,
      python_response_time_p95: 0,
      java_throughput: 0,
      python_throughput: 0,
      java_error_rate: 0,
      python_error_rate: 0,
    });
    setShowModal(true);
  };
  const openEdit = (item: BenchmarkResponse) => {
    setEditItem(item);
    setForm({
      application_id: item.application_id,
      test_type: item.test_type,
      java_response_time_p95: item.java_response_time_p95,
      python_response_time_p95: item.python_response_time_p95,
      java_throughput: item.java_throughput,
      python_throughput: item.python_throughput,
      java_error_rate: item.java_error_rate,
      python_error_rate: item.python_error_rate,
      notes: item.notes,
      result: item.result,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const { application_id, ...updateData } = form;
        const updated = await update_benchmark(editItem.id, updateData as BenchmarkUpdate);
        setBenchmarks((b) => b.map((x) => (x.id === updated.id ? updated : x)));
        setToast('Benchmark updated');
      } else {
        const { result, ...createData } = form;
        const created = await create_benchmark(createData);
        setBenchmarks((b) => [created, ...b]);
        setTotal((t) => t + 1);
        setToast('Benchmark recorded');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this benchmark?')) return;
    try {
      await delete_benchmark(id);
      setBenchmarks((b) => b.filter((x) => x.id !== id));
      setTotal((t) => t - 1);
      setToast('Benchmark deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<BenchmarkResponse>[] = [
    { key: 'application_name', header: 'Application', render: (v, row) => v || row.application_id.slice(0, 8) },
    { key: 'test_type', header: 'Test Type', render: (v) => <span className={`pill ${TEST_TYPE_PILL[v as TestType]}`}>{String(v).toUpperCase()}</span> },
    { key: 'python_response_time_p95', header: 'P95 (ms)', render: (v) => `${Number(v).toFixed(1)}ms` },
    {
      key: 'response_time_variance',
      header: 'Variance',
      render: (v) => {
        const val = Number(v) || 0;
        const cls = val <= 10 ? 'variance-ok' : 'variance-up';
        return <span className={cls}>{val > 0 ? '↑' : '↓'} {Math.abs(val).toFixed(1)}%</span>;
      },
    },
    {
      key: 'throughput_ratio',
      header: 'Throughput Ratio',
      render: (v) => {
        const val = Number(v) || 0;
        const cls = val >= 0.95 ? 'variance-ok' : 'variance-up';
        return <span className={cls}>{(val * 100).toFixed(1)}%</span>;
      },
    },
    { key: 'python_error_rate', header: 'Error Rate', render: (v) => `${Number(v).toFixed(2)}%` },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill ${RESULT_PILL[v as BenchmarkResult]}`}>{String(v).toUpperCase()}</span> },
    { key: 'executed_at', header: 'Executed', render: (v) => new Date(String(v)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="action-btns">
          <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Benchmarks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Benchmark</button>
      </div>
      <div className="filters-bar">
        <select className="filter-input" value={filters.application_id || ''} onChange={(e) => setFilters((f) => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Applications</option>
          {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-input" value={filters.test_type || ''} onChange={(e) => setFilters((f) => ({ ...f, test_type: (e.target.value as TestType) || undefined, page: 1 }))}>
          <option value="">All Test Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}
        </select>
        <select className="filter-input" value={filters.result || ''} onChange={(e) => setFilters((f) => ({ ...f, result: (e.target.value as BenchmarkResult) || undefined, page: 1 }))}>
          <option value="">All Results</option>
          {BENCHMARK_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r.toUpperCase()}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading benchmarks...</div>
        ) : error ? (
          <p style={{ color: 'var(--danger)' }}>Error: {error}</p>
        ) : benchmarks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">⚡</div>
            <p>No benchmarks recorded</p>
          </div>
        ) : (
          <>
            <DataTable<BenchmarkResponse> data={benchmarks} columns={columns} />
            <div className="pagination">
              <span className="pagination-info">Showing {benchmarks.length} of {total}</span>
              <div className="pagination-btns">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-sm btn-secondary" disabled={benchmarks.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Benchmark' : 'Record Benchmark'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Application</label>
                  <select className="form-control" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
                    {apps.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-control" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java P95 Response (ms)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={form.java_response_time_p95} onChange={(e) => setForm({ ...form, java_response_time_p95: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Python P95 Response (ms)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={form.python_response_time_p95} onChange={(e) => setForm({ ...form, python_response_time_p95: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java Throughput (req/s)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={form.java_throughput} onChange={(e) => setForm({ ...form, java_throughput: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Python Throughput (req/s)</label>
                  <input type="number" min="0" step="0.1" className="form-control" value={form.python_throughput} onChange={(e) => setForm({ ...form, python_throughput: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Java Error Rate (%)</label>
                  <input type="number" min="0" max="100" step="0.01" className="form-control" value={form.java_error_rate} onChange={(e) => setForm({ ...form, java_error_rate: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Python Error Rate (%)</label>
                  <input type="number" min="0" max="100" step="0.01" className="form-control" value={form.python_error_rate} onChange={(e) => setForm({ ...form, python_error_rate: Number(e.target.value) })} />
                </div>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Result Override</label>
                  <select className="form-control" value={form.result || ''} onChange={(e) => setForm({ ...form, result: (e.target.value as BenchmarkResult) || undefined })}>
                    <option value="">Auto-calculate</option>
                    {BENCHMARK_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r.toUpperCase()}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-control" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || (!editItem && !form.application_id)}>
                {saving ? 'Saving...' : editItem ? 'Update' : 'Record'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}