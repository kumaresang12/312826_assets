import { useState, useEffect } from 'react';
import { list_test_results, list_applications, create_test_result, delete_test_result } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, ApplicationResponse, TestType } from '../types';
import { TEST_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestResultsPage() {
  const [results, setResults] = useState<TestResultResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({
    application_id: undefined,
    test_type: undefined,
    passed: undefined
  });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<TestResultCreate>({
    application_id: '', test_type: 'unit', tests_passed: 0, tests_failed: 0, coverage_percent: undefined, run_duration_seconds: undefined, notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    loadApps();
  }, []);
  useEffect(() => {
    loadResults();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadApps = async () => {
    try {
      const data = await list_applications({ page_size: 100 });
      setApps(data.items);
    } catch (e) {
      console.error('Failed to load apps', e);
    }
  };
  const loadResults = async () => {
    setLoading(true);
    try {
      const data = await list_test_results(filters);
      setResults(data.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_test_result(createForm);
      setShowCreateModal(false);
      setCreateForm({ application_id: '', test_type: 'unit', tests_passed: 0, tests_failed: 0, coverage_percent: undefined, run_duration_seconds: undefined, notes: '' });
      setToast('Test result recorded');
      loadResults();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (result: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(result.id);
      setToast('Test result deleted');
      loadResults();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getTestTypePill = (type: TestType) => {
    const colors: Record<TestType, string> = {
      unit: 'pill-blue', integration: 'pill-purple', e2e: 'pill-teal',
      visual: 'pill-pink', performance: 'pill-orange', accessibility: 'pill-green', security: 'pill-red'
    };
    return colors[type];
  };
  const getScoreClass = (score: number) => {
    if (score < 60) return 'red';
    if (score < 80) return 'yellow';
    return 'green';
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'test_type', header: 'Type', render: (v) => <span className={`pill ${getTestTypePill(v as TestType)}`}>{v as string}</span> },
    { key: 'tests_passed', header: 'Passed' },
    { key: 'tests_failed', header: 'Failed' },
    { key: 'pass_rate', header: 'Pass Rate', render: (v) => (
      <span className="score-indicator">
        <span className={`score-dot ${getScoreClass(v as number)}`}></span>
        {(v as number)?.toFixed(1) || 0}%
      </span>
    )},
    { key: 'coverage_percent', header: 'Coverage', render: (v) => v ? `${(v as number).toFixed(1)}%` : '-' },
    { key: 'run_date', header: 'Date', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  if (loading && results.length === 0) return <div className="loading">Loading test results...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Test Result</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Application</label>
          <select className="filter-select" value={filters.application_id || ''} onChange={e => setFilters({ ...filters, application_id: e.target.value || undefined })}>
            <option value="">All Applications</option>
            {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Test Type</label>
          <select className="filter-select" value={filters.test_type || ''} onChange={e => setFilters({ ...filters, test_type: e.target.value as TestType || undefined })}>
            <option value="">All Types</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" value={filters.passed === undefined ? '' : String(filters.passed)} onChange={e => setFilters({ ...filters, passed: e.target.value === '' ? undefined : e.target.value === 'true' })}>
            <option value="">All</option>
            <option value="true">Passed</option>
            <option value="false">Failed</option>
          </select>
        </div>
      </div>
      <div className="card">
        {results.length === 0 ? (
          <div className="empty-state">
            <p>No test results found</p>
            <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>Record First Test</button>
          </div>
        ) : (
          <DataTable data={results} columns={columns} />
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Result</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={createForm.application_id} onChange={e => setCreateForm({ ...createForm, application_id: e.target.value })}>
                  <option value="">Select application</option>
                  {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={createForm.test_type} onChange={e => setCreateForm({ ...createForm, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Passed</label>
                <input type="number" className="form-input" min={0} value={createForm.tests_passed} onChange={e => setCreateForm({ ...createForm, tests_passed: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Tests Failed</label>
                <input type="number" className="form-input" min={0} value={createForm.tests_failed} onChange={e => setCreateForm({ ...createForm, tests_failed: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage (%)</label>
                <input type="number" className="form-input" min={0} max={100} value={createForm.coverage_percent ?? ''} onChange={e => setCreateForm({ ...createForm, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (seconds)</label>
                <input type="number" className="form-input" min={0} value={createForm.run_duration_seconds ?? ''} onChange={e => setCreateForm({ ...createForm, run_duration_seconds: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={createForm.notes || ''} onChange={e => setCreateForm({ ...createForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.application_id}>{submitting ? 'Saving...' : 'Record'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}