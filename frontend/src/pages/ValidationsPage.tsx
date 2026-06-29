import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_validations, create_validation, delete_validation, list_datasets } from '../api-client';
import type { ValidationResponse, ValidationCreateRequest, ValidationListParams, DatasetResponse } from '../types';
import { VALIDATION_TYPE_OPTIONS, VALIDATION_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ValidationsPage() {
  const [searchParams] = useSearchParams();
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [datasets, setDatasets] = useState<DatasetResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ValidationListParams>({
    dataset_id: undefined,
    validation_type: undefined,
    result: (searchParams.get('result') as ValidationListParams['result']) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<ValidationCreateRequest>({
    dataset_id: '',
    validation_type: 'schema',
    parameters: '{}',
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: ValidationListParams) => {
    setLoading(true);
    try {
      const res = await list_validations(params);
      setValidations(res.items);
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
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_validation(createForm);
      showToast('Validation triggered successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ dataset_id: '', validation_type: 'schema', parameters: '{}' });
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this validation?')) return;
    try {
      await delete_validation(id);
      showToast('Validation deleted successfully', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ValidationResponse>[] = [
    { key: 'dataset_name', header: 'Dataset' },
    { key: 'validation_type', header: 'Type' },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'score', header: 'Score', render: (v) => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'records_checked', header: 'Checked', render: (v) => Number(v).toLocaleString() },
    { key: 'executed_at', header: 'Executed', render: (v) => new Date(String(v)).toLocaleString() },
    { key: 'duration_ms', header: 'Duration', render: (v) => v !== null ? `${v}ms` : '-' },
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
          value={filters.validation_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, validation_type: e.target.value as ValidationListParams['validation_type'] || undefined, page: 1 }))}
        >
          <option value="">All Types</option>
          {VALIDATION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.result || ''}
          onChange={(e) => setFilters((f) => ({ ...f, result: e.target.value as ValidationListParams['result'] || undefined, page: 1 }))}
        >
          <option value="">All Results</option>
          {VALIDATION_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
        <div className="flex-spacer" />
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Run Validation</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <>
            <DataTable
              data={validations}
              columns={columns}
              actions={(row) => (
                <button className="btn btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              )}
            />
            {totalPages > 0 && (
              <div className="pagination">
                <div className="pagination-info">
                  Showing {validations.length} of {total} validations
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
              <h2 className="modal-title">Run Validation</h2>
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
                <label className="form-label required">Validation Type</label>
                <select className="form-select" value={createForm.validation_type} onChange={(e) => setCreateForm((f) => ({ ...f, validation_type: e.target.value as ValidationCreateRequest['validation_type'] }))}>
                  {VALIDATION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Parameters (JSON)</label>
                <textarea className="form-textarea" value={createForm.parameters} onChange={(e) => setCreateForm((f) => ({ ...f, parameters: e.target.value }))} />
                <p className="form-hint">Optional JSON parameters for the validation</p>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.dataset_id}>
                {submitting ? 'Running...' : 'Run'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}