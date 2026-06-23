import { useEffect, useState } from 'react';
import { list_test_runs, list_projects, list_migration_tasks, create_test_run, delete_test_run } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestRunResponse, TestRunCreate, TestRunListParams, ProjectResponse, MigrationTaskResponse, TestType, TestResult } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
const resultColors: Record<TestResult, string> = { passed: 'pill-green', failed: 'pill-red', error: 'pill-orange', skipped: 'pill-gray' };
function formatDate(d: string): string {
  const date = new Date(d);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHrs < 1) return 'Just now';
  if (diffHrs < 24) return `${diffHrs} hours ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleString();
}
export default function TestRunsPage() {
  const [testRuns, setTestRuns] = useState<TestRunResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [tasks, setTasks] = useState<MigrationTaskResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TestRunListParams>({ page: 1, page_size: 20 });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestRunCreate>({ task_id: '', test_type: 'unit', result: 'passed' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadMeta = async () => {
      try {
        const [p, t] = await Promise.all([
          list_projects({ page_size: 100 }),
          list_migration_tasks({ page_size: 100 })
        ]);
        setProjects(p.items);
        setTasks(t.items);
      } catch (e) { console.error(e); }
    };
    loadMeta();
  }, []);
  const loadData = async (p: TestRunListParams) => {
    setLoading(true);
    try {
      const res = await list_test_runs(p);
      setTestRuns(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const openCreate = () => {
    setForm({ task_id: tasks[0]?.id || '', test_type: 'unit', result: 'passed' });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      const created = await create_test_run(form);
      setTestRuns(runs => [created, ...runs]);
      setShowModal(false);
      showToast('Test run recorded', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (r: TestRunResponse) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(r.id);
      setTestRuns(runs => runs.filter(x => x.id !== r.id));
      showToast('Test run deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRowClick = (r: TestRunResponse) => {
    setExpandedId(expandedId === r.id ? null : r.id);
  };
  const columns: Column<TestRunResponse>[] = [
    { key: 'task_name', header: 'Task' },
    { key: 'project_name', header: 'Project' },
    { key: 'test_type', header: 'Type', render: v => <span className="pill pill-blue">{v as string}</span> },
    { key: 'result', header: 'Result', render: v => <span className={`pill ${resultColors[v as TestResult]}`}>{v as string}</span> },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'duration_seconds', header: 'Duration', render: v => v ? `${v}s` : '-' },
    { key: 'executed_at', header: 'Executed', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Record Test Run</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <span className="filter-label">Project</span>
          <select className="select" value={filters.project_id || ''} onChange={e => setFilters(f => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Task</span>
          <select className="select" value={filters.task_id || ''} onChange={e => setFilters(f => ({ ...f, task_id: e.target.value || undefined, page: 1 }))}>
            <option value="">All</option>
            {tasks.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Test Type</span>
          <select className="select" value={filters.test_type || ''} onChange={e => setFilters(f => ({ ...f, test_type: e.target.value as TestType || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span className="filter-label">Result</span>
          <select className="select" value={filters.result || ''} onChange={e => setFilters(f => ({ ...f, result: e.target.value as TestResult || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : testRuns.length === 0 ? (
          <div className="empty-state">
            <h3>No test runs found</h3>
            <p>Record test runs to track migration quality.</p>
            <button className="btn btn-primary" onClick={openCreate}>+ Record Test Run</button>
          </div>
        ) : (
          <>
            <DataTable
              data={testRuns}
              columns={columns}
              getId={r => r.id}
              onRowClick={handleRowClick}
              expandedId={expandedId}
              renderExpanded={r => (
                <div>
                  {r.output_log && (
                    <div>
                      <strong>Output Log:</strong>
                      <pre>{r.output_log}</pre>
                    </div>
                  )}
                  {r.error_message && (
                    <div style={{ marginTop: '0.5rem' }}>
                      <strong>Error Message:</strong>
                      <pre style={{ background: '#fee2e2', color: '#dc2626' }}>{r.error_message}</pre>
                    </div>
                  )}
                  {!r.output_log && !r.error_message && <p>No additional details available.</p>}
                </div>
              )}
              actions={r => (
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(r)}>🗑️</button>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {testRuns.length} of {total}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={testRuns.length < (filters.page_size || 20)} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Run</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Task <span className="required">*</span></label>
                <select className="form-select" value={form.task_id} onChange={e => setForm(f => ({ ...f, task_id: e.target.value }))}>
                  <option value="">Select task</option>
                  {tasks.map(t => <option key={t.id} value={t.id}>{t.name} ({t.project_name})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="form-select" value={form.test_type} onChange={e => setForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Result <span className="required">*</span></label>
                <select className="form-select" value={form.result} onChange={e => setForm(f => ({ ...f, result: e.target.value as TestResult }))}>
                  {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Total Tests</label>
                <input type="number" className="form-input" value={form.total_tests || ''} onChange={e => setForm(f => ({ ...f, total_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Passed Tests</label>
                <input type="number" className="form-input" value={form.passed_tests || ''} onChange={e => setForm(f => ({ ...f, passed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Failed Tests</label>
                <input type="number" className="form-input" value={form.failed_tests || ''} onChange={e => setForm(f => ({ ...f, failed_tests: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" step="0.01" className="form-input" value={form.duration_seconds || ''} onChange={e => setForm(f => ({ ...f, duration_seconds: e.target.value ? Number(e.target.value) : undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Output Log</label>
                <textarea className="form-textarea" value={form.output_log || ''} onChange={e => setForm(f => ({ ...f, output_log: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Message</label>
                <textarea className="form-textarea" value={form.error_message || ''} onChange={e => setForm(f => ({ ...f, error_message: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || !form.task_id} onClick={handleSubmit}>{saving ? 'Recording...' : 'Record'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}