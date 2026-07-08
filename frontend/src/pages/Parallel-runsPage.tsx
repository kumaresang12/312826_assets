import { useState, useEffect } from 'react';
import { get_parallel_runs, create_parallel_run, get_services } from '../api-client';
import { PARALLEL_RUN_STATUS_OPTIONS } from '../types';
import type { ParallelRunResponse, ParallelRunRequest, ParallelRunsListParams, ServiceResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ParallelRunsPage() {
  const [runs, setRuns] = useState<ParallelRunResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filters, setFilters] = useState<ParallelRunsListParams>({});

  const [form, setForm] = useState<ParallelRunRequest>({
    service_id: '',
    name: '',
    java_endpoint: '',
    go_endpoint: '',
    test_data_size: 1000,
    timeout_seconds: 300
  });

  useEffect(() => {
    loadRuns(filters);
    loadServices();
  }, [filters]);

  const loadRuns = async (params: ParallelRunsListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_parallel_runs(params);
      setRuns(data.runs);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadServices = async () => {
    try {
      const data = await get_services();
      setServices(data.services);
    } catch (err) {
      console.error('Failed to load services:', err);
    }
  };

  const getServiceName = (serviceId: string) => {
    const service = services.find(s => s.id === serviceId);
    return service?.name || serviceId;
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRun = await create_parallel_run(form);
      setRuns([...runs, newRun]);
      setShowCreateModal(false);
      resetForm();
      setToast('Parallel run started successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      service_id: '',
      name: '',
      java_endpoint: '',
      go_endpoint: '',
      test_data_size: 1000,
      timeout_seconds: 300
    });
  };

  const columns: Column<ParallelRunResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'service_id',
      header: 'Service',
      render: (value) => getServiceName(String(value))
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value)}
        </span>
      )
    },
    {
      key: 'success_rate',
      header: 'Success Rate',
      render: (value) => value ? `${Number(value).toFixed(1)}%` : 'N/A'
    },
    {
      key: 'avg_latency_ms',
      header: 'Avg Latency',
      render: (value) => value ? `${value}ms` : 'N/A'
    },
    {
      key: 'data_consistency_score',
      header: 'Data Consistency',
      render: (value) => value ? `${Number(value).toFixed(1)}%` : 'N/A'
    },
    { key: 'created_at', header: 'Created', render: (value) => new Date(String(value)).toLocaleDateString() }
  ];

  if (loading) return <div className="loading">Loading parallel runs...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Parallel Runs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Start Run
        </button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {PARALLEL_RUN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Service</label>
          <select
            className="form-select"
            value={filters.service_id || ''}
            onChange={(e) => setFilters({ ...filters, service_id: e.target.value })}
          >
            <option value="">All</option>
            {services.map(service => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
        </div>

        <button className="btn btn-secondary" onClick={() => loadRuns(filters)}>
          Refresh
        </button>
      </div>

      <div className="card">
        <DataTable data={runs} columns={columns} />
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Start Parallel Run</h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreate} className="form">
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-select"
                  value={form.service_id}
                  onChange={(e) => setForm({ ...form, service_id: e.target.value })}
                  required
                >
                  <option value="">Select a service</option>
                  {services.map(service => (
                    <option key={service.id} value={service.id}>{service.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Java Endpoint *</label>
                <input
                  type="url"
                  className="form-input"
                  value={form.java_endpoint}
                  onChange={(e) => setForm({ ...form, java_endpoint: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Go Endpoint *</label>
                <input
                  type="url"
                  className="form-input"
                  value={form.go_endpoint}
                  onChange={(e) => setForm({ ...form, go_endpoint: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Test Data Size</label>
                <input
                  type="number"
                  className="form-input"
                  min="1"
                  value={form.test_data_size}
                  onChange={(e) => setForm({ ...form, test_data_size: Number(e.target.value) })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Timeout (seconds)</label>
                <input
                  type="number"
                  className="form-input"
                  min="30"
                  max="3600"
                  value={form.timeout_seconds}
                  onChange={(e) => setForm({ ...form, timeout_seconds: Number(e.target.value) })}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Start Run
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}