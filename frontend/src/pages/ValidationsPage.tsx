import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_validations, create_validation, delete_validation, list_modules } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ValidationResponse, ValidationCreate, ValidationListParams, ValidationStatus, ModuleResponse } from '../types';
import { VALIDATION_STATUS_OPTIONS } from '../types';

export default function ValidationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [validations, setValidations] = useState<ValidationResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ValidationListParams>({
    module_id: searchParams.get('module_id') || undefined,
    status: (searchParams.get('status') as ValidationStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<ValidationCreate>({ module_id: '', test_input: '' });

  const loadValidations = async (params: ValidationListParams) => {
    setLoading(true);
    try {
      const data = await list_validations(params);
      setValidations(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadModules = async () => {
    try {
      const data = await list_modules({ page_size: 100 });
      setModules(data.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  useEffect(() => {
    loadValidations(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    try {
      await create_validation(createForm);
      setShowCreateModal(false);
      setCreateForm({ module_id: '', test_input: '' });
      setToast('Validation started successfully');
      loadValidations(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this validation?')) return;
    try {
      await delete_validation(id);
      setToast('Validation deleted successfully');
      loadValidations(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<ValidationResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'execution_time_ms', header: 'Time (ms)' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Validations</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Run Validation</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.module_id || ''}
          onChange={e => setFilters(f => ({ ...f, module_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ValidationStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {VALIDATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="loading">Loading validations...</div> : (
        <div className="card">
          <DataTable
            data={validations}
            columns={columns}
            onRowClick={row => navigate(`/validations/${row.id}`)}
            actions={row => (
              <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            )}
          />
          {total > filters.page_size! && (
            <div className="pagination">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: f.page! - 1 }))}>Previous</button>
              <span>Page {filters.page} of {Math.ceil(total / filters.page_size!)}</span>
              <button className="btn btn-secondary" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters(f => ({ ...f, page: f.page! + 1 }))}>Next</button>
            </div>
          )}
        </div>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Run Validation</h2>
              <button className="btn-icon" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="form-group">
              <label className="form-label">Module *</label>
              <select className="form-select" value={createForm.module_id} onChange={e => setCreateForm(f => ({ ...f, module_id: e.target.value }))}>
                <option value="">Select module...</option>
                {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Test Input *</label>
              <textarea className="form-textarea" value={createForm.test_input} onChange={e => setCreateForm(f => ({ ...f, test_input: e.target.value }))} placeholder="Enter test input data..." />
            </div>
            <div className="form-group">
              <label className="form-label">Notes</label>
              <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!createForm.module_id || !createForm.test_input}>Run</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}