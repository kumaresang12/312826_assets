import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_test_cases, list_applications, create_test_case, update_test_case, delete_test_case } from '../api-client';
import type { TestCaseResponse, TestCaseCreate, TestCaseUpdate, TestCaseListParams, TestStatus, TestType, ApplicationResponse } from '../types';
import { TEST_STATUS_OPTIONS, TEST_TYPE_OPTIONS } from '../types';
const getStatusPill = (status: TestStatus) => {
  const colors: Record<TestStatus, string> = {
    pending: 'pill-gray', passed: 'pill-green', failed: 'pill-red', blocked: 'pill-yellow'
  };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
};
const TestCasesPage = () => {
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({ search: '', application_id: undefined, status: undefined, test_type: undefined });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<TestCaseResponse | null>(null);
  const [formData, setFormData] = useState<TestCaseCreate>({
    application_id: '', title: '', description: '', test_type: 'unit', preconditions: '', test_steps: '', expected_result: ''
  });
  const [editFormData, setEditFormData] = useState<TestCaseUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: TestCaseListParams) => {
    setLoading(true);
    try {
      const res = await list_test_cases(params);
      setTestCases(res.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadApps();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters.application_id, filters.status, filters.test_type]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
      loadData({ ...filters, search: value });
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_test_case(formData);
      setShowModal(false);
      setFormData({ application_id: '', title: '', description: '', test_type: 'unit', preconditions: '', test_steps: '', expected_result: '' });
      loadData(filters);
      setToast('Test case created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_test_case(editItem.id, editFormData);
      setEditItem(null);
      loadData(filters);
      setToast('Test case updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: TestCaseResponse) => {
    if (!window.confirm(`Delete test case "${item.title}"?`)) return;
    try {
      await delete_test_case(item.id);
      loadData(filters);
      setToast('Test case deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: TestCaseResponse) => {
    setEditItem(item);
    setEditFormData({
      title: item.title, description: item.description || '', test_type: item.test_type,
      status: item.status, preconditions: item.preconditions || '', test_steps: item.test_steps || '',
      expected_result: item.expected_result, actual_result: item.actual_result || ''
    });
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<TestCaseResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'test_type', header: 'Type', render: (v) => <span className="pill pill-blue">{v}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as TestStatus) },
    { key: 'executed_at', header: 'Executed At', render: (v) => v ? new Date(v as string).toLocaleDateString() : '-' }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Test Case</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search test cases..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.application_id || ''} onChange={(e) => setFilters(prev => ({ ...prev, application_id: e.target.value || undefined }))}>
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as TestStatus || undefined }))}>
          <option value="">All Statuses</option>
          {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-input" value={filters.test_type || ''} onChange={(e) => setFilters(prev => ({ ...prev, test_type: e.target.value as TestType || undefined }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={testCases} columns={columns} onEdit={openEdit} onDelete={handleDelete} />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Test Case</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-control" value={formData.application_id} onChange={(e) => setFormData(p => ({ ...p, application_id: e.target.value }))}>
                  <option value="">Select application</option>
                  {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-control" value={formData.title} onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={formData.description} onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-control" value={formData.test_type} onChange={(e) => setFormData(p => ({ ...p, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Preconditions</label>
                <textarea className="form-control" value={formData.preconditions} onChange={(e) => setFormData(p => ({ ...p, preconditions: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Steps</label>
                <textarea className="form-control" value={formData.test_steps} onChange={(e) => setFormData(p => ({ ...p, test_steps: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Expected Result</label>
                <textarea className="form-control" value={formData.expected_result} onChange={(e) => setFormData(p => ({ ...p, expected_result: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Test Case</span>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Application (read-only)</label>
                <input className="form-control" value={editItem.application_name} disabled />
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-control" value={editFormData.title || ''} onChange={(e) => setEditFormData(p => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={editFormData.description || ''} onChange={(e) => setEditFormData(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-control" value={editFormData.test_type || ''} onChange={(e) => setEditFormData(p => ({ ...p, test_type: e.target.value as TestType }))}>
                  {TEST_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editFormData.status || ''} onChange={(e) => setEditFormData(p => ({ ...p, status: e.target.value as TestStatus }))}>
                  {TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Preconditions</label>
                <textarea className="form-control" value={editFormData.preconditions || ''} onChange={(e) => setEditFormData(p => ({ ...p, preconditions: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Steps</label>
                <textarea className="form-control" value={editFormData.test_steps || ''} onChange={(e) => setEditFormData(p => ({ ...p, test_steps: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Expected Result</label>
                <textarea className="form-control" value={editFormData.expected_result || ''} onChange={(e) => setEditFormData(p => ({ ...p, expected_result: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Result</label>
                <textarea className="form-control" value={editFormData.actual_result || ''} onChange={(e) => setEditFormData(p => ({ ...p, actual_result: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default TestCasesPage;