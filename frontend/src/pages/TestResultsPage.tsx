import { useState, useEffect } from 'react';
import { list_test_results, create_test_result, delete_test_result, list_components } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { TestResult, TestResultCreate, TestResultListParams, TestType, TestStatus, Component } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS } from '../types';

export default function TestResultsPage() {
  const [items, setItems] = useState<TestResult[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({
    component_id: '',
    test_type: 'unit',
    status: 'passed',
    tests_passed: 0,
    tests_failed: 0,
    tests_skipped: 0,
    run_date: new Date().toISOString().slice(0, 16)
  });
  const [saving, setSaving] = useState(false);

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

  useEffect(() => {
    loadData(filters);
    loadComponents();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const openCreate = () => {
    setForm({
      component_id: components[0]?.id || '',
      test_type: 'unit',
      status: 'passed',
      tests_passed: 0,
      tests_failed: 0,
      tests_skipped: 0,
      run_date: new Date().toISOString().slice(0, 16)
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await create_test_result({ ...form, run_date: new Date(form.run_date).toISOString() });
      setToast('Test result created');
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(id);
      setToast('Test result deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TestResult>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type' },
    { key: 'status', header: 'Status', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    { key: 'tests_passed', header: 'Passed' },
    { key: 'tests_failed', header: 'Failed' },
    { key: 'run_date', header: 'Run Date', render: v => new Date(String(v)).toLocaleDateString() }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Test Result</button>
      </div>

      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.component_id || ''}
          onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.test_type || ''}
          onChange={e => setFilters(f => ({ ...f, test_type: e.target.value as TestType || undefined, page: 1 }))}
        >
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as TestStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <button className="action-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            )}
          />
        )}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} items)</span>
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Result</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Component <span className="required">*</span></label>
                <select className="form-select" value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="form-select" value={form.test_type} onChange={e => setForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status <span className="required">*</span></label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as TestStatus }))}>
                  {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input type="number" className="form-input" value={form.coverage_percent || ''} onChange={e => setForm(f => ({ ...f, coverage_percent: e.target.value ? Number(e.target.value) : undefined }))} min="0" max="100" />
              </div>
              <div className="form-group">
                <label className="form-label">Tests Passed <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.tests_passed} onChange={e => setForm(f => ({ ...f, tests_passed: Number(e.target.value) }))} min="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Tests Failed <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.tests_failed} onChange={e => setForm(f => ({ ...f, tests_failed: Number(e.target.value) }))} min="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Tests Skipped <span className="required">*</span></label>
                <input type="number" className="form-input" value={form.tests_skipped} onChange={e => setForm(f => ({ ...f, tests_skipped: Number(e.target.value) }))} min="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" value={form.duration_seconds || ''} onChange={e => setForm(f => ({ ...f, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} min="0" step="0.1" />
              </div>
              {form.test_type === 'performance' && (
                <div className="form-group">
                  <label className="form-label">Lighthouse Score</label>
                  <input type="number" className="form-input" value={form.lighthouse_score || ''} onChange={e => setForm(f => ({ ...f, lighthouse_score: e.target.value ? Number(e.target.value) : undefined }))} min="0" max="100" />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Error Details</label>
                <textarea className="form-textarea" value={form.error_details || ''} onChange={e => setForm(f => ({ ...f, error_details: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Run Date <span className="required">*</span></label>
                <input type="datetime-local" className="form-input" value={form.run_date} onChange={e => setForm(f => ({ ...f, run_date: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}