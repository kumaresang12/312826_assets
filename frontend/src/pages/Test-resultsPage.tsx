import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_results, create_test_result, update_test_result, delete_test_result, list_applications } from '../api-client';
import type { TestResultResponse, TestResultCreate, TestResultUpdate, TestResultListParams, ApplicationResponse } from '../types';
import { TEST_TYPE_OPTIONS, TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TestResultsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TestResultResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestResultListParams>({
    test_type: (searchParams.get('test_type') as TestResultListParams['test_type']) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestResultResponse | null>(null);
  const [form, setForm] = useState<TestResultCreate>({
    application_id: '',
    test_type: 'unit',
    test_suite_name: '',
    total_tests: 0
  });
  const [editForm, setEditForm] = useState<TestResultUpdate>({});
  const [submitting, setSubmitting] = useState(false);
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
  const loadApplications = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error('Failed to load applications', e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadApplications(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_test_result(form);
      setShowModal(false);
      setForm({ application_id: '', test_type: 'unit', test_suite_name: '', total_tests: 0 });
      setToast('Test result recorded');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      await update_test_result(editItem.id, editForm);
      setEditItem(null);
      setEditForm({});
      setToast('Test result updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TestResultResponse) => {
    if (!window.confirm('Delete this test result?')) return;
    try {
      await delete_test_result(item.id);
      setToast('Test result deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: TestResultResponse) => {
    setEditItem(item);
    setEditForm({
      test_suite_name: item.test_suite_name,
      total_tests: item.total_tests,
      passed_tests: item.passed_tests,
      failed_tests: item.failed_tests,
      blocked_tests: item.blocked_tests,
      result: item.result,
      notes: item.notes || ''
    });
  };
  const getPassRateClass = (rate: number) => {
    if (rate >= 80) return 'high';
    if (rate >= 50) return 'medium';
    return 'low';
  };
  const columns: Column<TestResultResponse>[] = [
    { key: 'application_name', header: 'Application' },
    { key: 'test_type', header: 'Type', render: (v) => <span className="pill pill-in-progress">{String(v)}</span> },
    { key: 'test_suite_name', header: 'Suite' },
    { key: 'total_tests', header: 'Total' },
    { key: 'passed_tests', header: 'Passed' },
    { key: 'failed_tests', header: 'Failed' },
    { key: 'pass_rate', header: 'Pass Rate', render: (v, row) => (
      <span className={`pass-rate ${getPassRateClass(row.pass_rate)}`}>{Number(v).toFixed(1)}%</span>
    )},
    { key: 'result', header: 'Result', render: (v) => <span className={`pill pill-${String(v).replace('_', '-')}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'executed_at', header: 'Executed', render: (v) => new Date(String(v)).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Results</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Test Result</button>
      </div>
      <div className="card">
        <div className="filters">
          <select
            className="filter-input"
            value={filters.application_id || ''}
            onChange={(e) => setFilters(f => ({ ...f, application_id: e.target.value || undefined, page: 1 }))}
          >
            <option value="">All Applications</option>
            {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select
            className="filter-input"
            value={filters.test_type || ''}
            onChange={(e) => setFilters(f => ({ ...f, test_type: e.target.value as TestResultListParams['test_type'] || undefined, page: 1 }))}
          >
            <option value="">All Test Types</option>
            {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select
            className="filter-input"
            value={filters.result || ''}
            onChange={(e) => setFilters(f => ({ ...f, result: e.target.value as TestResultListParams['result'] || undefined, page: 1 }))}
          >
            <option value="">All Results</option>
            {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <p style={{ color: 'var(--status-rolled-back)' }}>Error: {error}</p>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              actions={(row) => (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(row)}>✏️</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="page-info">Page {page} of {totalPages} ({total} results)</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Result</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-select" value={form.application_id} onChange={(e) => setForm(f => ({ ...f, application_id: e.target.value }))}>
                  <option value="">Select application...</option>
                  {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Test Type</label>
                  <select className="form-select" value={form.test_type} onChange={(e) => setForm(f => ({ ...f, test_type: e.target.value as TestResultCreate['test_type'] }))}>
                    {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Test Suite Name</label>
                  <input className="form-input" value={form.test_suite_name} onChange={(e) => setForm(f => ({ ...f, test_suite_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Total Tests</label>
                  <input type="number" className="form-input" value={form.total_tests} onChange={(e) => setForm(f => ({ ...f, total_tests: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Passed</label>
                  <input type="number" className="form-input" value={form.passed_tests || 0} onChange={(e) => setForm(f => ({ ...f, passed_tests: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Failed</label>
                  <input type="number" className="form-input" value={form.failed_tests || 0} onChange={(e) => setForm(f => ({ ...f, failed_tests: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Blocked</label>
                  <input type="number" className="form-input" value={form.blocked_tests || 0} onChange={(e) => setForm(f => ({ ...f, blocked_tests: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.application_id || !form.test_suite_name}>
                {submitting ? 'Recording...' : 'Record Result'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Result</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Test Suite Name</label>
                <input className="form-input" value={editForm.test_suite_name || ''} onChange={(e) => setEditForm(f => ({ ...f, test_suite_name: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Total Tests</label>
                  <input type="number" className="form-input" value={editForm.total_tests ?? ''} onChange={(e) => setEditForm(f => ({ ...f, total_tests: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Passed</label>
                  <input type="number" className="form-input" value={editForm.passed_tests ?? ''} onChange={(e) => setEditForm(f => ({ ...f, passed_tests: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Failed</label>
                  <input type="number" className="form-input" value={editForm.failed_tests ?? ''} onChange={(e) => setEditForm(f => ({ ...f, failed_tests: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Blocked</label>
                  <input type="number" className="form-input" value={editForm.blocked_tests ?? ''} onChange={(e) => setEditForm(f => ({ ...f, blocked_tests: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Result</label>
                <select className="form-select" value={editForm.result || ''} onChange={(e) => setEditForm(f => ({ ...f, result: e.target.value as TestResultUpdate['result'] }))}>
                  {TEST_RESULT_OPTIONS.map(r => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}