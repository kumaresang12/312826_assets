import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_benchmarks, create_benchmark, delete_benchmark, list_services } from '../api-client';
import type { BenchmarkResponse, BenchmarkCreate, BenchmarkListParams, ServiceResponse } from '../types';

export default function BenchmarksPage() {
  const [benchmarks, setBenchmarks] = useState<BenchmarkResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<BenchmarkListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<BenchmarkCreate>({
    service_id: '',
    p99_latency_ms: 0,
    p95_latency_ms: 0,
    p50_latency_ms: 0,
    requests_per_second: 0,
    error_rate: 0
  });
  const [saving, setSaving] = useState(false);

  const loadData = async (params: BenchmarkListParams) => {
    setLoading(true);
    try {
      const res = await list_benchmarks(params);
      setBenchmarks(res.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      const res = await list_services({ page_size: 100 });
      setServices(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleServiceFilter = (value: string) => {
    setFilters(prev => ({ ...prev, service_id: value || undefined }));
  };

  const handlePassedFilter = (value: string) => {
    let passed: boolean | undefined;
    if (value === 'true') passed = true;
    else if (value === 'false') passed = false;
    setFilters(prev => ({ ...prev, passed }));
  };

  const handleCreate = async () => {
    if (!createForm.service_id) return;
    setSaving(true);
    try {
      await create_benchmark(createForm);
      setShowCreate(false);
      setCreateForm({
        service_id: '',
        p99_latency_ms: 0,
        p95_latency_ms: 0,
        p50_latency_ms: 0,
        requests_per_second: 0,
        error_rate: 0
      });
      setToast('Benchmark created');
      loadData(filters);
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
      setToast('Benchmark deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<BenchmarkResponse>[] = [
    { key: 'service_name', header: 'Service' },
    { key: 'p99_latency_ms', header: 'P99 Latency', render: (val) => `${Number(val).toFixed(1)} ms` },
    { key: 'p95_latency_ms', header: 'P95 Latency', render: (val) => `${Number(val).toFixed(1)} ms` },
    { key: 'requests_per_second', header: 'RPS' },
    { key: 'error_rate', header: 'Error Rate', render: (val) => `${Number(val).toFixed(2)}%` },
    {
      key: 'passed',
      header: 'Passed',
      render: (val) => <span className={`pill ${val ? 'pill-green' : 'pill-red'}`}>{val ? 'Yes' : 'No'}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (val) => new Date(val as string).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Benchmarks</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Benchmark</button>
      </div>
      <div className="filters">
        <select className="filter-select" onChange={e => handleServiceFilter(e.target.value)}>
          <option value="">All Services</option>
          {services.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select className="filter-select" onChange={e => handlePassedFilter(e.target.value)}>
          <option value="">All Results</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : (
          <DataTable<BenchmarkResponse> data={benchmarks} columns={columns} />
        )}
      </div>

      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Benchmark</span>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Service</label>
                <select
                  className="form-select"
                  value={createForm.service_id}
                  onChange={e => setCreateForm({ ...createForm, service_id: e.target.value })}
                >
                  <option value="">Select a service</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">P99 Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.p99_latency_ms}
                  onChange={e => setCreateForm({ ...createForm, p99_latency_ms: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">P95 Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.p95_latency_ms}
                  onChange={e => setCreateForm({ ...createForm, p95_latency_ms: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">P50 Latency (ms)</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.p50_latency_ms}
                  onChange={e => setCreateForm({ ...createForm, p50_latency_ms: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Requests per Second</label>
                <input
                  type="number"
                  className="form-input"
                  value={createForm.requests_per_second}
                  onChange={e => setCreateForm({ ...createForm, requests_per_second: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Error Rate (%)</label>
                <input
                  type="number"
                  step="0.01"
                  className="form-input"
                  value={createForm.error_rate}
                  onChange={e => setCreateForm({ ...createForm, error_rate: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={createForm.notes || ''}
                  onChange={e => setCreateForm({ ...createForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving}>
                {saving ? 'Saving...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}