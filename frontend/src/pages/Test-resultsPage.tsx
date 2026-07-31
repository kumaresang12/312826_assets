import { useState, useEffect } from 'react';
import { list_test_results, list_components, create_test_result, delete_test_result } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ComponentResponse } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
function TestResultsPage() {
  const [items, setItems] = useState<TestResultResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({ component_id: '', test_type: 'unit', tests_total: 0, tests_passed: 0 });
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_results(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleFilterChange = (key: keyof TestResultListParams, val: string) => {
    let value: string | boolean | undefined = val || undefined;
    if (key === 'passed' && val !== '') value = val === 'true';
    setFilters(f => ({ ...f, [key]: value, page: 1 }));
  };
  const openCreate = () => {
    setForm({ component_id: components[0]?.id || '', test_type: 'unit', tests_total: 0, tests_passed: 0 });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const created = await create_test_result(form);
      setItems(prev => [created, ...prev]);
      setTotal(t => t + 1);
      setShowModal(false);
      setToast('Test result created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      setToast('Test result deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type', render: (v) => <span style={{ textTransform: 'uppercase', fontSize: '0.75rem', fontWeight: 600 }}>{String(v)}</span> },
    { key: 'tests_passed', header: 'Passed/Total', render: (_, row) => `${row.tests_passed}/${row.tests_total}` },
    { key: 'coverage', header: 'Coverage', render: (v) => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'passed', header: 'Status', render: (v) => <span className={`passed-icon ${v}`}>{v ? '✓' : '✗'}</span> },
    { key: 'run_at', header: 'Run At', render: (v) => <span title={String(v)}>{formatRelativeTime(String(v))}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-icon delete" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Result</button>
      </div>
      <div className="filters">
        <select className="filter-select" value={filters.component_id || ''} onChange={e => handleFilterChange('component_id', e.target.value)}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={e => handleFilterChange('test_type', e.target.value)}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={e => handleFilterChange('passed', e.target.value)}>
          <option value="">All Results</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable<TestResultResponse> data={items} columns={columns} keyField="id" />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Result</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type} onChange={e => setForm(f => ({ ...f, test_type: e.target.value as TestResultCreate['test_type'] }))}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Total</label>
                <input type="number" className="form-input" min="0" value={form.tests_total} onChange={e => setForm(f => ({ ...f, tests_total: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Passed</label>
                <input type="number" className="form-input" min="0" value={form.tests_passed} onChange={e => setForm(f => ({ ...f, tests_passed: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={form.coverage || ''} onChange={e => setForm(f => ({ ...f, coverage: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Run At</label>
                <input type="datetime-local" className="form-input" value={form.run_at || ''} onChange={e => setForm(f => ({ ...f, run_at: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.component_id}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
export default TestResultsPage;