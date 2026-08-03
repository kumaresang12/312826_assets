import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_test_cases, create_test_case, update_test_case, delete_test_case, list_applications } from '../api-client';
import type { TestCaseResponse, TestCaseCreate, TestCaseUpdate, TestCaseListParams, TestResult, ApplicationResponse } from '../types';
import { TEST_RESULT_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const resultColors: Record<TestResult, string> = {
  pending: 'pill-gray',
  passed: 'pill-green',
  failed: 'pill-red',
  skipped: 'pill-yellow',
};
export default function TestCasesPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<TestCaseResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialResult = searchParams.get('result') as TestResult | null;
  const [filters, setFilters] = useState<TestCaseListParams>({
    result: initialResult || undefined,
  });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<TestCaseResponse | null>(null);
  const [formData, setFormData] = useState<TestCaseCreate>({ application_id: '', name: '' });
  const [editData, setEditData] = useState<TestCaseUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const loadData = async (params: TestCaseListParams) => {
    setLoading(true);
    try {
      const res = await list_test_cases({ ...params, page, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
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
      console.error(e);
    }
  };
  useEffect(() => {
    loadApplications();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setPage(1);
      setFilters((f) => ({ ...f, search: value || undefined }));
    }, 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_test_case(formData);
      setShowCreate(false);
      setFormData({ application_id: '', name: '' });
      setToast('Test case created successfully');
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
      await update_test_case(editItem.id, editData);
      setEditItem(null);
      setToast('Test case updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TestCaseResponse) => {
    if (!window.confirm(`Delete test case "${item.name}"?`)) return;
    try {
      await delete_test_case(item.id);
      setToast('Test case deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: TestCaseResponse) => {
    setEditItem(item);
    setEditData({
      name: item.name,
      description: item.description || '',
      steps: item.steps || '',
      expected_result: item.expected_result || '',
      result: item.result,
      executed_by: item.executed_by || '',
      notes: item.notes || '',
    });
  };
  const columns: Column<TestCaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'application_name', header: 'Application' },
    { key: 'result', header: 'Result', render: (v) => <span className={`pill ${resultColors[v as TestResult]}`}>{String(v)}</span> },
    { key: 'executed_by', header: 'Executed By', render: (v) => String(v || '-') },
    { key: 'executed_at', header: 'Executed At', render: (v) => v ? new Date(String(v)).toLocaleDateString() : '-' },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Test Case</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search test cases..."
          onChange={(e) => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.application_id || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, application_id: e.target.value || undefined })); }}
        >
          <option value="">All Applications</option>
          {applications.map((app) => (
            <option key={app.id} value={app.id}>{app.name}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.result || ''}
          onChange={(e) => { setPage(1); setFilters((f) => ({ ...f, result: e.target.value as TestResult || undefined })); }}
        >
          <option value="">All Results</option>
          {TEST_RESULT_OPTIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading test cases...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No test cases found</div>
            <div className="empty-state-text">No test cases match your current filters</div>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Test Case</button>
          </div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              onRowClick={(row) => navigate(`/test-cases/${row.id}`)}
              actions={(row) => (
                <>
                  <button className="btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                  <button className="btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
                </>
              )}
            />
            <div className="pagination">
              <div className="pagination-info">Showing {items.length} of {total} test cases</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Test Case</h2>
              <button className="modal-close" onClick={() => setShowCreate(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Application <span className="required">*</span></label>
                <select className="form-select" value={formData.application_id} onChange={(e) => setFormData({ ...formData, application_id: e.target.value })}>
                  <option value="">Select application</option>
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>{app.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Steps</label>
                <textarea className="form-textarea" value={formData.steps || ''} onChange={(e) => setFormData({ ...formData, steps: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Result</label>
                <textarea className="form-textarea" value={formData.expected_result || ''} onChange={(e) => setFormData({ ...formData, expected_result: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !formData.application_id || !formData.name} onClick={handleCreate}>
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Case</h2>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={editData.name || ''} onChange={(e) => setEditData({ ...editData, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editData.description || ''} onChange={(e) => setEditData({ ...editData, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Steps</label>
                <textarea className="form-textarea" value={editData.steps || ''} onChange={(e) => setEditData({ ...editData, steps: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Expected Result</label>
                <textarea className="form-textarea" value={editData.expected_result || ''} onChange={(e) => setEditData({ ...editData, expected_result: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Result <span className="required">*</span></label>
                <select className="form-select" value={editData.result || 'pending'} onChange={(e) => setEditData({ ...editData, result: e.target.value as TestResult })}>
                  {TEST_RESULT_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Executed By</label>
                <input className="form-input" value={editData.executed_by || ''} onChange={(e) => setEditData({ ...editData, executed_by: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editData.notes || ''} onChange={(e) => setEditData({ ...editData, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}