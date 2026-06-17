import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import {
  list_validations,
  list_migrations,
  create_validation,
  update_validation,
  delete_validation,
  execute_validation
} from '../api-client';
import type {
  ValidationResponse,
  ValidationCreate,
  ValidationUpdate,
  ValidationListParams,
  MigrationResponse
} from '../types';
import { VALIDATION_TEST_TYPE_OPTIONS, VALIDATION_STATUS_OPTIONS } from '../types';

export default function ValidationsPage() {
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ValidationListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ValidationResponse | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState<ValidationCreate>({
    migration_id: '',
    table_name: '',
    test_type: 'row_count',
    oracle_value: '',
    expected_threshold: undefined
  });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = async (params: ValidationListParams = {}) => {
    setLoading(true);
    try {
      const [vals, migs] = await Promise.all([
        list_validations(params),
        list_migrations({ page_size: 100 })
      ]);
      setValidations(vals.items);
      setMigrations(migs.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const openCreate = () => {
    setEditItem(null);
    setForm({
      migration_id: '',
      table_name: '',
      test_type: 'row_count',
      oracle_value: '',
      expected_threshold: undefined
    });
    setShowModal(true);
  };

  const openEdit = (item: ValidationResponse) => {
    setEditItem(item);
    setForm({
      migration_id: item.migration_id,
      table_name: item.table_name,
      test_type: item.test_type,
      oracle_value: item.oracle_value,
      expected_threshold: item.expected_threshold
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: ValidationUpdate = {
          table_name: form.table_name,
          test_type: form.test_type,
          oracle_value: form.oracle_value,
          expected_threshold: form.expected_threshold
        };
        await update_validation(editItem.id, updateData);
        showToast('Validation updated', 'success');
      } else {
        await create_validation(form);
        showToast('Validation created', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleRun = async (id: string) => {
    setRunningId(id);
    try {
      await execute_validation(id);
      showToast('Validation executed', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setRunningId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this validation?')) return;
    try {
      await delete_validation(id);
      showToast('Validation deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'pill-gray', running: 'pill-blue', passed: 'pill-green', failed: 'pill-red'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status}</span>;
  };

  const getTestTypePill = (type: string) => {
    const colors: Record<string, string> = {
      row_count: 'pill-indigo', checksum: 'pill-purple', constraint: 'pill-cyan',
      referential_integrity: 'pill-teal', performance: 'pill-amber', functional: 'pill-pink'
    };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };

  const columns: Column<ValidationResponse>[] = [
    { key: 'table_name', header: 'Table' },
    { key: 'test_type', header: 'Test Type', render: (v) => getTestTypePill(String(v)) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(String(v)) },
    { key: 'oracle_value', header: 'Oracle', render: (v) => v || '-' },
    { key: 'postgres_value', header: 'Postgres', render: (v) => v || '-' },
    { key: 'variance_percent', header: 'Variance', render: (v) => (v !== null && v !== undefined ? `${v}%` : '-') },
    { key: 'executed_at', header: 'Executed', render: (v) => v ? new Date(String(v)).toLocaleString() : '-' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button
            className="btn btn-sm btn-primary"
            onClick={() => handleRun(row.id)}
            disabled={runningId === row.id}
          >
            {runningId === row.id ? 'Running...' : 'Run'}
          </button>
          <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
          <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Validation</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Migration</label>
          <select
            className="select"
            value={filters.migration_id || ''}
            onChange={e => setFilters(f => ({ ...f, migration_id: e.target.value || undefined }))}
          >
            <option value="">All Migrations</option>
            {migrations.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select
            className="select"
            value={filters.test_type || ''}
            onChange={e => setFilters(f => ({ ...f, test_type: e.target.value as ValidationListParams['test_type'] || undefined }))}
          >
            <option value="">All Types</option>
            {VALIDATION_TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value as ValidationListParams['status'] || undefined }))}
          >
            <option value="">All Statuses</option>
            {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <DataTable data={validations} columns={columns} keyField="id" />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Validation' : 'New Validation'}</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Migration <span className="required">*</span></label>
                  <select
                    className="select form-input"
                    value={form.migration_id}
                    onChange={e => setForm(f => ({ ...f, migration_id: e.target.value }))}
                  >
                    <option value="">Select Migration</option>
                    {migrations.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Table Name <span className="required">*</span></label>
                <input type="text" className="input form-input" value={form.table_name} onChange={e => setForm(f => ({ ...f, table_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="select form-input" value={form.test_type} onChange={e => setForm(f => ({ ...f, test_type: e.target.value as ValidationCreate['test_type'] }))}>
                  {VALIDATION_TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Oracle Value</label>
                <input type="text" className="input form-input" value={form.oracle_value || ''} onChange={e => setForm(f => ({ ...f, oracle_value: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Threshold</label>
                <input type="number" className="input form-input" min="0" value={form.expected_threshold ?? ''} onChange={e => setForm(f => ({ ...f, expected_threshold: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>{toast.message}</div>}
    </div>
  );
}