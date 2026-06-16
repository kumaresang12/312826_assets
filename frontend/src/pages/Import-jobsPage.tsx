import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import { list_import_jobs, create_import_job, get_import_job } from '../api-client';
import type { ImportJobResponse, ImportJobCreate, ImportJobListParams } from '../types';
import { IMPORT_STATUS_OPTIONS } from '../types';
function ImportJobsPage() {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState<ImportJobResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ImportJobListParams>({
    status: (searchParams.get('status') as ImportJobListParams['status']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<ImportJobResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadJobs = useCallback(async (params: ImportJobListParams) => {
    setLoading(true);
    try {
      const data = await list_import_jobs(params);
      setJobs(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadJobs(filters); }, [filters, loadJobs]);
  const handleCreateJob = async (data: ImportJobCreate) => {
    try {
      await create_import_job(data);
      showToast('Import job created successfully', 'success');
      setShowCreateModal(false);
      loadJobs(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleViewDetails = async (job: ImportJobResponse) => {
    try {
      const details = await get_import_job(job.id);
      setSelectedJob(details);
      setShowDetailModal(true);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ImportJobResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${getStatusPillClass(String(val))}`}>{formatLabel(String(val))}</span>
    },
    { key: 'total_records', header: 'Total', render: (val) => String(val) },
    {
      key: 'successful_records',
      header: 'Success',
      render: (val) => <span style={{ color: 'var(--color-success)' }}>{String(val)}</span>
    },
    {
      key: 'failed_records',
      header: 'Failed',
      render: (val) => <span style={{ color: Number(val) > 0 ? 'var(--color-danger)' : 'inherit' }}>{String(val)}</span>
    },
    { key: 'created_at', header: 'Created', render: (val) => formatDateTime(String(val)) },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, row) => (
        <button className="btn btn-secondary" onClick={() => handleViewDetails(row)}>View Details</button>
      )
    }
  ];
  return (
    <div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, status: (e.target.value || undefined) as ImportJobListParams['status'], page: 1 }))}
        >
          <option value="">All Statuses</option>
          {IMPORT_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{formatLabel(s)}</option>
          ))}
        </select>
        <button className="btn btn-secondary" onClick={() => loadJobs(filters)}>🔄 Refresh</button>
        <div style={{ flex: 1 }} />
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Import</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading-spinner"><div className="spinner" /></div>
        ) : (
          <>
            <DataTable
              data={jobs}
              columns={columns}
              emptyMessage="No import jobs yet"
              emptyIcon="📥"
            />
            <div className="pagination">
              <div className="pagination-info">Showing {jobs.length} of {total} jobs</div>
              <div className="pagination-controls">
                <button className="btn btn-secondary" disabled={page === 1} onClick={() => setFilters(prev => ({ ...prev, page: page - 1 }))}>Previous</button>
                <span style={{ padding: '10px 16px', color: 'var(--color-text-secondary)' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: page + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <ImportModal onClose={() => setShowCreateModal(false)} onSubmit={handleCreateJob} />
      )}
      {showDetailModal && selectedJob && (
        <ImportDetailModal job={selectedJob} onClose={() => { setShowDetailModal(false); setSelectedJob(null); }} />
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
interface ImportModalProps {
  onClose: () => void;
  onSubmit: (data: ImportJobCreate) => Promise<void>;
}
function ImportModal({ onClose, onSubmit }: ImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setFile(f);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setSubmitting(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      await onSubmit({
        file_name: file.name,
        file_content_base64: base64,
        skip_duplicates: skipDuplicates,
        update_existing: updateExisting
      });
      setSubmitting(false);
    };
    reader.readAsDataURL(file);
  };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">New Import</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Import File<span className="required">*</span></label>
              <label className="file-upload">
                <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileChange} style={{ display: 'none' }} />
                <div className="file-upload-icon">📁</div>
                <div className="file-upload-text">
                  <strong>Click to upload</strong> or drag and drop<br />
                  CSV or Excel files (.csv, .xlsx)
                </div>
              </label>
              {file && (
                <div className="file-selected">
                  <span className="file-selected-icon">📄</span>
                  <span className="file-selected-name">{file.name}</span>
                  <span className="file-selected-remove" onClick={() => setFile(null)}>×</span>
                </div>
              )}
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} />
                <span>Skip duplicate records</span>
              </label>
            </div>
            <div className="form-group">
              <label className="form-checkbox">
                <input type="checkbox" checked={updateExisting} onChange={(e) => setUpdateExisting(e.target.checked)} />
                <span>Update existing records</span>
              </label>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={!file || submitting}>{submitting ? 'Uploading...' : 'Start Import'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
interface ImportDetailModalProps {
  job: ImportJobResponse;
  onClose: () => void;
}
function ImportDetailModal({ job, onClose }: ImportDetailModalProps) {
  const progress = job.total_records > 0 ? (job.processed_records / job.total_records) * 100 : 0;
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Import Details</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="info-grid" style={{ marginBottom: '24px' }}>
            <div className="info-item">
              <div className="info-label">File Name</div>
              <div className="info-value">{job.file_name}</div>
            </div>
            <div className="info-item">
              <div className="info-label">Status</div>
              <div className="info-value"><span className={`pill ${getStatusPillClass(job.status)}`}>{formatLabel(job.status)}</span></div>
            </div>
            <div className="info-item">
              <div className="info-label">Created</div>
              <div className="info-value">{formatDateTime(job.created_at)}</div>
            </div>
            {job.completed_at && (
              <div className="info-item">
                <div className="info-label">Completed</div>
                <div className="info-value">{formatDateTime(job.completed_at)}</div>
              </div>
            )}
          </div>
          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>Progress</span>
              <span>{job.processed_records} / {job.total_records}</span>
            </div>
            <div style={{ height: '8px', background: 'var(--color-bg-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: 'var(--color-primary)', transition: 'width 0.3s' }} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
            <div style={{ padding: '16px', background: 'var(--color-success-muted)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-success)' }}>{job.successful_records}</div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Successful</div>
            </div>
            <div style={{ padding: '16px', background: 'var(--color-danger-muted)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-danger)' }}>{job.failed_records}</div>
              <div style={{ fontSize: '13px', color: 'var(--color-text-secondary)' }}>Failed</div>
            </div>
          </div>
          {job.error_details && job.error_details.length > 0 && (
            <div>
              <h4 style={{ marginBottom: '12px' }}>Errors ({job.error_details.length})</h4>
              <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                {job.error_details.map((err, idx) => (
                  <div key={idx} style={{ padding: '8px 12px', background: 'var(--color-danger-muted)', borderRadius: 'var(--radius-sm)', marginBottom: '8px', fontSize: '13px' }}>
                    <strong>Row {err.row}:</strong> {err.error}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'pending': return 'pill-warning';
    case 'processing': return 'pill-info';
    case 'completed': return 'pill-success';
    case 'failed': return 'pill-danger';
    default: return 'pill-gray';
  }
}
function formatLabel(str: string): string {
  return str.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
function formatDateTime(dateStr: string): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default ImportJobsPage;