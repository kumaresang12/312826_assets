import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_test_suite, update_test_suite, list_test_cases, create_test_case, update_test_case, delete_test_case } from '../api-client';
import { TestSuiteResponse, TestSuiteUpdate, TestCaseResponse, TestCaseCreate, TestCaseUpdate, PRIORITY_OPTIONS, SUITE_STATUS_OPTIONS, TEST_TYPE_OPTIONS, HTTP_METHOD_OPTIONS, Priority, SuiteStatus, TestType, HttpMethod } from '../types';
export default function TestSuiteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [suite, setSuite] = useState<TestSuiteResponse | null>(null);
  const [testCases, setTestCases] = useState<TestCaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [suiteModalOpen, setSuiteModalOpen] = useState(false);
  const [suiteForm, setSuiteForm] = useState<TestSuiteUpdate>({});
  const [caseModalOpen, setCaseModalOpen] = useState(false);
  const [editCase, setEditCase] = useState<TestCaseResponse | null>(null);
  const [caseForm, setCaseForm] = useState<TestCaseCreate>({ name: '', test_suite_id: '', test_type: 'functional', priority: 'P1' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const [suiteData, casesData] = await Promise.all([get_test_suite(id), list_test_cases({ test_suite_id: id, page_size: 100 })]);
        setSuite(suiteData);
        setTestCases(casesData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openSuiteEditModal = () => {
    if (!suite) return;
    setSuiteForm({ name: suite.name, description: suite.description || '', priority: suite.priority, status: suite.status, tags: suite.tags });
    setSuiteModalOpen(true);
  };
  const handleSuiteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_test_suite(id, suiteForm);
      setSuite(updated);
      setSuiteModalOpen(false);
      setToast('Test suite updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openCaseCreateModal = () => {
    setEditCase(null);
    setCaseForm({ name: '', test_suite_id: id || '', test_type: 'functional', priority: 'P1', timeout_seconds: 30, retry_count: 0 });
    setCaseModalOpen(true);
  };
  const openCaseEditModal = (item: TestCaseResponse) => {
    setEditCase(item);
    setCaseForm({
      name: item.name, description: item.description || '', test_suite_id: item.test_suite_id, test_type: item.test_type, priority: item.priority,
      endpoint_url: item.endpoint_url || '', http_method: item.http_method || undefined, expected_status_code: item.expected_status_code || undefined,
      request_headers: item.request_headers || undefined, request_body: item.request_body || '', assertions: item.assertions, timeout_seconds: item.timeout_seconds, retry_count: item.retry_count
    });
    setCaseModalOpen(true);
  };
  const handleCaseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editCase) {
        const updateData: TestCaseUpdate = { ...caseForm };
        delete (updateData as Record<string, unknown>)['test_suite_id'];
        const updated = await update_test_case(editCase.id, updateData);
        setTestCases((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        setToast('Test case updated');
      } else {
        const created = await create_test_case(caseForm);
        setTestCases((prev) => [created, ...prev]);
        setToast('Test case created');
      }
      setCaseModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleCaseDelete = async (item: TestCaseResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_test_case(item.id);
      setTestCases((prev) => prev.filter((c) => c.id !== item.id));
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
  const caseColumns: Column<TestCaseResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'test_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    { key: 'http_method', header: 'Method', render: (v) => v ? <span className="tag">{String(v)}</span> : '-' },
    { key: 'endpoint_url', header: 'Endpoint', render: (v) => v ? String(v).substring(0, 40) + (String(v).length > 40 ? '...' : '') : '-' },
  ];
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!suite) return <div className="error-message">Test suite not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{suite.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openSuiteEditModal}>Edit</button>
        </div>
      </div>
      <div className="card detail-card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Priority</div><div className="detail-value"><span className={`pill pill-${suite.priority.toLowerCase()}`}>{suite.priority}</span></div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${suite.status}`}>{suite.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Test Cases</div><div className="detail-value">{suite.test_case_count}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(suite.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(suite.updated_at).toLocaleString()}</div></div>
          {suite.tags.length > 0 && <div className="detail-item"><div className="detail-label">Tags</div><div className="detail-value">{suite.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div></div>}
        </div>
        {suite.description && <div style={{ marginTop: '1rem' }}><div className="detail-label">Description</div><p>{suite.description}</p></div>}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem' }}>
        <h2 className="section-title">Test Cases</h2>
        <button className="btn btn-primary" onClick={openCaseCreateModal}>+ Add Test Case</button>
      </div>
      <div className="card">
        <DataTable data={testCases} columns={caseColumns} onEdit={openCaseEditModal} onDelete={handleCaseDelete} emptyMessage="No test cases in this suite." />
      </div>
      {suiteModalOpen && (
        <div className="modal-overlay" onClick={() => setSuiteModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Test Suite</h2><button className="modal-close" onClick={() => setSuiteModalOpen(false)}>&times;</button></div>
            <form onSubmit={handleSuiteSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={suiteForm.name || ''} onChange={(e) => setSuiteForm({ ...suiteForm, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={suiteForm.description || ''} onChange={(e) => setSuiteForm({ ...suiteForm, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={suiteForm.priority || ''} onChange={(e) => setSuiteForm({ ...suiteForm, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={suiteForm.status || ''} onChange={(e) => setSuiteForm({ ...suiteForm, status: e.target.value as SuiteStatus })}>{SUITE_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Tags</label><input type="text" className="form-input" value={(suiteForm.tags || []).join(', ')} onChange={(e) => setSuiteForm({ ...suiteForm, tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setSuiteModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {caseModalOpen && (
        <div className="modal-overlay" onClick={() => setCaseModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editCase ? 'Edit Test Case' : 'Create Test Case'}</h2><button className="modal-close" onClick={() => setCaseModalOpen(false)}>&times;</button></div>
            <form onSubmit={handleCaseSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={caseForm.name} onChange={(e) => setCaseForm({ ...caseForm, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={caseForm.description || ''} onChange={(e) => setCaseForm({ ...caseForm, description: e.target.value })} /></div>
                <div className="form-group"><label className="form-label required">Test Type</label><select className="form-select" value={caseForm.test_type} onChange={(e) => setCaseForm({ ...caseForm, test_type: e.target.value as TestType })} required>{TEST_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={caseForm.priority} onChange={(e) => setCaseForm({ ...caseForm, priority: e.target.value as Priority })} required>{PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Endpoint URL</label><input type="text" className="form-input" value={caseForm.endpoint_url || ''} onChange={(e) => setCaseForm({ ...caseForm, endpoint_url: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">HTTP Method</label><select className="form-select" value={caseForm.http_method || ''} onChange={(e) => setCaseForm({ ...caseForm, http_method: (e.target.value as HttpMethod) || undefined })}><option value="">Select method</option>{HTTP_METHOD_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Expected Status Code</label><input type="number" className="form-input" value={caseForm.expected_status_code || ''} onChange={(e) => setCaseForm({ ...caseForm, expected_status_code: e.target.value ? Number(e.target.value) : undefined })} min={100} max={599} /></div>
                <div className="form-group"><label className="form-label">Request Headers (JSON)</label><textarea className="form-textarea mono" value={caseForm.request_headers ? JSON.stringify(caseForm.request_headers, null, 2) : '{}'} onChange={(e) => { try { setCaseForm({ ...caseForm, request_headers: JSON.parse(e.target.value) }); } catch { /* ignore */ } }} /></div>
                <div className="form-group"><label className="form-label">Request Body</label><textarea className="form-textarea mono" value={caseForm.request_body || ''} onChange={(e) => setCaseForm({ ...caseForm, request_body: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Assertions (comma separated)</label><input type="text" className="form-input" value={(caseForm.assertions || []).join(', ')} onChange={(e) => setCaseForm({ ...caseForm, assertions: e.target.value.split(',').map((a) => a.trim()).filter(Boolean) })} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Timeout (seconds)</label><input type="number" className="form-input" value={caseForm.timeout_seconds || 30} onChange={(e) => setCaseForm({ ...caseForm, timeout_seconds: Number(e.target.value) })} min={1} max={300} /></div>
                  <div className="form-group"><label className="form-label">Retry Count</label><input type="number" className="form-input" value={caseForm.retry_count || 0} onChange={(e) => setCaseForm({ ...caseForm, retry_count: Number(e.target.value) })} min={0} max={5} /></div>
                </div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setCaseModalOpen(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}