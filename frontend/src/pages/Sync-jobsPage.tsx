import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_sync_jobs, create_sync_job, update_sync_job, delete_sync_job, trigger_sync_job } from '../api-client';
import { SOURCE_SYSTEM_OPTIONS, JOB_TYPE_OPTIONS, SYNC_JOB_STATUS_OPTIONS, SYNC_JOB_UPDATE_STATUS_OPTIONS } from '../types';
import type { SyncJob, SyncJobCreate, SyncJobUpdate, SyncJobListParams, SourceSystem, JobType, SyncJobStatus, SyncJobUpdateStatus } from '../types';
export default function SyncJobsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState<SyncJob[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<SyncJobListParams>({
    source_system: (searchParams.get('source_system') as SourceSystem) || undefined,
    job_type: (searchParams.get('job_type') as JobType) || undefined,
    status: (searchParams.get('status') as SyncJobStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingJob, setEditingJob] = useState<SyncJob | null>(null);
  const [createForm, setCreateForm] = useState<SyncJobCreate>({ name: '', source_system: 'SAP_ERP', job_type: 'CATALOG', schedule_cron: '' });
  const [editForm, setEditForm] = useState<SyncJobUpdate>({});
  const [actionPending, setActionPending] = useState<string | null>(null);
  const loadJobs = async () => {
    setLoading(true);
    try {
      const res = await list_sync_jobs(filters);
      setJobs(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadJobs(); }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleCreate = async () => {
    try {
      await create_sync_job({ ...createForm, schedule_cron: createForm.schedule_cron || null });
      showToast('Sync job created', 'success');
      setShowCreateModal(false);
      setCreateForm({ name: '', source_system: 'SAP_ERP', job_type: 'CATALOG', schedule_cron: '' });
      loadJobs();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleEdit = async () => {
    if (!editingJob) return;
    try {
      await update_sync_job(editingJob.id, editForm);
      showToast('Sync job updated', 'success');
      setShowEditModal(false);
      setEditingJob(null);
      loadJobs();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleDelete = async (job: SyncJob) => {
    if (!window.confirm(`Delete sync job "${job.name}"?`)) return;
    setActionPending(job.id);
    try {
      await delete_sync_job(job.id);
      showToast('Sync job deleted', 'success');
      loadJobs();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(null);
    }
  };
  const handleTrigger = async (job: SyncJob) => {
    if (!window.confirm(`Trigger sync job "${job.name}"?`)) return;
    setActionPending(job.id);
    try {
      await trigger_sync_job(job.id);
      showToast('Sync job triggered', 'success');
      loadJobs();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setActionPending(null);
    }
  };
  const openEditModal = (job: SyncJob) => {
    setEditingJob(job);
    setEditForm({ name: job.name, schedule_cron: job.schedule_cron || '', status: job.status === 'PENDING' ? 'PENDING' : undefined });
    setShowEditModal(true);
  };
  const getStatusPill = (status: SyncJobStatus) => {
    const map: Record<SyncJobStatus, string> = { PENDING: 'pill-gray', RUNNING: 'pill-blue', COMPLETED: 'pill-green', FAILED: 'pill-red', CANCELLED: 'pill-orange' };
    return <span className={`pill ${map[status]}`}>{status}</span>;
  };
  const getSourcePill = (source: SourceSystem) => {
    const map: Record<SourceSystem, string> = { SAP_ERP: 'pill-blue', WMS: 'pill-green', PIM: 'pill-purple', SUPPLIER_PORTAL: 'pill-orange', MARKETPLACE: 'pill-teal' };
    return <span className={`pill ${map[source]}`}>{source.replace('_', ' ')}</span>;
  };
  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString();
  };
  const columns: Column<SyncJob>[] = [
    { key: 'job_number', header: 'Job #' },
    { key: 'name', header: 'Name' },
    { key: 'source_system', header: 'Source', render: (v) => getSourcePill(v as SourceSystem) },
    { key: 'job_type', header: 'Type', render: (v) => <span className="pill pill-gray">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as SyncJobStatus) },
    { key: 'last_run_at', header: 'Last Run', render: (v) => formatDate(v as string | null) },
    { key: 'records_processed', header: 'Processed' },
    { key: 'records_failed', header: 'Failed', render: (v) => <span style={{ color: Number(v) > 0 ? 'var(--danger)' : 'inherit' }}>{String(v)}</span> },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Sync Jobs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Sync Job</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Source System</label>
          <select className="filter-select" value={filters.source_system || ''} onChange={(e) => setFilters({ ...filters, source_system: (e.target.value as SourceSystem) || undefined, page: 1 })}>
            <option value="">All</option>
            {SOURCE_SYSTEM_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Job Type</label>
          <select className="filter-select" value={filters.job_type || ''} onChange={(e) => setFilters({ ...filters, job_type: (e.target.value as JobType) || undefined, page: 1 })}>
            <option value="">All</option>
            {JOB_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as SyncJobStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {SYNC_JOB_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<SyncJob>
          data={jobs}
          columns={columns}
          loading={loading}
          onRowClick={(job) => navigate(`/sync-jobs/${job.id}`)}
          actions={(job) => (
            <>
              <button className="icon-btn primary" onClick={() => handleTrigger(job)} disabled={actionPending === job.id} title="Trigger">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </button>
              <button className="icon-btn" onClick={() => openEditModal(job)} title="Edit">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              </button>
              <button className="icon-btn danger" onClick={() => handleDelete(job)} disabled={actionPending === job.id} title="Delete">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </>
          )}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {jobs.length} of {total} jobs</span>
            <div className="pagination-buttons">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Sync Job</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source System <span className="required">*</span></label>
                <select className="form-select" value={createForm.source_system} onChange={(e) => setCreateForm({ ...createForm, source_system: e.target.value as SourceSystem })}>
                  {SOURCE_SYSTEM_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Job Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.job_type} onChange={(e) => setCreateForm({ ...createForm, job_type: e.target.value as JobType })}>
                  {JOB_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Schedule (Cron)</label>
                <input className="form-input" value={createForm.schedule_cron || ''} onChange={(e) => setCreateForm({ ...createForm, schedule_cron: e.target.value })} placeholder="0 0 * * *" />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingJob && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Sync Job</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Schedule (Cron)</label>
                <input className="form-input" value={editForm.schedule_cron || ''} onChange={(e) => setEditForm({ ...editForm, schedule_cron: e.target.value })} placeholder="0 0 * * *" />
              </div>
              {editingJob.status === 'PENDING' && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: (e.target.value as SyncJobUpdateStatus) || undefined })}>
                    {SYNC_JOB_UPDATE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}