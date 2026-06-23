import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_test_cases, list_forecasts, create_test_case, update_test_case, delete_test_case, execute_test_case } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { TestCaseResponse, TestCaseCreate, TestCaseUpdate, TestExecutionCreate, ForecastResponse, TestCaseListParams, TestType, TestStatus, Priority, ExecutionStatus } from '../types';
import { TEST_TYPE_OPTIONS, TEST_STATUS_OPTIONS, PRIORITY_OPTIONS, EXECUTION_STATUS_OPTIONS } from '../types';
export default function TestCasesPage() {
  const [searchParams] = useSearchParams();
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [forecasts, setForecasts] = useState<ForecastResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({
    search: searchParams.get('search') || '',
    test_type: (searchParams.get('test_type') as TestType) || undefined,
    status: (searchParams.get('status') as TestStatus) || undefined,
    forecast_id: searchParams.get('forecast_id') || undefined
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showExecuteModal, setShowExecuteModal] = useState(false);
  const [editingTestCase, setEditingTestCase] = useState<TestCaseResponse | null>(null);
  const [executingTestCase, setExecutingTestCase] = useState<TestCaseResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState<TestCaseCreate>({
    name: '',
    test_type: 'functional',
    description: '',
    expected_result: '',
    forecast_id: undefined,
    priority: 'medium'
  });
  const [editForm, setEditForm] = useState<TestCaseUpdate>({});
  const [executeForm, setExecuteForm] = useState<TestExecutionCreate>({ status: 'passed', execution_notes: '' });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTestCases = async (params: TestCaseListParams, pageNum: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await list_test_cases({ ...params, page: pageNum, page_size: 20 });
      setTestCases(data.items);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadForecasts = async () => {
    try {
      const data = await list_forecasts({ page_size: 100 });
      setForecasts(data.items);
    } catch (e) {
      console.error('Failed to load forecasts', e);
    }
  };
  useEffect(() => {
    loadTestCases(filters, page);
    loadForecasts();
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
      setPage(1);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof TestCaseListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
    setPage(1);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_test_case(createForm);
      setShowCreateModal(false);
      setCreateForm({ name: '', test_type: 'functional', description: '', expected_result: '', forecast_id: undefined, priority: 'medium' });
      setToast('Test case created successfully');
      loadTestCases(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (testCase: TestCaseResponse) => {
    setEditingTestCase(testCase);
    setEditForm({
      name: testCase.name,
      test_type: testCase.test_type,
      description: testCase.description,
      expected_result: testCase.expected_result,
      forecast_id: testCase.forecast_id || undefined,
      priority: testCase.priority,
      status: testCase.status
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editingTestCase) return;
    setSubmitting(true);
    try {
      await update_test_case(editingTestCase.id, editForm);
      setShowEditModal(false);
      setEditingTestCase(null);
      setToast('Test case updated successfully');
      loadTestCases(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this test case?')) return;
    try {
      await delete_test_case(id);
      setToast('Test case deleted successfully');
      loadTestCases(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleExecuteClick = (testCase: TestCaseResponse) => {
    setExecutingTestCase(testCase);
    setExecuteForm({ status: 'passed', execution_notes: '' });
    setShowExecuteModal(true);
  };
  const handleExecute = async () => {
    if (!executingTestCase) return;
    setSubmitting(true);
    try {
      await execute_test_case(executingTestCase.id, executeForm);
      setShowExecuteModal(false);
      setExecutingTestCase(null);
      setToast('Test executed successfully');
      loadTestCases(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDateTime = (date: string | null) => date ? new Date(date).toLocaleString() : '—';
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', in_progress: 'pill-blue', passed: 'pill-green', failed: 'pill-red' };
    return map[status] || 'pill-gray';
  };
  const getPriorityPillClass = (priority: string) => {
    const map: Record<string, string> = { low: 'pill-gray', medium: 'pill-yellow', high: 'pill-orange', critical: 'pill-red' };
    return map[priority] || 'pill-gray';
  };
  const getTypePillClass = (type: string) => {
    const map: Record<string, string> = { functional: 'pill-blue', technical: 'pill-gray', security: 'pill-orange', acceptance: 'pill-green' };
    return map[type] || 'pill-gray';
  };
  const columns: Column<TestCaseResponse>[] = [
    { key: 'test_case_number', header: 'Test Case #' },
    { key: 'name', header: 'Name' },
    { key: 'test_type', header: 'Type', render: v => <span className={`pill ${getTypePillClass(String(v))}`}>{String(v)}</span> },
    { key: 'priority', header: 'Priority', render: v => <span className={`pill ${getPriorityPillClass(String(v))}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPillClass(String(v))}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'forecast_name', header: 'Forecast', render: v => v || '—' },
    { key: 'last_executed_at', header: 'Last Executed', render: v => formatDateTime(v as string | null) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Test Case</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search test cases..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.test_type || ''}
          onChange={e => handleFilterChange('test_type', e.target.value)}
        >
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Statuses</option>
          {TEST_STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-input"
          value={filters.forecast_id || ''}
          onChange={e => handleFilterChange('forecast_id', e.target.value)}
        >
          <option value="">All Forecasts</option>
          {forecasts.map(f => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : error ? (
          <div className="card-body" style={{ color: 'var(--color-error)' }}>{error}</div>
        ) : (
          <>
            <DataTable
              data={testCases}
              columns={columns}
              actions={row => (
                <div className="actions">
                  <button className="btn btn-sm btn-primary" onClick={() => handleExecuteClick(row)}>Execute</button>
                  <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">✏️</button>
                  <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
                </div>
              )}
            />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-sm btn-secondary" onClick={() => setPage(p => p - 1)} disabled={page === 1}>Previous</button>
                <span>Page {page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" onClick={() => setPage(p => p + 1)} disabled={page === totalPages}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Test Case</span>
              <button className="icon-btn" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={createForm.test_type} onChange={e => setCreateForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Expected Result</label>
                <textarea className="form-textarea" value={createForm.expected_result} onChange={e => setCreateForm(f => ({ ...f, expected_result: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Forecast</label>
                <select className="form-select" value={createForm.forecast_id || ''} onChange={e => setCreateForm(f => ({ ...f, forecast_id: e.target.value || undefined }))}>
                  <option value="">None</option>
                  {forecasts.map(fc => (
                    <option key={fc.id} value={fc.id}>{fc.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={createForm.priority || 'medium'} onChange={e => setCreateForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingTestCase && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Test Case</span>
              <button className="icon-btn" onClick={() => setShowEditModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={editForm.test_type || ''} onChange={e => setEditForm(f => ({ ...f, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Expected Result</label>
                <textarea className="form-textarea" value={editForm.expected_result || ''} onChange={e => setEditForm(f => ({ ...f, expected_result: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Forecast</label>
                <select className="form-select" value={editForm.forecast_id || ''} onChange={e => setEditForm(f => ({ ...f, forecast_id: e.target.value || undefined }))}>
                  <option value="">None</option>
                  {forecasts.map(fc => (
                    <option key={fc.id} value={fc.id}>{fc.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as Priority }))}>
                  {PRIORITY_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as TestStatus }))}>
                  {TEST_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showExecuteModal && executingTestCase && (
        <div className="modal-overlay" onClick={() => setShowExecuteModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Execute: {executingTestCase.name}</span>
              <button className="icon-btn" onClick={() => setShowExecuteModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Result Status</label>
                <select className="form-select" value={executeForm.status} onChange={e => setExecuteForm(f => ({ ...f, status: e.target.value as ExecutionStatus }))}>
                  {EXECUTION_STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Execution Notes</label>
                <textarea className="form-textarea" value={executeForm.execution_notes || ''} onChange={e => setExecuteForm(f => ({ ...f, execution_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowExecuteModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleExecute} disabled={submitting}>{submitting ? 'Executing...' : 'Execute'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}