import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_upload_batches, create_upload_batch, delete_upload_batch } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { UploadBatchResponse, UploadBatchListParams } from '../types';
import { UPLOAD_BATCH_STATUS_OPTIONS } from '../types';
export default function UploadBatchesPage() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<UploadBatchResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<UploadBatchListParams>({});
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadedBy, setUploadedBy] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const loadBatches = async (params: UploadBatchListParams) => {
    setLoading(true);
    try {
      const res = await list_upload_batches({ ...params, page });
      setBatches(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadBatches(filters);
  }, [filters, page]);
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this upload batch?')) return;
    try {
      await delete_upload_batch(id);
      setBatches(batches.filter(b => b.id !== id));
      setToast('Upload batch deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    try {
      await create_upload_batch(uploadFile, uploadedBy || undefined);
      setShowUploadModal(false);
      setUploadFile(null);
      setUploadedBy('');
      setToast('File uploaded successfully');
      loadBatches(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUploading(false);
    }
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      setUploadFile(file);
    }
  };
  const statusPillClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'pill pill-pending';
      case 'PROCESSING': return 'pill pill-processing';
      case 'COMPLETED': return 'pill pill-completed';
      case 'FAILED': return 'pill pill-failed';
      default: return 'pill';
    }
  };
  const columns: Column<UploadBatchResponse>[] = [
    { key: 'filename', header: 'Filename' },
    { key: 'status', header: 'Status', render: v => <span className={statusPillClass(String(v))}>{String(v)}</span> },
    { key: 'total_records', header: 'Total Records' },
    { key: 'valid_records', header: 'Valid' },
    { key: 'invalid_records', header: 'Invalid' },
    { key: 'uploaded_by', header: 'Uploaded By' },
    { key: 'created_at', header: 'Created At', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upload Batches</h1>
        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>Upload CSV</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="filter-select"
            value={filters.status ?? ''}
            onChange={e => setFilters({ ...filters, status: e.target.value as UploadBatchListParams['status'] || undefined })}
          >
            <option value="">All</option>
            {UPLOAD_BATCH_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Uploaded By</label>
          <input
            type="text"
            className="filter-input"
            value={filters.uploaded_by ?? ''}
            onChange={e => setFilters({ ...filters, uploaded_by: e.target.value || undefined })}
            placeholder="Search uploader..."
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.from_date ?? ''}
            onChange={e => setFilters({ ...filters, from_date: e.target.value || undefined })}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.to_date ?? ''}
            onChange={e => setFilters({ ...filters, to_date: e.target.value || undefined })}
          />
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="loading">Loading...</div>
          ) : (
            <>
              <DataTable
                data={batches}
                columns={columns}
                onRowClick={row => navigate(`/uploads/${row.id}`)}
                actions={row => (
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                )}
              />
              <div className="pagination">
                <div className="pagination-info">Showing {batches.length} of {total}</div>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload CSV</h2>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div
                className={`dropzone ${dragOver ? 'dragover' : ''}`}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-input')?.click()}
              >
                {uploadFile ? (
                  <div className="dropzone-file">📄 {uploadFile.name}</div>
                ) : (
                  <>
                    <div className="dropzone-text">Drop CSV file here or click to browse</div>
                    <div className="dropzone-hint">Only .csv files accepted</div>
                  </>
                )}
                <input
                  id="file-input"
                  type="file"
                  accept=".csv"
                  style={{ display: 'none' }}
                  onChange={e => setUploadFile(e.target.files?.[0] || null)}
                />
              </div>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label">Uploaded By</label>
                <input
                  type="text"
                  className="form-input"
                  value={uploadedBy}
                  onChange={e => setUploadedBy(e.target.value)}
                  placeholder="Your name"
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={!uploadFile || uploading}>
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}