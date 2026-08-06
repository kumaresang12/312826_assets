import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_export_batches, create_export_batch } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ExportBatchResponse, ExportBatchListParams, BatchStatus } from '../types';
import { BATCH_STATUS_OPTIONS } from '../types';
export default function ExportBatchesPage() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<ExportBatchResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [notes, setNotes] = useState('');
  const [filters, setFilters] = useState<ExportBatchListParams>({
    status: undefined,
    page: 1,
    page_size: 20
  });
  const loadData = async (params: ExportBatchListParams) => {
    setLoading(true);
    try {
      const res = await list_export_batches(params);
      setBatches(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleCreate = async () => {
    setCreating(true);
    try {
      await create_export_batch({ notes: notes || null });
      setShowCreateModal(false);
      setNotes('');
      loadData(filters);
      setToast('Export batch created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setCreating(false);
    }
  };
  const columns: Column<ExportBatchResponse>[] = [
    { key: 'batch_number', header: 'Batch #' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'record_count', header: 'Records' },
    { key: 'success_count', header: 'Success' },
    { key: 'failed_count', header: 'Failed' },
    { key: 'exported_at', header: 'Exported', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Export Batches ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Export</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: (e.target.value as BatchStatus) || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {BATCH_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div style={{ color: 'var(--error)' }}>Error: {error}</div>
        ) : batches.length === 0 ? (
          <div className="empty-state">
            <p>No export batches found</p>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Create First Export</button>
          </div>
        ) : (
          <>
            <DataTable
              data={batches}
              columns={columns}
              onRowClick={row => navigate(`/export-batches/${row.id}`)}
            />
            <div className="pagination">
              <button className="page-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="page-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Export Batch</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-input" rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes for this batch..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={creating}>
                {creating ? 'Creating...' : 'Create Export'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}