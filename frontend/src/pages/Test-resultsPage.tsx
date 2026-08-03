import { useState, useEffect } from 'react';
import { list_test_results, create_test_result, delete_test_result, list_components } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ComponentResponse } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function TestResultsPage() {
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestResultCreate>({
    component_id: '',
    test_type: 'unit',
    total_tests: 0,
    passed_tests: 0,
    failed_tests: 0,
    skipped_tests: 0,
  });

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_results(params);
      setResults(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComponents();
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
    try {
      await create_test_result(form);
      setShowModal(false);
      setForm({ component_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0, skipped_tests: 0 });
      setToast('Test result recorded');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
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

  const openCreate = () => {
    setForm({ component_id: components[0]?.id || '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0, skipped_tests: 0 });
    setShowModal(true);
  };

  const columns: Column<TestResultResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type', render: (v) => <span className="pill pill-pilot">{String(v)}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed', render: (v) => <span style={{ color: 'var(--color-success)' }}>{String(v)}</span> },
    { key: 'failed_tests', header: 'Failed', render: (v) => <span style={{ color: 'var(--color-error)' }}>{String(v)}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${Number(v).toFixed(1)}%` : '-' },
    { key: 'passed', header: 'Status', render: (v) => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'run_date', header: 'Run Date', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Test</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.component_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Components</option>
          {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.test_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, test_type: e.target.value as TestResultListParams['test_type'] || undefined, page: 1 }))}
        >
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.passed === undefined ? '' : String(filters.passed)}
          onChange={(e) => setFilters((f) => ({ ...f, passed: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}
        >
          <option value="">All Results</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : results.length === 0 ? (
          <div className="empty-state">
            <p>No test results recorded</p>
            <button className="btn btn-primary" onClick={openCreate}>+ Record Test</button>
          </div>
        ) : (
          <>
            <DataTable<TestResultResponse> data={results} columns={columns} />
            <div className="pagination">
              <div className="pagination-info">
                Showing {(filters.page! - 1) * filters.page_size! + 1} - {Math.min(filters.page! * filters.page_size!, total)} of {total}
              </div>
              <div className="pagination-controls">
                <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: f.page! - 1 }))}>Previous</button>
                <select className="filter-select" value={filters.page_size} onChange={(e) => setFilters((f) => ({ ...f, page_size: Number(e.target.value), page: 1 }))}>
                  {[10, 20, 50].map((n) => <option key={n} value={n}>{n} per page</option>)}
                </select>
                <button className="btn btn-secondary" disabled={filters.page! * filters.page_size! >= total} onClick={() => setFilters((f) => ({ ...f, page: f.page! + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Result</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={(e) => setForm({ ...form, component_id: e.target.value })}>
                  <option value="">Select component</option>
                  {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestResultCreate['test_type'] })}>
                  {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input type="number" min="0" className="form-input" value={form.total_tests} onChange={(e) => setForm({ ...form, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input type="number" min="0" className="form-input" value={form.passed_tests} onChange={(e) => setForm({ ...form, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Failed Tests</label>
                <input type="number" min="0" className="form-input" value={form.failed_tests} onChange={(e) => setForm({ ...form, failed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Skipped Tests</label>
                <input type="number" min="0" className="form-input" value={form.skipped_tests || 0} onChange={(e) => setForm({ ...form, skipped_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input type="number" min="0" max="100" step="0.1" className="form-input" value={form.coverage_percent || ''} onChange={(e) => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" min="0" className="form-input" value={form.duration_seconds || ''} onChange={(e) => setForm({ ...form, duration_seconds: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.component_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}