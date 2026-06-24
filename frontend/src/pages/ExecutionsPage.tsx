import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_executions, create_execution, cancel_execution, list_bundles } from '../api-client';
import { EXECUTION_STATUS_OPTIONS, EXECUTION_TYPE_OPTIONS } from '../types';
import type { ExecutionResponse, ExecutionCreate, ExecutionListParams, ExecutionStatus, ExecutionType, BundleResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';

function getStatusPill(s: ExecutionStatus) {
  const cls = s === 'queued' ? 'pill-gray' : s === 'running' ? 'pill-blue' : s === 'passed' ? 'pill-green' : s === 'failed' ? 'pill-red' : 'pill-yellow';
  return <span className={`pill ${cls}`}>{s}</span>;
}

function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—';
  if (seconds < 60) return `${seconds}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export default function ExecutionsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [executions, setExecutions] = useState<ExecutionResponse[]>([]);
  const [bundles, setBundles] = useState<BundleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExecutionListParams>({
    bundle_id: searchParams.get('bundle_id') || undefined,
    status: (searchParams.get('status') as ExecutionStatus) || undefined,
    execution_type: (searchParams.get('execution_type') as ExecutionType) || undefined
  });
  const [form, setForm] = useState<ExecutionCreate>({
    bundle_id: '',
    execution_type: 'full_migration',
    canary_percentage: 5,
    notes: ''
  });

  const loadExecutions = async (params: ExecutionListParams) => {
    setLoading(true);
    try {
      const data = await list_executions(params);
      setExecutions(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadBundles = async () => {
    try {
      const data = await list_bundles({ page_size: 100 });
      setBundles(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadBundles();
  }, []);

  useEffect(() => {
    loadExecutions(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ExecutionListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined };
    setFilters(newFilters);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) params.set(k, String(v));
    });
    setSearchParams(params);
  };

  const openCreate = (bundleId?: string) => {
    setForm({
      bundle_id: bundleId || '',
      execution_type: 'full_migration',
      canary_percentage: 5,
      notes: ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_execution(form);
      setToast('Execution started successfully');
      setShowModal(false);
      loadExecutions(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCancel = async (id: string | number) => {
    if (!window.confirm('Are you sure you want to cancel this execution?')) return;
    setCancelling(String(id));
    try {
      await cancel_execution(String(id));
      setToast('Execution cancelled');
      loadExecutions(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCancelling(null);
    }
  };

  const columns: Column<ExecutionResponse>[] = [
    { key: 'execution_number', header: 'Execution #' },
    { key: 'bundle_name', header: 'Bundle' },
    { key: 'execution_type', header: 'Type', render: (v) => <span>{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as ExecutionStatus) },
    { key: 'canary_percentage', header: 'Canary %', render: (v) => `${v}%` },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(String(v)).toLocaleString() : '—' },
    { key: 'duration_seconds', header: 'Duration', render: (v) => formatDuration(v as number | null) }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Executions</h1>
        <button className="btn btn-primary" onClick={() => openCreate()}>+ New Execution</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Bundle</label>
          <select
            className="filter-select"
            value={filters.bundle_id || ''}
            onChange={e => handleFilterChange('bundle_id', e.target.value)}
          >
            <option value="">All Bundles</option>
            {bundles.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status || ''}
            onChange={e => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {EXECUTION_STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select
            className="filter-select"
            value={filters.execution_type || ''}
            onChange={e => handleFilterChange('execution_type', e.target.value)}
          >
            <option value="">All Types</option>
            {EXECUTION_TYPE_OPTIONS.map(t => (
              <option key={t} value={t}>{t.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading executions...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <DataTable
            data={executions}
            columns={columns}
            emptyMessage="No executions found. Start your first execution to get started."
            actions={(exec) => (
              <>
                <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => navigate(`/executions/${exec.id}`)}>View</button>
                {(exec.status === 'queued' || exec.status === 'running') && (
                  <button
                    className="btn btn-danger"
                    style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                    onClick={() => handleCancel(exec.id)}
                    disabled={cancelling === String(exec.id)}
                  >
                    {cancelling === String(exec.id) ? 'Cancelling...' : 'Cancel'}
                  </button>
                )}
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Start New Execution</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Bundle</label>
                  <select
                    className="form-select"
                    value={form.bundle_id}
                    onChange={e => setForm({ ...form, bundle_id: e.target.value })}
                    required
                  >
                    <option value="">Select a bundle</option>
                    {bundles.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Execution Type</label>
                  <select
                    className="form-select"
                    value={form.execution_type}
                    onChange={e => setForm({ ...form, execution_type: e.target.value as ExecutionType })}
                    required
                  >
                    {EXECUTION_TYPE_OPTIONS.map(t => (
                      <option key={t} value={t}>{t.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Canary Percentage: {form.canary_percentage}%</label>
                  <input
                    type="range"
                    className="range-input"
                    value={form.canary_percentage}
                    onChange={e => setForm({ ...form, canary_percentage: Number(e.target.value) })}
                    min={0}
                    max={100}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                    maxLength={500}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Start Execution</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}