import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_migration_jobs, create_migration_job, update_migration_job, delete_migration_job, list_utilities } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { MigrationJobResponse, MigrationJobCreate, MigrationJobUpdate, MigrationJobListParams, UtilityResponse, JobStatus } from '../types';
import { JOB_STATUS_OPTIONS } from '../types';

export default function MigrationJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<MigrationJobResponse[]>([]);
  const [utilities, setUtilities] = useState<UtilityResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<MigrationJobResponse | null>(null);
  const [detailItem, setDetailItem] = useState<MigrationJobResponse | null>(null);
  const [filters, setFilters] = useState<MigrationJobListParams>({
    utility_id: searchParams.get('utility_id') || undefined,
    status: (searchParams.get('status') as JobStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [createForm, setCreateForm] = useState<MigrationJobCreate>({ utility_id: '', notes: '', worker_count: 4 });
  const [editForm, setEditForm] = useState<MigrationJobUpdate>({ status: 'queued', progress_percent: 0, notes: '', error_message: '' });

  const loadData = async (params: MigrationJobListParams) => {
    setLoading(true);
    try {
      const [jobsRes, utilRes] = await Promise.all([list_migration_jobs(params), list_utilities({ page_size: 100 })]);
      setItems(jobsRes.items);
      setTotal(jobsRes.total);
      setPage(jobsRes.page);
      setTotalPages(jobsRes.total_pages);
      setUtilities(utilRes.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFilterChange = (key: keyof MigrationJobListParams, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined, page: 1 };
    setFilters(newFilters);
    const params = new URLSearchParams();
    if (newFilters.utility_id) params.set('utility_id', newFilters.utility_id);
    if (newFilters.status) params.set('status', newFilters.status);
    setSearchParams(params);
  };

  const openCreate = () => {
    setEditItem(null);
    setCreateForm({ utility_id: utilities[0]?.id || '', notes: '', worker_count: 4 });
    setModalOpen(true);
  };

  const openEdit = (item: MigrationJobResponse) => {
    setEditItem(item);
    setEditForm({ status: item.status, progress_percent: item.progress_percent, notes: item.notes || '', error_message: item.error_message || '' });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        await update_migration_job(editItem.id, editForm);
        setToast('Job updated successfully');
      } else {
        await create_migration_job(createForm);
        setToast('Job created successfully');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this job?')) return;
    try {
      await delete_migration_job(id);
      setToast('Job deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

  const getStatusPill = (status: JobStatus) => {
    const colors: Record<JobStatus, string> = { queued: 'pill-gray', running: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };

  const getProgressBar = (percent: number) => {
    const cls = percent <= 50 ? 'low' : percent < 100 ? 'mid' : 'high';
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '80px' }}><div className={`progress-fill ${cls}`} style={{ width: `${percent}%` }}></div></div>
        <span style={{ fontSize: '0.875rem' }}>{percent}%</span>
      </div>
    );
  };

  const columns: Column<MigrationJobResponse>[] = [
    { key: 'job_number', header: 'Job #' },
    { key: 'utility_name', header: 'Utility', render: (v) => v || '-' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as JobStatus) },
    { key: 'progress_percent', header: 'Progress', render: (v) => getProgressBar(v as number) },
    { key: 'worker_count', header: 'Workers' },
    { key: 'started_at', header: 'Started', render: (v) => formatDate(v as string | null) },
    { key: 'completed_at', header: 'Completed', render: (v) => formatDate(v as string | null) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon btn-sm" onClick={() => setDetailItem(row)} title="View">👁️</button>
        <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Jobs</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Job</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.utility_id || ''} onChange={e => handleFilterChange('utility_id', e.target.value)}>
          <option value="">All Utilities</option>
          {utilities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => handleFilterChange('status', e.target.value)}>
          <option value="">All Status</option>
          {JOB_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="card"><div className="card-body" style={{ color: 'var(--color-danger)' }}>Error: {error}</div></div>}
      {loading ? <div className="loading"><div className="spinner"></div>Loading...</div> : (
        <div className="card">
          <DataTable data={items} columns={columns} keyField="id" />
          {totalPages > 1 && (
            <div className="pagination" style={{ padding: '1rem 1.5rem' }}>
              <span className="pagination-info">Showing {items.length} of {total} jobs</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
              </div>
            </div>
          )}
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Job' : 'New Migration Job'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              {!editItem ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Utility *</label>
                    <select className="form-select" value={createForm.utility_id} onChange={e => setCreateForm({ ...createForm, utility_id: e.target.value })}>
                      <option value="">Select a utility</option>
                      {utilities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={createForm.notes} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Worker Count (1-16)</label>
                    <input type="number" className="form-input" min={1} max={16} value={createForm.worker_count} onChange={e => setCreateForm({ ...createForm, worker_count: parseInt(e.target.value) || 4 })} />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Status *</label>
                    <select className="form-select" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value as JobStatus })}>
                      {JOB_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Progress (0-100)</label>
                    <input type="number" className="form-input" min={0} max={100} value={editForm.progress_percent} onChange={e => setEditForm({ ...editForm, progress_percent: parseInt(e.target.value) || 0 })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Notes</label>
                    <textarea className="form-textarea" value={editForm.notes} onChange={e => setEditForm({ ...editForm, notes: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Error Message</label>
                    <textarea className="form-textarea" value={editForm.error_message} onChange={e => setEditForm({ ...editForm, error_message: e.target.value })} />
                  </div>
                </>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {detailItem && (
        <div className="modal-overlay" onClick={() => setDetailItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Job Details</h3>
              <button className="modal-close" onClick={() => setDetailItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Job Number</div><div className="detail-value">{detailItem.job_number}</div></div>
                <div className="detail-item"><div className="detail-label">Utility</div><div className="detail-value">{detailItem.utility_name || '-'}</div></div>
                <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(detailItem.status)}</div></div>
                <div className="detail-item"><div className="detail-label">Progress</div><div className="detail-value">{getProgressBar(detailItem.progress_percent)}</div></div>
                <div className="detail-item"><div className="detail-label">Workers</div><div className="detail-value">{detailItem.worker_count}</div></div>
                <div className="detail-item"><div className="detail-label">Started</div><div className="detail-value">{formatDate(detailItem.started_at)}</div></div>
                <div className="detail-item"><div className="detail-label">Completed</div><div className="detail-value">{formatDate(detailItem.completed_at)}</div></div>
                <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(detailItem.created_at)}</div></div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Notes</div><div className="detail-value">{detailItem.notes || '-'}</div></div>
                {detailItem.error_message && <div className="detail-item" style={{ gridColumn: 'span 2' }}><div className="detail-label">Error</div><div className="detail-value" style={{ color: 'var(--color-danger)' }}>{detailItem.error_message}</div></div>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDetailItem(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { openEdit(detailItem); setDetailItem(null); }}>Edit</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}