import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_validation_checks, list_migration_tasks, create_validation_check, update_validation_check, delete_validation_check, execute_validation_check } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { ValidationCheckResponse, ValidationCheckCreate, ValidationCheckUpdate, ValidationCheckListParams, CheckType, CheckResult, MigrationTaskResponse } from '../types';
import { CHECK_TYPE_OPTIONS, CHECK_RESULT_OPTIONS } from '../types';
export default function ValidationChecksPage() {
  const [searchParams] = useSearchParams();
  const [checks, setChecks] = useState<ValidationCheckResponse[]>([]);
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const initialResult = searchParams.get('result') as CheckResult | null;
  const [filters, setFilters] = useState<ValidationCheckListParams>({
    search: '',
    check_type: undefined,
    result: initialResult || undefined,
    migration_task_id: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editCheck, setEditCheck] = useState<ValidationCheckResponse | null>(null);
  const [form, setForm] = useState<ValidationCheckCreate>({ name: '', check_type: 'functional', migration_task_id: '' });
  const [editForm, setEditForm] = useState<ValidationCheckUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [executing, setExecuting] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadTasks();
  }, []);
  useEffect(() => {
    loadChecks();
  }, [filters]);
  const loadTasks = async () => {
    try {
      const res = await list_migration_tasks({ page_size: 100 });
      setTasks(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadChecks = async () => {
    setLoading(true);
    try {
      const res = await list_validation_checks(filters);
      setChecks(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_validation_check(form);
      setShowModal(false);
      setForm({ name: '', check_type: 'functional', migration_task_id: '' });
      setToast('Check created');
      loadChecks();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editCheck) return;
    setSubmitting(true);
    try {
      await update_validation_check(editCheck.id, editForm);
      setEditCheck(null);
      setToast('Check updated');
      loadChecks();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this check?')) return;
    try {
      await delete_validation_check(id);
      setToast('Check deleted');
      loadChecks();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleExecute = async (id: string) => {
    setExecuting(id);
    try {
      await execute_validation_check(id);
      setToast('Check executed');
      loadChecks();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExecuting(null);
    }
  };
  const openEdit = (check: ValidationCheckResponse) => {
    setEditCheck(check);
    setEditForm({
      name: check.name,
      check_type: check.check_type,
      description: check.description,
      expected_result: check.expected_result,
      result: check.result,
      actual_result: check.actual_result,
      error_message: check.error_message
    });
  };
  const getResultPill = (result: CheckResult) => {
    const colors: Record<CheckResult, string> = { pending: 'pill-gray', passed: 'pill-green', failed: 'pill-red', warning: 'pill-yellow' };
    return <span className={`pill ${colors[result]}`}>{result}</span>;
  };
  const getTypePill = (type: CheckType) => {
    const colors: Record<CheckType, string> = { data_integrity: 'pill-purple', performance: 'pill-blue', security: 'pill-red', functional: 'pill-teal', connectivity: 'pill-orange' };
    return <span className={`pill ${colors[type]}`}>{type.replace('_', ' ')}</span>;
  };
  const columns: Column<ValidationCheckResponse>[] = [
    { key: 'name', header: 'Name', render: (_, row) => <span className="link" onClick={() => openEdit(row)}>{row.name}</span> },
    { key: 'check_type', header: 'Type', render: (_, row) => getTypePill(row.check_type) },
    { key: 'result', header: 'Result', render: (_, row) => getResultPill(row.result) },
    { key: 'migration_task_name', header: 'Task', render: (_, row) => row.migration_task_name || '-' },
    { key: 'executed_at', header: 'Executed At', render: (_, row) => row.executed_at ? new Date(row.executed_at).toLocaleString() : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => handleExecute(row.id)} disabled={executing === row.id}>
          {executing === row.id ? 'Running...' : '▶ Execute'}
        </button>
        <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )}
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
        <h1 className="page-title">Validation Checks</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Check</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Search checks..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select value={filters.check_type || ''} onChange={e => setFilters(f => ({ ...f, check_type: e.target.value as CheckType || undefined, page: 1 }))}>
            <option value="">All</option>
            {CHECK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select value={filters.result || ''} onChange={e => setFilters(f => ({ ...f, result: e.target.value as CheckResult || undefined, page: 1 }))}>
            <option value="">All</option>
            {CHECK_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Migration Task</label>
          <select value={filters.migration_task_id || ''} onChange={e => setFilters(f => ({ ...f, migration_task_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All Tasks</option>
            {tasks.map(t => <option key={t.id} value={t.id}>{t.task_number}: {t.name}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable<ValidationCheckResponse> data={checks} columns={columns} loading={loading} emptyMessage="No validation checks found." />
        {totalPages > 1 && (
          <div className="pagination">
            <div className="pagination-info">Showing {checks.length} of {total} checks</div>
            <div className="pagination-controls">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Validation Check</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Check Type</label>
                <select className="form-input" value={form.check_type} onChange={e => setForm(f => ({ ...f, check_type: e.target.value as CheckType }))}>
                  {CHECK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Migration Task</label>
                <select className="form-input" value={form.migration_task_id} onChange={e => setForm(f => ({ ...f, migration_task_id: e.target.value }))}>
                  <option value="">Select a task...</option>
                  {tasks.map(t => <option key={t.id} value={t.id}>{t.task_number}: {t.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Result</label>
                <input className="form-input" value={form.expected_result || ''} onChange={e => setForm(f => ({ ...f, expected_result: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.name || !form.migration_task_id}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editCheck && (
        <div className="modal-overlay" onClick={() => setEditCheck(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Validation Check</h2>
              <button className="modal-close" onClick={() => setEditCheck(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Check Type</label>
                <select className="form-input" value={editForm.check_type || ''} onChange={e => setEditForm(f => ({ ...f, check_type: e.target.value as CheckType }))}>
                  {CHECK_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-input" rows={3} value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Result</label>
                <input className="form-input" value={editForm.expected_result || ''} onChange={e => setEditForm(f => ({ ...f, expected_result: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Result</label>
                <select className="form-input" value={editForm.result || ''} onChange={e => setEditForm(f => ({ ...f, result: e.target.value as CheckResult }))}>
                  {CHECK_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Actual Result</label>
                <input className="form-input" value={editForm.actual_result || ''} onChange={e => setEditForm(f => ({ ...f, actual_result: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Message</label>
                <textarea className="form-input" rows={3} value={editForm.error_message || ''} onChange={e => setEditForm(f => ({ ...f, error_message: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditCheck(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}