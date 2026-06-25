import { useState, useEffect } from 'react';
import { list_test_results, create_test_result, delete_test_result, list_components } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestResult, TestResultCreate, TestResultListParams, Component } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';

const testTypePill: Record<string, string> = { unit: 'pill-blue', integration: 'pill-purple', e2e: 'pill-teal' };

export default function TestResultsPage() {
  const [items, setItems] = useState<TestResult[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({});
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState<TestResultCreate>({
    component_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0,
    coverage_percent: 0, run_at: new Date().toISOString().slice(0, 16), execution_time_seconds: 0
  });

  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_results({ ...params, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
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
  useEffect(() => { loadData(filters); }, [filters, page]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_test_result({ ...createForm, run_at: new Date(createForm.run_at).toISOString() });
      setShowCreate(false);
      setCreateForm({
        component_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0,
        coverage_percent: 0, run_at: new Date().toISOString().slice(0, 16), execution_time_seconds: 0
      });
      setToast('Test result recorded');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: TestResult) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(item.id);
      setToast('Test result deleted');
      loadData(filters);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<TestResult>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type', render: v => <span className={`pill ${testTypePill[v as string]}`}>{v as string}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'coverage_percent', header: 'Coverage', render: v => `${(v as number).toFixed(1)}%` },
    { key: 'passed', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Passed' : 'Failed'}</span> },
    { key: 'run_at', header: 'Run At', render: v => new Date(v as string).toLocaleString() }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Test Result</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select className="filter-select" value={filters.component_id || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, component_id: e.target.value || undefined })); }}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select className="filter-select" value={filters.test_type || ''} onChange={e => { setPage(1); setFilters(f => ({ ...f, test_type: e.target.value as typeof filters.test_type || undefined })); }}>
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={e => { setPage(1); setFilters(f => ({ ...f, passed: e.target.value === '' ? undefined : e.target.value === 'true' })); }}>
            <option value="">All</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <>
          <DataTable
            data={items}
            columns={columns}
            actions={row => (
              <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            )}
          />
          {items.length === 0 && <div className="empty-state"><p>No test results found.</p><button className="btn btn-primary" onClick={() => setShowCreate(true)}>Add Test Result</button></div>}
          {totalPages > 1 && (
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            </div>
          )}
        </>
      )}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Add Test Result</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Component</label><select className="form-select" required value={createForm.component_id} onChange={e => setCreateForm(f => ({ ...f, component_id: e.target.value }))}><option value="">Select component...</option>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" required value={createForm.test_type} onChange={e => setCreateForm(f => ({ ...f, test_type: e.target.value as typeof createForm.test_type }))}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Total Tests</label><input className="form-input" type="number" min={0} required value={createForm.total_tests} onChange={e => setCreateForm(f => ({ ...f, total_tests: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Passed Tests</label><input className="form-input" type="number" min={0} required value={createForm.passed_tests} onChange={e => setCreateForm(f => ({ ...f, passed_tests: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Failed Tests</label><input className="form-input" type="number" min={0} required value={createForm.failed_tests} onChange={e => setCreateForm(f => ({ ...f, failed_tests: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Coverage %</label><input className="form-input" type="number" min={0} max={100} step={0.1} required value={createForm.coverage_percent} onChange={e => setCreateForm(f => ({ ...f, coverage_percent: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label required">Run At</label><input className="form-input" type="datetime-local" required value={createForm.run_at} onChange={e => setCreateForm(f => ({ ...f, run_at: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label required">Execution Time (s)</label><input className="form-input" type="number" min={0} step={0.001} required value={createForm.execution_time_seconds} onChange={e => setCreateForm(f => ({ ...f, execution_time_seconds: Number(e.target.value) }))} /></div>
                <div className="form-group"><label className="form-label">Error Log</label><textarea className="form-textarea" value={createForm.error_log || ''} onChange={e => setCreateForm(f => ({ ...f, error_log: e.target.value || null }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}