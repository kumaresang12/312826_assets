import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_test_runs, list_components, create_test_run, delete_test_run } from '../api-client';
import type { TestRunResponse, TestRunCreate, TestRunListParams, ComponentResponse, TestType, Result } from '../types';
import { TEST_TYPE_OPTIONS, RESULT_OPTIONS } from '../types';
export default function TestRunsPage() {
  const [testRuns, setTestRuns] = useState<TestRunResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestRunListParams>({});
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<TestRunCreate>({
    component_id: '',
    test_type: 'unit',
    total_tests: 0,
    passed_tests: 0,
    failed_tests: 0
  });
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const res = await list_components({ page_size: 100 });
        setComponents(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const loadData = async (params: TestRunListParams) => {
    setLoading(true);
    try {
      const res = await list_test_runs(params);
      setTestRuns(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const openCreateModal = () => {
    setForm({ component_id: components[0]?.id || '', test_type: 'unit', total_tests: 0, passed_tests: 0, failed_tests: 0 });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    try {
      const created = await create_test_run(form);
      setTestRuns(prev => [...prev, created]);
      setModalOpen(false);
      setToast('Test run created');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(id);
      setTestRuns(prev => prev.filter(r => r.id !== id));
      setToast('Test run deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<TestRunResponse>[] = [
    { key: 'component_name', header: 'Component' },
    { key: 'test_type', header: 'Type' },
    { key: 'result', header: 'Result', render: v => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'coverage_percentage', header: 'Coverage', render: v => v !== null ? `${v}%` : '-' },
    { key: 'executed_at', header: 'Executed', render: v => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Test Run</button>
      </div>
      <div className="filters">
        <select
          className="filter-select"
          value={filters.component_id || ''}
          onChange={e => setFilters(f => ({ ...f, component_id: e.target.value || undefined }))}
        >
          <option value="">All Components</option>
          {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.test_type || ''}
          onChange={e => setFilters(f => ({ ...f, test_type: (e.target.value as TestType) || undefined }))}
        >
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.result || ''}
          onChange={e => setFilters(f => ({ ...f, result: (e.target.value as Result) || undefined }))}
        >
          <option value="">All Results</option>
          {RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading">Loading test runs...</div>
      ) : (
        <DataTable
          data={testRuns}
          columns={columns}
          emptyMessage="No test runs found. Add your first test run."
          actions={(row) => (
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          )}
        />
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">New Test Run</h2>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Component</label>
                <select className="form-select" value={form.component_id} onChange={e => setForm({ ...form, component_id: e.target.value })}>
                  <option value="">Select component</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type} onChange={e => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input type="number" className="form-input" min="0" value={form.total_tests} onChange={e => setForm({ ...form, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input type="number" className="form-input" min="0" value={form.passed_tests} onChange={e => setForm({ ...form, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Failed Tests</label>
                <input type="number" className="form-input" min="0" value={form.failed_tests} onChange={e => setForm({ ...form, failed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Skipped Tests</label>
                <input type="number" className="form-input" min="0" value={form.skipped_tests || ''} onChange={e => setForm({ ...form, skipped_tests: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage %</label>
                <input type="number" className="form-input" min="0" max="100" step="0.1" value={form.coverage_percentage || ''} onChange={e => setForm({ ...form, coverage_percentage: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" min="0" value={form.duration_seconds || ''} onChange={e => setForm({ ...form, duration_seconds: Number(e.target.value) || undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Log</label>
                <textarea className="form-textarea" value={form.error_log || ''} onChange={e => setForm({ ...form, error_log: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={!form.component_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}