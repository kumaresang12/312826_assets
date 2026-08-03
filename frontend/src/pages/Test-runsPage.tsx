import { useState, useEffect } from 'react';
import { list_test_runs, list_modules, create_test_run, delete_test_run } from '../api-client';
import type { TestRunResponse, TestRunCreate, ModuleResponse, TestRunListParams } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function getResultPill(result: string) {
  const map: Record<string, string> = { passed: 'pill-green', failed: 'pill-red', skipped: 'pill-gray' };
  return <span className={`pill ${map[result] || 'pill-gray'}`}>{result}</span>;
}
function getCoverageDisplay(coverage: number | null) {
  if (coverage === null) return '-';
  const color = coverage < 50 ? 'red' : coverage < 80 ? 'yellow' : 'green';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <div className="progress-bar" style={{ width: '50px' }}>
        <div className={`progress-fill ${color}`} style={{ width: `${coverage}%` }} />
      </div>
      <span>{coverage.toFixed(1)}%</span>
    </div>
  );
}
export default function TestRunsPage() {
  const [testRuns, setTestRuns] = useState<TestRunResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestRunListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestRunCreate>({ module_id: '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0 });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async (params: TestRunListParams) => {
    setLoading(true);
    try {
      const [runsData, modulesData] = await Promise.all([list_test_runs(params), list_modules({ page_size: 100 })]);
      setTestRuns(runsData.items);
      setTotalPages(runsData.total_pages);
      setModules(modulesData.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const openCreateModal = () => {
    setForm({ module_id: modules[0]?.id || '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0, skipped_tests: 0 });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await create_test_run(form);
      setTestRuns((prev) => [created, ...prev]);
      setToast('Test run recorded successfully');
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (run: TestRunResponse) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(run.id);
      setTestRuns((prev) => prev.filter((r) => r.id !== run.id));
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestRunResponse>[] = [
    { key: 'module_name', header: 'Module' },
    { key: 'test_type', header: 'Type' },
    { key: 'result', header: 'Result', render: (v) => getResultPill(v as string) },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => getCoverageDisplay(v as number | null) },
    { key: 'executed_at', header: 'Executed', render: (v) => formatDate(v as string) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
        </div>
      )
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Record Test Run</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Module</label>
          <select className="select" value={filters.module_id || ''} onChange={(e) => setFilters({ ...filters, module_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Modules</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select className="select" value={filters.test_type || ''} onChange={(e) => setFilters({ ...filters, test_type: e.target.value || undefined, page: 1 })}>
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select className="select" value={filters.result || ''} onChange={(e) => setFilters({ ...filters, result: e.target.value || undefined, page: 1 })}>
            <option value="">All Results</option>
            {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading test runs...</div> : error ? <div className="error-message">{error}</div> : (
          <DataTable data={testRuns} columns={columns} keyExtractor={(r) => r.id} />
        )}
        {!loading && totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
              <button key={p} className={`pagination-btn ${filters.page === p ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>
            ))}
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Record Test Run</h3>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Module <span className="required">*</span></label>
                  <select className="form-select" value={form.module_id} onChange={(e) => setForm({ ...form, module_id: e.target.value })} required>
                    <option value="">Select module</option>
                    {modules.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Test Type <span className="required">*</span></label>
                  <select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestRunCreate['test_type'] })} required>
                    {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Total Tests <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.total_tests} onChange={(e) => setForm({ ...form, total_tests: Number(e.target.value) })} required min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Passed Tests <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.passed_tests} onChange={(e) => setForm({ ...form, passed_tests: Number(e.target.value) })} required min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Failed Tests <span className="required">*</span></label>
                  <input type="number" className="form-input" value={form.failed_tests} onChange={(e) => setForm({ ...form, failed_tests: Number(e.target.value) })} required min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Skipped Tests</label>
                  <input type="number" className="form-input" value={form.skipped_tests || ''} onChange={(e) => setForm({ ...form, skipped_tests: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Coverage %</label>
                  <input type="number" className="form-input" value={form.coverage_percent || ''} onChange={(e) => setForm({ ...form, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} min={0} max={100} step={0.1} />
                </div>
                <div className="form-group">
                  <label className="form-label">Duration (seconds)</label>
                  <input type="number" className="form-input" value={form.duration_seconds || ''} onChange={(e) => setForm({ ...form, duration_seconds: e.target.value ? Number(e.target.value) : undefined })} min={0} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={500} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}