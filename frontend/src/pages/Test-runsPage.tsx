import { useState, useEffect } from 'react';
import { list_test_runs, create_test_run, delete_test_run, list_components } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestRun, TestRunCreate, TestRunListParams, Component, TestType, TestResult } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';

export default function TestRunsPage() {
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState<TestRunListParams>({ page: 1, page_size: 20 });
  const [createForm, setCreateForm] = useState<TestRunCreate>({
    component_id: '',
    test_type: 'unit',
    result: 'passed'
  });

  const loadData = async (params: TestRunListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [runRes, compRes] = await Promise.all([
        list_test_runs(params),
        list_components({ page_size: 100 })
      ]);
      setTestRuns(runRes.items);
      setTotal(runRes.total);
      setComponents(compRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof TestRunListParams, value: string) => {
    const newFilters: TestRunListParams = { ...filters, page: 1 };
    if (key === 'component_id') {
      newFilters.component_id = value || undefined;
    } else if (key === 'test_type') {
      newFilters.test_type = value ? value as TestType : undefined;
    } else if (key === 'result') {
      newFilters.result = value ? value as TestResult : undefined;
    }
    setFilters(newFilters);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_test_run(createForm);
      setShowCreateModal(false);
      setCreateForm({ component_id: '', test_type: 'unit', result: 'passed' });
      setToast('Test run created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (run: TestRun) => {
    if (!window.confirm('Delete this test run?')) return;
    try {
      await delete_test_run(run.id);
      setToast('Test run deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<TestRun>[] = [
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'test_type', header: 'Type', render: (v) => String(v) },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v !== null ? `${Number(v).toFixed(0)}%` : '-' },
    { key: 'tests_passed', header: 'Passed', render: (v) => String(v) },
    { key: 'tests_failed', header: 'Failed', render: (v) => <span style={{ color: Number(v) > 0 ? 'var(--danger)' : 'inherit' }}>{String(v)}</span> },
    { key: 'run_date', header: 'Run Date', render: (v) => new Date(String(v)).toLocaleString() }
  ];

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Runs</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Test Run</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Component</label>
          <select
            className="filter-select"
            value={filters.component_id || ''}
            onChange={e => handleFilterChange('component_id', e.target.value)}
          >
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select
            className="filter-select"
            value={filters.test_type || ''}
            onChange={e => handleFilterChange('test_type', e.target.value)}
          >
            <option value="">All</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Result</label>
          <select
            className="filter-select"
            value={filters.result || ''}
            onChange={e => handleFilterChange('result', e.target.value)}
          >
            <option value="">All</option>
            {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading"><span className="spinner"></span>Loading test runs...</div>
      ) : (
        <>
          <DataTable
            data={testRuns}
            columns={columns}
            actions={(run) => (
              <button className="btn btn-icon" onClick={() => handleDelete(run)} title="Delete">🗑️</button>
            )}
          />
          <div style={{ marginTop: '1rem', textAlign: 'center', color: 'var(--gray-500)', fontSize: '0.875rem' }}>
            Showing {testRuns.length} of {total} test runs
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Run</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Component <span className="required">*</span></label>
                <select className="form-select" value={createForm.component_id} onChange={e => setCreateForm({...createForm, component_id: e.target.value})}>
                  <option value="">Select component...</option>
                  {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Test Type <span className="required">*</span></label>
                <select className="form-select" value={createForm.test_type} onChange={e => setCreateForm({...createForm, test_type: e.target.value as TestType})}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Result <span className="required">*</span></label>
                <select className="form-select" value={createForm.result} onChange={e => setCreateForm({...createForm, result: e.target.value as TestResult})}>
                  {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Coverage (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={createForm.coverage_percent ?? ''} onChange={e => setCreateForm({...createForm, coverage_percent: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Pixel Diff (%)</label>
                <input type="number" className="form-input" min="0" max="100" value={createForm.pixel_diff_percent ?? ''} onChange={e => setCreateForm({...createForm, pixel_diff_percent: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Tests Passed</label>
                <input type="number" className="form-input" min="0" value={createForm.tests_passed ?? ''} onChange={e => setCreateForm({...createForm, tests_passed: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Tests Failed</label>
                <input type="number" className="form-input" min="0" value={createForm.tests_failed ?? ''} onChange={e => setCreateForm({...createForm, tests_failed: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Tests Skipped</label>
                <input type="number" className="form-input" min="0" value={createForm.tests_skipped ?? ''} onChange={e => setCreateForm({...createForm, tests_skipped: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" min="0" value={createForm.duration_seconds ?? ''} onChange={e => setCreateForm({...createForm, duration_seconds: e.target.value ? Number(e.target.value) : undefined})} />
              </div>
              <div className="form-group">
                <label className="form-label">Error Log</label>
                <textarea className="form-textarea" value={createForm.error_log || ''} onChange={e => setCreateForm({...createForm, error_log: e.target.value})} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !createForm.component_id}>
                {saving ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}