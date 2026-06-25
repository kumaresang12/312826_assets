import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_executions, create_test_execution, update_test_execution, delete_test_execution, list_migrations } from '../api-client';
import type { TestExecutionResponse, TestExecutionCreate, TestExecutionUpdate, TestExecutionListParams, MigrationResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestExecutionsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TestExecutionResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestExecutionListParams>({
    result: searchParams.get('result') || '',
    test_type: '',
    migration_id: '',
    search: '',
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestExecutionResponse | null>(null);
  const [form, setForm] = useState<TestExecutionCreate>({
    migration_id: '',
    test_name: '',
    test_type: 'unit',
    result: 'passed',
    duration_ms: 0,
    executed_at: '',
    error_message: null,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TestExecutionListParams) => {
    setLoading(true);
    try {
      const res = await list_test_executions(params);
      setItems(res.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadMigrations = async () => {
    try {
      const res = await list_migrations({ page_size: 100 });
      setMigrations(res.items);
    } catch (e) {
      console.error(e);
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
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
    }, 300);
    setDebounce(t);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      migration_id: '',
      test_name: '',
      test_type: 'unit',
      result: 'passed',
      duration_ms: 0,
      executed_at: '',
      error_message: null,
    });
    setShowModal(true);
  };
  const openEditModal = (item: TestExecutionResponse) => {
    setEditItem(item);
    setForm({
      migration_id: item.migration_id,
      test_name: item.test_name,
      test_type: item.test_type,
      result: item.result,
      duration_ms: item.duration_ms,
      executed_at: item.executed_at ? item.executed_at.slice(0, 16) : '',
      error_message: item.error_message,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: TestExecutionUpdate = {
          test_name: form.test_name,
          test_type: form.test_type,
          result: form.result,
          duration_ms: form.duration_ms,
          executed_at: form.executed_at || undefined,
          error_message: form.error_message,
        };
        const updated = await update_test_execution(editItem.id, updateData);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Test execution updated');
      } else {
        const created = await create_test_execution(form);
        setItems((prev) => [created, ...prev]);
        setToast('Test execution created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test execution?')) return;
    try {
      await delete_test_execution(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Test execution deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestExecutionResponse>[] = [
    { key: 'test_name', header: 'Test Name' },
    {
      key: 'test_type',
      header: 'Type',
      render: (v) => <span className="pill">{String(v)}</span>,
    },
    {
      key: 'result',
      header: 'Result',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>,
    },
    {
      key: 'duration_ms',
      header: 'Duration',
      render: (v) => `${v}ms`,
    },
    {
      key: 'executed_at',
      header: 'Executed At',
      render: (v) => v ? new Date(String(v)).toLocaleString() : '-',
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Executions</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Test</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.migration_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, migration_id: e.target.value }))}
        >
          <option value="">All Migrations</option>
          {migrations.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.result || ''}
          onChange={(e) => setFilters((f) => ({ ...f, result: e.target.value }))}
        >
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.test_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, test_type: e.target.value }))}
        >
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} keyField="id" />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{editItem ? 'Edit Test Execution' : 'Create Test Execution'}</h2>
            <div className="form-group">
              <label className="form-label required">Migration</label>
              <select className="form-select" value={form.migration_id} onChange={(e) => setForm({ ...form, migration_id: e.target.value })} disabled={!!editItem}>
                <option value="">Select migration</option>
                {migrations.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Test Name</label>
              <input className="form-input" value={form.test_name} onChange={(e) => setForm({ ...form, test_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Test Type</label>
              <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestExecutionCreate['test_type'] })}>
                {TEST_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Result</label>
              <select className="form-select" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value as TestExecutionCreate['result'] })}>
                {TEST_RESULT_OPTIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Duration (ms)</label>
              <input type="number" className="form-input" min="0" value={form.duration_ms || 0} onChange={(e) => setForm({ ...form, duration_ms: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Executed At</label>
              <input type="datetime-local" className="form-input" value={form.executed_at || ''} onChange={(e) => setForm({ ...form, executed_at: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Error Message</label>
              <textarea className="form-textarea" value={form.error_message || ''} onChange={(e) => setForm({ ...form, error_message: e.target.value || null })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}