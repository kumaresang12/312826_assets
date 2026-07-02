import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_sync_jobs, create_sync_job, delete_sync_job, retry_sync_job, list_pipelines } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { JOB_TYPE_OPTIONS, JOB_STATUS_OPTIONS } from '../types';
import type { SyncJobResponse, SyncJobCreate, SyncJobListParams, PipelineResponse, JobType, JobStatus } from '../types';
export default function SyncJobsPage() {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState<SyncJobResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pipelines, setPipelines] = useState<PipelineResponse[]>([]);
  const [filters, setFilters] = useState<SyncJobListParams>({
    pipeline_id: searchParams.get('pipeline_id') || undefined,
    status: (searchParams.get('status') as JobStatus) || undefined,
    job_type: (searchParams.get('job_type') as JobType) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<SyncJobCreate>({ pipeline_id: '', job_type: 'full_sync' });
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const loadPipelines = async () => {
    try {
      const data = await list_pipelines({ page_size: 100 });
      setPipelines(data.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: SyncJobListParams) => {
    setLoading(true);
    try {
      const data = await list_sync_jobs(params);
      setJobs(data.items);
      setTotal(data.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadPipelines();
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
  const openCreate = () => {
    setForm({ pipeline_id: pipelines[0]?.id || '', job_type: 'full_sync' });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      const created = await create_sync_job(form);
      setJobs((prev) => [created, ...prev]);
      setTotal((t) => t + 1);
      setShowModal(false);
      setToast('Sync job created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this sync job?')) return;
    try {
      await delete_sync_job(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      setTotal((t) => t - 1);
      setToast('Sync job deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRetry = async (id: string) => {
    setActionLoading(id);
    try {
      const updated = await retry_sync_job(id);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      setToast('Sync job retried');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'completed': return 'pill-completed';
      case 'running': return 'pill-running';
      case 'failed': return 'pill-failed';
      default: return 'pill-pending';
    }
  };
  const columns: Column<SyncJobResponse>[] = [
    { key: 'pipeline_name', header: 'Pipeline' },
    { key: 'job_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${getStatusClass(String(v))}`}>{String(v)}</span> },
    { key: 'records_processed', header: 'Processed', render: (v) => Number(v).toLocaleString() },
    { key: 'records_failed', header: 'Failed', render: (v) => Number(v).toLocaleString() },
    { key: 'duration_seconds', header: 'Duration', render: (v) => v ? `${v}s` : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'failed' && (
            <button className="btn-icon" onClick={() => handleRetry(row.id)} disabled={actionLoading === row.id} title="Retry">
              {actionLoading === row.id ? '⏳' : '🔄'}
            </button>
          )}
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sync Jobs</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={openCreate} disabled={pipelines.length === 0}>+ Create Job</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Pipeline</label>
              <select className="filter-select" value={filters.pipeline_id || ''} onChange={(e) => setFilters({ ...filters, pipeline_id: e.target.value || undefined, page: 1 })}>
                <option value="">All</option>
                {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as JobStatus || undefined, page: 1 })}>
                <option value="">All</option>
                {JOB_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Job Type</label>
              <select className="filter-select" value={filters.job_type || ''} onChange={(e) => setFilters({ ...filters, job_type: e.target.value as JobType || undefined, page: 1 })}>
                <option value="">All</option>
                {JOB_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
          </div>
          <DataTable data={jobs} columns={columns} loading={loading} emptyMessage="No sync jobs found" />
          {total > 0 && (
            <div className="pagination">
              <span className="pagination-info">Showing {jobs.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
                <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Sync Job</span>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Pipeline</label>
                <select className="form-select" value={form.pipeline_id} onChange={(e) => setForm({ ...form, pipeline_id: e.target.value })}>
                  {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Job Type</label>
                <select className="form-select" value={form.job_type} onChange={(e) => setForm({ ...form, job_type: e.target.value as JobType })}>
                  {JOB_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !form.pipeline_id}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}