import { useState, useEffect } from 'react';
import { list_test_results, create_test_result, delete_test_result, list_applications } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultListParams, TestType, TestResultStatus, ApplicationResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function TestResultsPage() {
  const [testResults, setTestResults] = useState<TestResultResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<TestResultListParams>({
    application_id: undefined,
    test_type: undefined,
    status: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<TestResultCreate>({
    application_id: '',
    test_type: 'unit',
    status: 'passed',
    total_tests: 0,
    passed_tests: 0,
    failed_tests: 0,
  });
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: TestResultListParams) => {
    setLoading(true);
    try {
      const res = await list_test_results(params);
      setTestResults(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadApps();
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
      await create_test_result(formData);
      setShowModal(false);
      setFormData({
        application_id: '',
        test_type: 'unit',
        status: 'passed',
        total_tests: 0,
        passed_tests: 0,
        failed_tests: 0,
      });
      setToast('Test result created successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (result: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(result.id);
      setToast('Test result deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: TestResultStatus) => {
    const colors: Record<TestResultStatus, string> = {
      passed: 'pill-green',
      failed: 'pill-red',
      skipped: 'pill-gray',
    };
    return <span className={`pill ${colors[status]}`}>{status}</span>;
  };
  const getTypePill = (type: TestType) => {
    return <span className="pill pill-blue">{type}</span>;
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'test_type', header: 'Type', render: (v) => getTypePill(v as TestType) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as TestResultStatus) },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed', render: (v) => <span style={{ color: 'var(--success)' }}>{String(v)}</span> },
    { key: 'failed_tests', header: 'Failed', render: (v) => <span style={{ color: 'var(--danger)' }}>{String(v)}</span> },
    { key: 'coverage_percent', header: 'Coverage', render: (v) => (v !== null ? `${v}%` : '-') },
    { key: 'executed_at', header: 'Executed', render: (v) => new Date(v as string).toLocaleString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Test Result</button>
      </div>
      <div className="filters-bar">
        <select
          className="filter-select"
          value={filters.application_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Applications</option>
          {applications.map((app) => (
            <option key={app.id} value={app.id}>{app.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.test_type || ''}
          onChange={(e) => setFilters((f) => ({ ...f, test_type: e.target.value as TestType || undefined, page: 1 }))}
        >
          <option value="">All Test Types</option>
          {TEST_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as TestResultStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {TEST_RESULT_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && <div className="toast error">{error}</div>}
      <div className="card">
        <DataTable<TestResultResponse>
          data={testResults}
          columns={columns}
          loading={loading}
          emptyMessage="No test results found"
          onDelete={handleDelete}
        />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination-btn" disabled={page === 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Test Result</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={formData.application_id} onChange={(e) => setFormData({ ...formData, application_id: e.target.value })}>
                  <option value="">Select application...</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>{app.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={formData.test_type} onChange={(e) => setFormData({ ...formData, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as TestResultStatus })}>
                  {TEST_RESULT_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Total Tests</label>
                <input type="number" min="0" className="form-input" value={formData.total_tests} onChange={(e) => setFormData({ ...formData, total_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Passed Tests</label>
                <input type="number" min="0" className="form-input" value={formData.passed_tests} onChange={(e) => setFormData({ ...formData, passed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Failed Tests</label>
                <input type="number" min="0" className="form-input" value={formData.failed_tests} onChange={(e) => setFormData({ ...formData, failed_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Skipped Tests</label>
                <input type="number" min="0" className="form-input" value={formData.skipped_tests || 0} onChange={(e) => setFormData({ ...formData, skipped_tests: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={formData.coverage_percent || ''} onChange={(e) => setFormData({ ...formData, coverage_percent: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Execution Time (seconds)</label>
                <input type="number" min="0" className="form-input" value={formData.execution_time_seconds || ''} onChange={(e) => setFormData({ ...formData, execution_time_seconds: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={formData.notes || ''} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!formData.application_id}>Create</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}