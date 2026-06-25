import { useState, useEffect } from 'react';
import { list_test_results, list_components, create_test_result, delete_test_result } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { TEST_TYPE_OPTIONS } from '../types';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ComponentResponse, TestType } from '../types';
export default function TestResultsPage() {
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TestResultListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const [resData, compData] = await Promise.all([list_test_results(params), list_components({ page_size: 100 })]);
      setResults(resData.items);
      setTotal(resData.total);
      setComponents(compData.items);
    } catch (e) { setToast((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleDelete = async (res: TestResultResponse) => { if (!window.confirm('Delete this test result?')) return; try { await delete_test_result(res.id); setResults(r => r.filter(x => x.id !== res.id)); setToast('Test result deleted'); } catch (e) { setToast((e as Error).message); } };
  const columns: Column<TestResultResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type', render: v => <span className="pill pill-blue">{String(v)}</span> },
    { key: 'tests_passed', header: 'Passed', render: v => <span style={{ color: 'var(--success)' }}>{String(v)}</span> },
    { key: 'tests_failed', header: 'Failed', render: v => <span style={{ color: Number(v) > 0 ? 'var(--danger)' : 'inherit' }}>{String(v)}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: v => <span className={Number(v) >= 85 ? 'coverage-good' : 'coverage-bad'}>{Number(v).toFixed(1)}%</span> },
    { key: 'passed', header: 'Result', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-red'}`}>{v ? 'Passed' : 'Failed'}</span> },
    { key: 'executed_at', header: 'Executed', render: v => new Date(String(v)).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Test Result</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.component_id ?? ''} onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type ?? ''} onChange={e => setFilters(f => ({ ...f, test_type: e.target.value || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={e => setFilters(f => ({ ...f, passed: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Results</option>
          <option value="true">Passed</option>
          <option value="false">Failed</option>
        </select>
      </div>
      <div className="card">
        <DataTable data={results} columns={columns} keyField="id" loading={loading} onDelete={handleDelete} emptyMessage="No test results found." />
        {total > 0 && (
          <div className="pagination">
            <div className="pagination-info">Showing {results.length} of {total}</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && <TestResultModal components={components} onClose={() => setShowModal(false)} onSaved={res => { setResults(r => [res, ...r]); setShowModal(false); setToast('Test result created'); }} />}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
function TestResultModal({ components, onClose, onSaved }: { components: ComponentResponse[]; onClose: () => void; onSaved: (r: TestResultResponse) => void }) {
  const [form, setForm] = useState<TestResultCreate>({ component_id: components[0]?.id || '', test_type: 'unit', tests_passed: 0, tests_failed: 0, coverage_percent: 0, execution_time_ms: undefined, error_log: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSubmit = async (e: React.FormEvent) => { e.preventDefault(); setSaving(true); try { const result = await create_test_result(form); onSaved(result); } catch (e) { setError((e as Error).message); setSaving(false); } };
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h2 className="modal-title">New Test Result</h2><button className="icon-btn" onClick={onClose}>✕</button></div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
            <div className="form-group"><label className="form-label required">Component</label><select className="form-select" required value={form.component_id} onChange={e => setForm(f => ({ ...f, component_id: e.target.value }))}>{components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" required value={form.test_type} onChange={e => setForm(f => ({ ...f, test_type: e.target.value as TestType }))}>{TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label className="form-label required">Tests Passed</label><input className="form-input" type="number" min="0" required value={form.tests_passed} onChange={e => setForm(f => ({ ...f, tests_passed: Number(e.target.value) }))} /></div>
            <div className="form-group"><label className="form-label required">Tests Failed</label><input className="form-input" type="number" min="0" required value={form.tests_failed} onChange={e => setForm(f => ({ ...f, tests_failed: Number(e.target.value) }))} /></div>
            <div className="form-group"><label className="form-label required">Coverage %</label><input className="form-input" type="number" min="0" max="100" step="0.1" required value={form.coverage_percent} onChange={e => setForm(f => ({ ...f, coverage_percent: Number(e.target.value) }))} /></div>
            <div className="form-group"><label className="form-label">Execution Time (ms)</label><input className="form-input" type="number" min="0" value={form.execution_time_ms ?? ''} onChange={e => setForm(f => ({ ...f, execution_time_ms: e.target.value ? Number(e.target.value) : undefined }))} /></div>
            <div className="form-group"><label className="form-label">Error Log</label><textarea className="form-textarea" value={form.error_log || ''} onChange={e => setForm(f => ({ ...f, error_log: e.target.value }))} /></div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
        </form>
      </div>
    </div>
  );
}