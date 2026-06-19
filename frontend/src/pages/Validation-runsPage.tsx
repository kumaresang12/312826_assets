import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import {
  list_validation_runs,
  create_validation_run,
  update_validation_run,
  delete_validation_run,
  cancel_validation_run
} from '../api-client';
import type {
  ValidationRunResponse,
  ValidationRunCreate,
  ValidationRunUpdate,
  ValidationRunListParams
} from '../types';
import { VALIDATION_RUN_STATUS_OPTIONS, VALIDATION_TYPE_OPTIONS } from '../types';

export default function ValidationRunsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<ValidationRunResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<ValidationRunListParams>({});
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<ValidationRunResponse | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [createForm, setCreateForm] = useState<ValidationRunCreate>({
    name: '',
    validation_type: 'data_reconciliation',
    description: '',
    target_components: [],
    expected_record_count: null
  });
  const [editForm, setEditForm] = useState<ValidationRunUpdate>({});

  const loadData = async (params: ValidationRunListParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_validation_runs(params);
      setItems(data.items);
      setTotalPages(data.total_pages);
      setCurrentPage(data.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };

  const handleCreate = async () => {
    setPendingAction('create');
    try {
      const payload: ValidationRunCreate = {
        ...createForm,
        target_components: createForm.target_components?.length ? createForm.target_components : undefined
      };
      await create_validation_run(payload);
      setToast({ message: 'Validation run created', type: 'success' });
      setShowCreateModal(false);
      setCreateForm({ name: '', validation_type: 'data_reconciliation', description: '', target_components: [], expected_record_count: null });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    setPendingAction('edit');
    try {
      await update_validation_run(editItem.id, editForm);
      setToast({ message: 'Validation run updated', type: 'success' });
      setShowEditModal(false);
      setEditItem(null);
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this validation run?')) return;
    setPendingAction(id);
    try {
      await delete_validation_run(id);
      setToast({ message: 'Validation run deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const handleCancel = async (id: string) => {
    setPendingAction(id);
    try {
      await cancel_validation_run(id);
      setToast({ message: 'Validation run cancelled', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setPendingAction(null);
    }
  };

  const openEditModal = (item: ValidationRunResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      target_components: item.target_components,
      expected_record_count: item.expected_record_count
    });
    setShowEditModal(true);
  };

  const columns: Column<ValidationRunResponse>[] = [
    { key: 'run_number', header: 'Run #' },
    { key: 'name', header: 'Name' },
    { key: 'validation_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'pass_rate_percent', header: 'Pass Rate', render: (v) => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'started_at', header: 'Started', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    { key: 'completed_at', header: 'Completed', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon" onClick={() => navigate(`/validation-runs/${row.id}`)} title="View">👁</button>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          {(row.status === 'pending' || row.status === 'running') && (
            <button className="btn btn-icon" onClick={() => handleCancel(row.id)} disabled={pendingAction === row.id} title="Cancel">⏹</button>
          )}
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} disabled={pendingAction === row.id} title="Delete">🗑</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validation Runs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Validation Run</button>
      </div>

      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as ValidationRunListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {VALIDATION_RUN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.validation_type || ''}
          onChange={(e) => setFilters(prev => ({ ...prev, validation_type: e.target.value as ValidationRunListParams['validation_type'] || undefined, page: 1 }))}
        >
          <option value="">All Types</option>
          {VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="empty-state">Error: {error}</div>
        ) : (
          <>
            <DataTable data={items} columns={columns} keyField="id" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" disabled={currentPage === 1} onClick={() => setFilters(prev => ({ ...prev, page: currentPage - 1 }))}>Previous</button>
                <span className="page-info">Page {currentPage} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={currentPage === totalPages} onClick={() => setFilters(prev => ({ ...prev, page: currentPage + 1 }))}>Next</button>
              </div>
            )}
          </>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Validation Run</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Validation Type</label>
                <select className="form-select" value={createForm.validation_type} onChange={(e) => setCreateForm(prev => ({ ...prev, validation_type: e.target.value as ValidationRunCreate['validation_type'] }))}>
                  {VALIDATION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Components (comma-separated)</label>
                <input type="text" className="form-input" value={createForm.target_components?.join(', ') || ''} onChange={(e) => setCreateForm(prev => ({ ...prev, target_components: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Record Count</label>
                <input type="number" className="form-input" value={createForm.expected_record_count ?? ''} onChange={(e) => setCreateForm(prev => ({ ...prev, expected_record_count: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.name || pendingAction === 'create'}>{pendingAction === 'create' ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Validation Run</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Components (comma-separated)</label>
                <input type="text" className="form-input" value={editForm.target_components?.join(', ') || ''} onChange={(e) => setEditForm(prev => ({ ...prev, target_components: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Record Count</label>
                <input type="number" className="form-input" value={editForm.expected_record_count ?? ''} onChange={(e) => setEditForm(prev => ({ ...prev, expected_record_count: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit} disabled={pendingAction === 'edit'}>{pendingAction === 'edit' ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}