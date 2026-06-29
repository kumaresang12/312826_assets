import { useState, useEffect } from 'react';
import { list_reconciliations, create_reconciliation, delete_reconciliation, list_datasets } from '../api-client';
import type { ReconciliationResponse, ReconciliationCreateRequest, ReconciliationListParams, DatasetResponse } from '../types';
import { RECONCILIATION_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ReconciliationsPage() {
  const [reconciliations, setReconciliations] = useState<ReconciliationResponse[]>([]);
  const [datasets, setDatasets] = useState<DatasetResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ReconciliationListParams>({
    dataset_id: undefined,
    status: undefined,
    match_rate_min: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<ReconciliationCreateRequest>({
    dataset_id: '',
    sample_size: 10000,
    comparison_fields: '[]',
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: ReconciliationListParams) => {
    setLoading(true);
    try {
      const res = await list_reconciliations(params);
      setReconciliations(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const loadDatasets = async () => {
    try {
      const res = await list_datasets({ status: 'active', page_size: 100 });
      setDatasets(res.items);
    } catch (e) {
      console.error('Failed to load datasets', e);
    }
  };
  useEffect(() => {
    loadDatasets();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleMatchRateChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, match_rate_min: value ? Number(value) : undefined, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_reconciliation(createForm);
      showToast('Reconciliation job started', 'success');
      setShowCreateModal(false);
      setCreateForm({ dataset_id: '', sample_size: 10000, comparison_fields: '[]' });
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this reconciliation?')) return;
    try {
      await delete_reconciliation(id);
      showToast('Reconciliation deleted successfully', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ReconciliationResponse>[] = [
    { key: 'dataset_name', header: 'Dataset' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'match_rate', header: 'Match Rate', render: (v, row) => (
      <span className={`match-rate ${v !== null && Number(v) >= 98 ? 'good' : 'bad'}`}>
        {v !== null ? `${Number(v).toFixed(2)}%` : '-'}
        {row.meets_threshold !== null && (
          <span style={{ marginLeft: '0.5rem' }}>{row.meets_threshold ? <span className="icon-check">✓</span> : <span className="icon-x">✕</span>}</span>
        )}
      </span>
    )},
    { key: 'matched_count', header: 'Matched', render: (v) => Number(v).toLocaleString() },
    { key: 'mismatched_count', header: 'Mismatched', render: (v) => Number(v).toLocaleString() },
    { key: 'started_at', header: 'Started', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'completed_at', header: 'Completed', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
  ];
  return (
    <div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.dataset_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, dataset_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Datasets</option>
          {datasets.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as ReconciliationListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Status</option>
          {RECONCILIATION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <input
          type="number"
          className="filter-input"
          placeholder="Min match rate %"
          defaultValue={filters.match_rate_min ?? ''}
          onChange={(e) => handleMatchRateChange(e.target.value)}
          min={0}
          max={100}
          step={0.1}
        />
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
        <div className="flex-spacer" />
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Run Reconciliation</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <>
            <DataTable
              data={reconciliations}
              columns={columns}
              actions={(row) => (
                <button className="btn btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              )}
            />
            {totalPages > 0 && (
              <div className="pagination">
                <div className="pagination-info">
                  Showing {reconciliations.length} of {total} reconciliations
                </div>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
                  <span style={{ padding: '0.5rem' }}>Page {page} of {totalPages}</span>
                  <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Run Reconciliation</h2>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Dataset</label>
                <select className="form-select" value={createForm.dataset_id} onChange={(e) => setCreateForm((f) => ({ ...f, dataset_id: e.target.value }))}>
                  <option value="">Select a dataset</option>
                  {datasets.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sample Size</label>
                <input type="number" className="form-input" value={createForm.sample_size} onChange={(e) => setCreateForm((f) => ({ ...f, sample_size: Number(e.target.value) }))} min={100} max={1000000} />
                <p className="form-hint">Number of records to sample (100 - 1,000,000)</p>
              </div>
              <div className="form-group">
                <label className="form-label">Comparison Fields (JSON)</label>
                <textarea className="form-textarea" value={createForm.comparison_fields} onChange={(e) => setCreateForm((f) => ({ ...f, comparison_fields: e.target.value }))} />
                <p className="form-hint">JSON array of field names to compare, e.g. ["field1", "field2"]</p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.dataset_id}>
                {submitting ? 'Starting...' : 'Start'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}