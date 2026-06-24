import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_benchmarks, create_benchmark, update_benchmark, delete_benchmark, list_services } from '../api-client';
import type { BenchmarkResponse, BenchmarkCreate, BenchmarkUpdate, BenchmarkListParams, ServiceResponse, TestType, BenchmarkResult } from '../types';
import { TEST_TYPE_OPTIONS, BENCHMARK_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function BenchmarksPage() {
  const [searchParams] = useSearchParams();
  const [benchmarks, setBenchmarks] = useState<BenchmarkResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialResult = searchParams.get('result') as BenchmarkResult | null;
  const [filters, setFilters] = useState<BenchmarkListParams>({
    page: 1,
    page_size: 20,
    result: initialResult || undefined,
  });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<BenchmarkResponse | null>(null);
  const [formData, setFormData] = useState<BenchmarkCreate>({
    service_id: '',
    test_type: 'load',
    java_latency_ms: 0,
    java_throughput_rps: 0,
    result: 'pending',
  });
  const [editFormData, setEditFormData] = useState<BenchmarkUpdate>({});
  useEffect(() => {
    const loadServices = async () => {
      try {
        const data = await list_services({ page_size: 100 });
        setServices(data.items);
      } catch (e) {
        console.error('Failed to load services', e);
      }
    };
    loadServices();
  }, []);
  const loadData = async (params: BenchmarkListParams) => {
    setLoading(true);
    try {
      const data = await list_benchmarks(params);
      setBenchmarks(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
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
  const handleCreate = async () => {
    try {
      await create_benchmark(formData);
      setToast('Benchmark created successfully');
      setModalOpen(false);
      setFormData({ service_id: '', test_type: 'load', java_latency_ms: 0, java_throughput_rps: 0, result: 'pending' });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_benchmark(editItem.id, editFormData);
      setToast('Benchmark updated successfully');
      setEditItem(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: BenchmarkResponse) => {
    if (!window.confirm('Delete this benchmark?')) return;
    try {
      await delete_benchmark(item.id);
      setToast('Benchmark deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: BenchmarkResponse) => {
    setEditItem(item);
    setEditFormData({
      test_type: item.test_type,
      java_latency_ms: item.java_latency_ms,
      python_latency_ms: item.python_latency_ms,
      java_throughput_rps: item.java_throughput_rps,
      python_throughput_rps: item.python_throughput_rps,
      java_memory_mb: item.java_memory_mb,
      python_memory_mb: item.python_memory_mb,
      result: item.result,
      notes: item.notes,
    });
  };
  const getResultPillClass = (result: BenchmarkResult) => {
    if (result === 'pending') return 'pill-result-pending';
    return `pill-${result}`;
  };
  const columns: Column<BenchmarkResponse>[] = [
    { key: 'service_name', header: 'Service', render: (v) => String(v || '-') },
    { key: 'test_type', header: 'Test Type' },
    { key: 'java_latency_ms', header: 'Java Latency (ms)', render: (v) => typeof v === 'number' ? v.toFixed(2) : '-' },
    { key: 'python_latency_ms', header: 'Python Latency (ms)', render: (v) => typeof v === 'number' ? v.toFixed(2) : '-' },
    { key: 'java_throughput_rps', header: 'Java RPS', render: (v) => typeof v === 'number' ? v.toFixed(2) : '-' },
    { key: 'python_throughput_rps', header: 'Python RPS', render: (v) => typeof v === 'number' ? v.toFixed(2) : '-' },
    {
      key: 'result',
      header: 'Result',
      render: (v) => <span className={`pill ${getResultPillClass(v as BenchmarkResult)}`}>{String(v)}</span>,
    },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Benchmarks</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Benchmark</button>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.service_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, service_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Services</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.result || ''}
          onChange={(e) => setFilters((f) => ({ ...f, result: (e.target.value || undefined) as BenchmarkResult | undefined, page: 1 }))}
        >
          <option value="">All Results</option>
          {BENCHMARK_RESULT_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.test_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, test_type: (e.target.value || undefined) as TestType | undefined, page: 1 }))}
        >
          <option value="">All Test Types</option>
          {TEST_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p>Error: {error}</p>
        ) : (
          <>
            <DataTable data={benchmarks} columns={columns} onEdit={openEdit} onDelete={handleDelete} />
            <div className="pagination">
              <span className="pagination-info">Showing {benchmarks.length} of {total} benchmarks</span>
              <div className="pagination-buttons">
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === 1}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
                >
                  Previous
                </button>
                <span style={{ padding: '6px 12px' }}>Page {filters.page} of {totalPages}</span>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={filters.page === totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Benchmark</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Service</label>
                <select
                  className="form-select"
                  value={formData.service_id}
                  onChange={(e) => setFormData((f) => ({ ...f, service_id: e.target.value }))}
                >
                  <option value="">Select a service</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label form-required">Test Type</label>
                <select
                  className="form-select"
                  value={formData.test_type}
                  onChange={(e) => setFormData((f) => ({ ...f, test_type: e.target.value as TestType }))}
                >
                  {TEST_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label form-required">Java Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.java_latency_ms}
                  onChange={(e) => setFormData((f) => ({ ...f, java_latency_ms: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.python_latency_ms || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, python_latency_ms: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Java Throughput (RPS)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.java_throughput_rps}
                  onChange={(e) => setFormData((f) => ({ ...f, java_throughput_rps: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Throughput (RPS)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.python_throughput_rps || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, python_throughput_rps: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Java Memory (MB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.java_memory_mb || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, java_memory_mb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Memory (MB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={formData.python_memory_mb || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, python_memory_mb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Result</label>
                <select
                  className="form-select"
                  value={formData.result}
                  onChange={(e) => setFormData((f) => ({ ...f, result: e.target.value as BenchmarkResult }))}
                >
                  {BENCHMARK_RESULT_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={formData.notes || ''}
                  onChange={(e) => setFormData((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Benchmark</h3>
              <button className="icon-btn" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Service</label>
                <input type="text" className="form-input" value={editItem.service_name || ''} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Test Type</label>
                <select
                  className="form-select"
                  value={editFormData.test_type || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, test_type: e.target.value as TestType }))}
                >
                  {TEST_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Java Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.java_latency_ms ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, java_latency_ms: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.python_latency_ms ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, python_latency_ms: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Java Throughput (RPS)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.java_throughput_rps ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, java_throughput_rps: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Throughput (RPS)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.python_throughput_rps ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, python_throughput_rps: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Java Memory (MB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.java_memory_mb ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, java_memory_mb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Python Memory (MB)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editFormData.python_memory_mb ?? ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, python_memory_mb: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Result</label>
                <select
                  className="form-select"
                  value={editFormData.result || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, result: e.target.value as BenchmarkResult }))}
                >
                  {BENCHMARK_RESULT_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={editFormData.notes || ''}
                  onChange={(e) => setEditFormData((f) => ({ ...f, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'toast-error' : ''}`}>{toast}</div>}
    </div>
  );
}