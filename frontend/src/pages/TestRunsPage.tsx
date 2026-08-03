import { useState, useEffect } from 'react';
import { list_test_runs, create_test_run, delete_test_run, list_components } from '../api-client';
import type { TestRun, TestRunCreate, TestRunListParams, Component } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function TestRunsPage() {
  const [items, setItems] = useState<TestRun[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestRunListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TestRunCreate>({
    component_id: '',
    test_type: 'unit',
    result: 'passed',
    tests_passed: 0,
    tests_failed: 0,
    tests_skipped: 0,
    executed_at: new Date().toISOString().slice(0, 16),
  });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: TestRunListParams) => {
    setLoading(true);
    try {
      const [runsRes, compsRes] = await Promise.all([
        list_test_runs({ ...params, page, page_size: pageSize }),
        list_components({ page_size: 100 }),
      ]);
      setItems(runsRes.items);
      setTotal(runsRes.total);
      setComponents(compsRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof TestRunListParams, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };
  const openCreate = () => {
    setForm({
      component_id: components[0]?.id ?? '',
      test_type: 'unit',
      result: 'passed',
      tests_passed: 0,
      tests_failed: 0,
      tests_skipped: 0,
      executed_at: new Date().toISOString().slice(0, 16),
    });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload = { ...form, executed_at: new Date(form.executed_at).toISOString() };
      const created = await create_test_run(payload);
      setItems((prev) => [created, ...prev]);
      setTotal((t) => t + 1);
      setToast('Test run recorded');
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test run?')) return;
    try {
      await delete_test_run(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestRun>[] = [
    { key: 'component_name', header: 'Component', render: (v) => v ?? '-' },
    { key: 'test_type', header: 'Type', render: (v) => String(v) },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'tests_passed', header: 'Passed' },
    { key: 'tests_failed', header: 'Failed' },
    { key: 'tests_skipped', header: 'Skipped' },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => (v !== null && v !== undefined ? `${v}%` : '-') },
    { key: 'executed_at', header: 'Executed', render: (v) => formatDate(String(v)) },
  ];
  const totalPages = Math.ceil(total / pageSize);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Test Run</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.component_id ?? ''} onChange={(e) => handleFilterChange('component_id', e.target.value)}>
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type ?? ''} onChange={(e) => handleFilterChange('test_type', e.target.value)}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.result ?? ''} onChange={(e) => handleFilterChange('result', e.target.value)}>
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No test runs found.</p>
            <button className="btn btn-primary" onClick={openCreate}>Record First Test Run</button>
          </div>
        ) : (
          <>
            <DataTable<TestRun>
              data={items}
              columns={columns}
              actions={(row) => (
                <button className="action-btn" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages}</span>
                <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Run</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="form-group">
              <label className="form-label required">Component</label>
              <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })}>
                <option value="">Select component</option>
                {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Test Type</label>
              <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as typeof form.test_type })}>
                {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Result</label>
              <select className="form-select" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value as typeof form.result })}>
                {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label required">Tests Passed</label>
              <input type="number" className="form-input" min="0" value={form.tests_passed} onChange={(e) => setForm({ ...form, tests_passed: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Tests Failed</label>
              <input type="number" className="form-input" min="0" value={form.tests_failed} onChange={(e) => setForm({ ...form, tests_failed: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Tests Skipped</label>
              <input type="number" className="form-input" min="0" value={form.tests_skipped} onChange={(e) => setForm({ ...form, tests_skipped: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Duration (ms)</label>
              <input type="number" className="form-input" min="0" value={form.duration_ms ?? ''} onChange={(e) => setForm({ ...form, duration_ms: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Coverage (%)</label>
              <input type="number" className="form-input" min="0" max="100" value={form.coverage_percent ?? ''} onChange={(e) => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label required">Executed At</label>
              <input type="datetime-local" className="form-input" value={form.executed_at} onChange={(e) => setForm({ ...form, executed_at: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Error Log</label>
              <textarea className="form-textarea" value={form.error_log ?? ''} onChange={(e) => setForm({ ...form, error_log: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.component_id}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}