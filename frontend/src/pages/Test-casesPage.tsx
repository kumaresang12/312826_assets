import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_test_cases, list_test_suites, create_test_case, update_test_case, delete_test_case } from '../api-client';
import { TestCaseResponse, TestCaseCreate, TestCaseUpdate, TestCaseListParams, TestSuiteResponse, PRIORITY_OPTIONS, TEST_TYPE_OPTIONS, HTTP_METHOD_OPTIONS, Priority, TestType, HttpMethod } from '../types';
export default function TestCasesPage() {
  const [data, setData] = useState<TestCaseResponse[]>([]);
  const [suites, setSuites] = useState<TestSuiteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<TestCaseListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<TestCaseResponse | null>(null);
  const [form, setForm] = useState<TestCaseCreate>({ name: '', test_suite_id: '', test_type: 'functional', priority: 'P1' });
  const [submitting, setSubmitting] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadSuites = async () => {
      try {
        const res = await list_test_suites({ page_size: 100 });
        setSuites(res.items);
      } catch { /* ignore */ }
    };
    loadSuites();
  }, []);
  const loadData = async (params: TestCaseListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_test_cases(params);
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', test_suite_id: suites[0]?.id || '', test_type: 'functional', priority: 'P1', timeout_seconds: 30, retry_count: 0 });
    setModalOpen(true);
  };
  const openEditModal = (item: TestCaseResponse) => {
    setEditItem(item);
    setForm({
      name: item.name, description: item.description || '', test_suite_id: item.test_suite_id, test_type: item.test_type, priority: item.priority,
      endpoint_url: item.endpoint_url || '', http_method: item.http_method || undefined, expected_status_code: item.expected_status_code || undefined,
      request_headers: item.request_headers || undefined, request_body: item.request_body || '', assertions: item.assertions, timeout_seconds: item.timeout_seconds, retry_count: item.retry_count
    });
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setEditItem(null);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: TestCaseUpdate = { ...form };
        delete (updateData as Record<string, unknown>)['test_suite_id'];
        const updated = await update_test_case(editItem.id, updateData);
        setData((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setToast('Test case updated');
      } else {
        const created = await create_test_case(form);
        setData((prev) => [created, ...prev]);
        setToast('Test case created');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (item: TestCaseResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_test_case(item.id);
      setData((prev) => prev.filter((i) => i.id !== item.id));
      setToast('Test case deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<TestCaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'test_suite_name', header: 'Suite' },
    { key: 'test_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'http_method', header: 'Method', render: (v) => v ? <span className="tag">{String(v)}</span> : '-' },
    { key: 'endpoint_url', header: 'Endpoint', render: (v) => v ? String(v).substring(0, 30) + (String(v).length > 30 ? '...' : '') : '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Test Cases</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Test Case</button>
      </div>
      {error && <div className="error-message">{error}</div>}
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.test_suite_id || ''} onChange={(e) => setFilters((prev) => ({ ...prev, test_suite_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Suites</option>
          {suites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="filter-select" value={filters.test_type || ''} onChange={(e) => setFilters((prev) => ({ ...prev, test_type: (e.target.value as TestType) || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => setFilters((prev) => ({ ...prev, priority: (e.target.value as Priority) || undefined, page: 1 }))}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={data} columns={columns} loading={loading} onEdit={openEditModal} onDelete={handleDelete} emptyMessage="No test cases found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Showing {data.length} of {total} items</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Test Case' : 'Create Test Case'}</h2><button className="modal-close" onClick={closeModal}>&times;</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                {!editItem && (
                  <div className="form-group"><label className="form-label required">Test Suite</label><select className="form-select" value={form.test_suite_id} onChange={(e) => setForm({ ...form, test_suite_id: e.target.value })} required>{suites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
                )}
                <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" value={form.test_type} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })} required>{TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} required>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Endpoint URL</label><input type="text" className="form-input" value={form.endpoint_url || ''} onChange={(e) => setForm({ ...form, endpoint_url: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">HTTP Method</label><select className="form-select" value={form.http_method || ''} onChange={(e) => setForm({ ...form, http_method: (e.target.value as HttpMethod) || undefined })}><option value="">Select method</option>{HTTP_METHOD_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Expected Status Code</label><input type="number" className="form-input" value={form.expected_status_code || ''} onChange={(e) => setForm({ ...form, expected_status_code: e.target.value ? Number(e.target.value) : undefined })} min={100} max={599} /></div>
                <div className="form-group"><label className="form-label">Request Headers (JSON)</label><textarea className="form-textarea mono" value={form.request_headers ? JSON.stringify(form.request_headers, null, 2) : '{}'} onChange={(e) => { try { setForm({ ...form, request_headers: JSON.parse(e.target.value) }); } catch { /* ignore */ } }} /></div>
                <div className="form-group"><label className="form-label">Request Body</label><textarea className="form-textarea mono" value={form.request_body || ''} onChange={(e) => setForm({ ...form, request_body: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Assertions (comma separated)</label><input type="text" className="form-input" value={(form.assertions || []).join(', ')} onChange={(e) => setForm({ ...form, assertions: e.target.value.split(',').map((a) => a.trim()).filter(Boolean) })} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Timeout (seconds)</label><input type="number" className="form-input" value={form.timeout_seconds || 30} onChange={(e) => setForm({ ...form, timeout_seconds: Number(e.target.value) })} min={1} max={300} /></div>
                  <div className="form-group"><label className="form-label">Retry Count</label><input type="number" className="form-input" value={form.retry_count || 0} onChange={(e) => setForm({ ...form, retry_count: Number(e.target.value) })} min={0} max={5} /></div>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}