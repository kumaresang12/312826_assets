import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_datasets, create_dataset, update_dataset, delete_dataset } from '../api-client';
import type { DatasetResponse, DatasetCreateRequest, DatasetUpdateRequest, DatasetListParams } from '../types';
import { DATA_SOURCE_OPTIONS, DATASET_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DatasetsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [datasets, setDatasets] = useState<DatasetResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<DatasetListParams>({
    search: '',
    status: (searchParams.get('status') as DatasetListParams['status']) || undefined,
    data_source: undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingDataset, setEditingDataset] = useState<DatasetResponse | null>(null);
  const [createForm, setCreateForm] = useState<DatasetCreateRequest>({
    name: '',
    description: '',
    data_source: 'php_legacy',
    schema_definition: '{}',
    freshness_threshold_minutes: 5,
    enable_temporal_tracking: true,
    enable_immutable_layers: true,
  });
  const [editForm, setEditForm] = useState<DatasetUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DatasetListParams) => {
    setLoading(true);
    try {
      const res = await list_datasets(params);
      setDatasets(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_dataset(createForm);
      showToast('Dataset created successfully', 'success');
      setShowCreateModal(false);
      setCreateForm({ name: '', description: '', data_source: 'php_legacy', schema_definition: '{}', freshness_threshold_minutes: 5, enable_temporal_tracking: true, enable_immutable_layers: true });
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!editingDataset) return;
    setSubmitting(true);
    try {
      await update_dataset(editingDataset.id, editForm);
      showToast('Dataset updated successfully', 'success');
      setShowEditModal(false);
      setEditingDataset(null);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this dataset?')) return;
    try {
      await delete_dataset(id);
      showToast('Dataset deleted successfully', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const openEditModal = (dataset: DatasetResponse) => {
    setEditingDataset(dataset);
    setEditForm({
      name: dataset.name,
      description: dataset.description || '',
      status: dataset.status,
      freshness_threshold_minutes: dataset.freshness_threshold_minutes,
      enable_temporal_tracking: dataset.enable_temporal_tracking,
      enable_immutable_layers: dataset.enable_immutable_layers,
    });
    setShowEditModal(true);
  };
  const columns: Column<DatasetResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'data_source', header: 'Data Source', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'record_count', header: 'Records', render: (v) => Number(v).toLocaleString() },
    { key: 'last_sync_at', header: 'Last Sync', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search datasets..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as DatasetListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Status</option>
          {DATASET_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.data_source || ''}
          onChange={(e) => setFilters((f) => ({ ...f, data_source: e.target.value as DatasetListParams['data_source'] || undefined, page: 1 }))}
        >
          <option value="">All Sources</option>
          {DATA_SOURCE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex-spacer" />
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Dataset</button>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : (
          <>
            <DataTable
              data={datasets}
              columns={columns}
              onRowClick={(row) => navigate(`/datasets/${row.id}`)}
              actions={(row) => (
                <>
                  <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                  <button className="btn btn-icon danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </>
              )}
            />
            {totalPages > 0 && (
              <div className="pagination">
                <div className="pagination-info">
                  Showing {datasets.length} of {total} datasets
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
              <h2 className="modal-title">Create Dataset</h2>
              <button className="btn btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={createForm.name} onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Data Source</label>
                <select className="form-select" value={createForm.data_source} onChange={(e) => setCreateForm((f) => ({ ...f, data_source: e.target.value as DatasetCreateRequest['data_source'] }))}>
                  {DATA_SOURCE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Schema Definition (JSON)</label>
                <textarea className="form-textarea" value={createForm.schema_definition} onChange={(e) => setCreateForm((f) => ({ ...f, schema_definition: e.target.value }))} />
                <p className="form-hint">Enter a valid JSON schema definition</p>
              </div>
              <div className="form-group">
                <label className="form-label">Freshness Threshold (minutes)</label>
                <input type="number" className="form-input" value={createForm.freshness_threshold_minutes} onChange={(e) => setCreateForm((f) => ({ ...f, freshness_threshold_minutes: Number(e.target.value) }))} min={1} max={1440} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={createForm.enable_temporal_tracking} onChange={(e) => setCreateForm((f) => ({ ...f, enable_temporal_tracking: e.target.checked }))} />
                  Enable Temporal Tracking
                </label>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={createForm.enable_immutable_layers} onChange={(e) => setCreateForm((f) => ({ ...f, enable_immutable_layers: e.target.checked }))} />
                  Enable Immutable Layers
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.name}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingDataset && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Dataset</h2>
              <button className="btn btn-icon" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as DatasetUpdateRequest['status'] }))}>
                  {DATASET_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Freshness Threshold (minutes)</label>
                <input type="number" className="form-input" value={editForm.freshness_threshold_minutes || ''} onChange={(e) => setEditForm((f) => ({ ...f, freshness_threshold_minutes: Number(e.target.value) }))} min={1} max={1440} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.enable_temporal_tracking ?? true} onChange={(e) => setEditForm((f) => ({ ...f, enable_temporal_tracking: e.target.checked }))} />
                  Enable Temporal Tracking
                </label>
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.enable_immutable_layers ?? true} onChange={(e) => setEditForm((f) => ({ ...f, enable_immutable_layers: e.target.checked }))} />
                  Enable Immutable Layers
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}