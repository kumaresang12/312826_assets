import { useState, useEffect } from 'react';
import { list_validations, list_migrations, create_validation, update_validation, delete_validation, run_validation } from '../api-client';
import type { ValidationResponse, ValidationCreate, ValidationUpdate, ValidationListParams, MigrationResponse, ValidationType, ValidationStatus } from '../types';
import { VALIDATION_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getValidationStatusPill(status: ValidationStatus) {
  const colors: Record<ValidationStatus, string> = {
    pending: 'pill-gray',
    running: 'pill-blue',
    passed: 'pill-green',
    failed: 'pill-red',
  };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
}
export default function ValidationsPage() {
  const [items, setItems] = useState<ValidationResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ValidationListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ValidationResponse | null>(null);
  const [createForm, setCreateForm] = useState<ValidationCreate>({ migration_id: '', validation_type: 'row_count', table_name: '' });
  const [editForm, setEditForm] = useState<ValidationUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const loadMigrations = async () => {
    try {
      const res = await list_migrations({ page_size: 100 });
      setMigrations(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: ValidationListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_validations(params);
      setItems(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadMigrations();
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
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const newItem = await create_validation(createForm);
      setItems((prev) => [newItem, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ migration_id: '', validation_type: 'row_count', table_name: '' });
      setToast('Validation created successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = async () => {
    if (!selectedItem) return;
    setSubmitting(true);
    try {
      const updated = await update_validation(selectedItem.id, editForm);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setShowEditModal(false);
      setSelectedItem(null);
      setToast('Validation updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: ValidationResponse) => {
    if (!window.confirm(`Delete validation for "${item.table_name}"?`)) return;
    try {
      await delete_validation(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Validation deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRun = async (item: ValidationResponse) => {
    setRunningId(item.id);
    try {
      const updated = await run_validation(item.id);
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setToast('Validation executed successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setRunningId(null);
    }
  };
  const openEditModal = (item: ValidationResponse) => {
    setSelectedItem(item);
    setEditForm({
      validation_type: item.validation_type,
      table_name: item.table_name,
      description: item.description || '',
      status: item.status,
      source_value: item.source_value || '',
      target_value: item.target_value || '',
      threshold_percentage: item.threshold_percentage ?? undefined,
    });
    setShowEditModal(true);
  };
  const columns: Column<ValidationResponse>[] = [
    { key: 'table_name', header: 'Table' },
    { key: 'validation_type', header: 'Type', render: (val) => <span className="pill pill-gray">{(val as string).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (val) => getValidationStatusPill(val as ValidationStatus) },
    { key: 'source_value', header: 'Source', render: (val) => val || '-' },
    { key: 'target_value', header: 'Target', render: (val) => val || '-' },
    { key: 'variance_percentage', header: 'Variance', render: (val) => val !== null ? `${val}%` : '-' },
    { key: 'executed_at', header: 'Executed', render: (val) => val ? new Date(val as string).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-sm btn-primary" onClick={() => handleRun(row)} disabled={runningId === row.id}>
            {runningId === row.id ? 'Running...' : 'Run'}
          </button>
          <button className="btn btn-icon btn-sm" onClick={() => openEditModal(row)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Data Validations</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Validation</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Migration</label>
          <select className="select" value={filters.migration_id || ''} onChange={(e) => setFilters({ ...filters, migration_id: e.target.value || undefined })}>
            <option value="">All</option>
            {migrations.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Validation Type</label>
          <select className="select" value={filters.validation_type || ''} onChange={(e) => setFilters({ ...filters, validation_type: e.target.value || undefined })}>
            <option value="">All</option>
            {VALIDATION_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{t.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
            <option value="">All</option>
            {VALIDATION_STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : error ? (
          <div className="card-body"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>
        ) : (
          <DataTable data={items} columns={columns} />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Validation</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Migration <span className="required">*</span></label>
                <select className="form-select" value={createForm.migration_id} onChange={(e) => setCreateForm({ ...createForm, migration_id: e.target.value })}>
                  <option value="">Select migration</option>
                  {migrations.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Validation Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.validation_type} onChange={(e) => setCreateForm({ ...createForm, validation_type: e.target.value as ValidationType })}>
                  {VALIDATION_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Table Name <span className="required">*</span></label>
                <input className="form-input" value={createForm.table_name} onChange={(e) => setCreateForm({ ...createForm, table_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={createForm.description || ''} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Value</label>
                <input className="form-input" value={createForm.source_value || ''} onChange={(e) => setCreateForm({ ...createForm, source_value: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Threshold %</label>
                <input className="form-input" type="number" min="0" max="100" step="0.01" value={createForm.threshold_percentage ?? ''} onChange={(e) => setCreateForm({ ...createForm, threshold_percentage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.migration_id || !createForm.table_name}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && selectedItem && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Validation</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Validation Type</label>
                <select className="form-select" value={editForm.validation_type || ''} onChange={(e) => setEditForm({ ...editForm, validation_type: e.target.value as ValidationType })}>
                  {VALIDATION_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Table Name</label>
                <input className="form-input" value={editForm.table_name || ''} onChange={(e) => setEditForm({ ...editForm, table_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ValidationStatus })}>
                  {VALIDATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Value</label>
                <input className="form-input" value={editForm.source_value || ''} onChange={(e) => setEditForm({ ...editForm, source_value: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Value</label>
                <input className="form-input" value={editForm.target_value || ''} onChange={(e) => setEditForm({ ...editForm, target_value: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Threshold %</label>
                <input className="form-input" type="number" min="0" max="100" step="0.01" value={editForm.threshold_percentage ?? ''} onChange={(e) => setEditForm({ ...editForm, threshold_percentage: e.target.value ? Number(e.target.value) : undefined })} />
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}