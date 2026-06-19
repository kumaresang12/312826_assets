import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_case, update_test_case, list_test_suites, create_test_execution } from '../api-client';
import type { TestCase, TestCaseUpdate, TestSuite, Priority, TestType, TestExecutionCreate, Result } from '../types';
import { PRIORITY_OPTIONS, TEST_TYPE_OPTIONS, RESULT_OPTIONS } from '../types';
function formatDate(d: string): string {
  const date = new Date(d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' ' + date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function getPriorityPill(p: string): string {
  switch (p) {
    case 'critical': return 'pill-red';
    case 'high': return 'pill-orange';
    case 'medium': return 'pill-blue';
    case 'low': return 'pill-gray';
    default: return 'pill-gray';
  }
}
function getTypePill(t: string): string {
  switch (t) {
    case 'unit': return 'pill-purple';
    case 'integration': return 'pill-teal';
    case 'functional': return 'pill-blue';
    case 'performance': return 'pill-orange';
    case 'acceptance': return 'pill-green';
    default: return 'pill-gray';
  }
}
export default function TestCaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TestCase | null>(null);
  const [suites, setSuites] = useState<TestSuite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showExecModal, setShowExecModal] = useState(false);
  const [form, setForm] = useState<TestCaseUpdate>({});
  const [execForm, setExecForm] = useState<TestExecutionCreate>({ test_case_id: '', result: 'passed', executed_by: '', executed_at: '' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const loadSuites = async () => {
      try {
        const res = await list_test_suites({ page_size: 100 });
        setSuites(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadSuites();
  }, []);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const res = await get_test_case(id);
        setItem(res);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const openEdit = () => {
    if (!item) return;
    setForm({ test_suite_id: item.test_suite_id, title: item.title, description: item.description, preconditions: item.preconditions, steps: item.steps, expected_result: item.expected_result, priority: item.priority, test_type: item.test_type });
    setShowEditModal(true);
  };
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_test_case(id, form);
      setItem(updated);
      setShowEditModal(false);
      setToast('Test case updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const openExecModal = () => {
    if (!id) return;
    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setExecForm({ test_case_id: id, result: 'passed', executed_by: '', executed_at: localIso, duration_ms: undefined, environment: '', notes: '' });
    setShowExecModal(true);
  };
  const handleExecSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await create_test_execution({ ...execForm, executed_at: new Date(execForm.executed_at).toISOString() });
      setShowExecModal(false);
      setToast('Execution recorded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-secondary" onClick={() => navigate(-1)}>Go Back</button></div>;
  if (!item) return null;
  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="page-title">{item.title}</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>{item.test_case_number} • {item.test_suite_name}</p>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
          <button className="btn btn-primary" onClick={openExecModal}>Record Execution</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-section">
            <div className="detail-label">Priority</div>
            <span className={`pill ${getPriorityPill(item.priority)}`}>{item.priority}</span>
          </div>
          <div className="detail-section">
            <div className="detail-label">Test Type</div>
            <span className={`pill ${getTypePill(item.test_type)}`}>{item.test_type}</span>
          </div>
          <div className="detail-section">
            <div className="detail-label">Created</div>
            <div className="detail-value">{formatDate(item.created_at)}</div>
          </div>
          <div className="detail-section">
            <div className="detail-label">Updated</div>
            <div className="detail-value">{formatDate(item.updated_at)}</div>
          </div>
        </div>
        {item.description && (
          <div className="detail-section">
            <div className="detail-label">Description</div>
            <div className="detail-value">{item.description}</div>
          </div>
        )}
        {item.preconditions && (
          <div className="detail-section">
            <div className="detail-label">Preconditions</div>
            <div className="detail-value">{item.preconditions}</div>
          </div>
        )}
        <div className="detail-section">
          <div className="detail-label">Steps</div>
          <div className="detail-value">{item.steps}</div>
        </div>
        <div className="detail-section">
          <div className="detail-label">Expected Result</div>
          <div className="detail-value">{item.expected_result}</div>
        </div>
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Test Case</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label required">Test Suite</label>
                <select className="form-select" value={form.test_suite_id || ''} onChange={(e) => setForm({ ...form, test_suite_id: e.target.value })} required>
                  {suites.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" type="text" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} required maxLength={200} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value || null })} maxLength={2000} />
              </div>
              <div className="form-group">
                <label className="form-label">Preconditions</label>
                <textarea className="form-textarea" value={form.preconditions || ''} onChange={(e) => setForm({ ...form, preconditions: e.target.value || null })} maxLength={1000} />
              </div>
              <div className="form-group">
                <label className="form-label required">Steps</label>
                <textarea className="form-textarea" value={form.steps || ''} onChange={(e) => setForm({ ...form, steps: e.target.value })} required maxLength={5000} style={{ minHeight: '100px' }} />
              </div>
              <div className="form-group">
                <label className="form-label required">Expected Result</label>
                <textarea className="form-textarea" value={form.expected_result || ''} onChange={(e) => setForm({ ...form, expected_result: e.target.value })} required maxLength={2000} />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority || ''} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITY_OPTIONS.map((p) => (<option key={p} value={p}>{p}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Test Type</label>
                <select className="form-select" value={form.test_type || ''} onChange={(e) => setForm({ ...form, test_type: e.target.value as TestType })}>
                  {TEST_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t}</option>))}
                </select>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showExecModal && (
        <div className="modal-overlay" onClick={() => setShowExecModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Record Execution</h2>
              <button className="modal-close" onClick={() => setShowExecModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleExecSubmit}>
              <div className="form-group">
                <label className="form-label required">Result</label>
                <select className="form-select" value={execForm.result} onChange={(e) => setExecForm({ ...execForm, result: e.target.value as Result })}>
                  {RESULT_OPTIONS.map((r) => (<option key={r} value={r}>{r}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Executed By</label>
                <input className="form-input" type="text" value={execForm.executed_by} onChange={(e) => setExecForm({ ...execForm, executed_by: e.target.value })} required maxLength={100} />
              </div>
              <div className="form-group">
                <label className="form-label required">Executed At</label>
                <input className="form-input" type="datetime-local" value={execForm.executed_at} onChange={(e) => setExecForm({ ...execForm, executed_at: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Duration (ms)</label>
                <input className="form-input" type="number" min="0" value={execForm.duration_ms ?? ''} onChange={(e) => setExecForm({ ...execForm, duration_ms: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Environment</label>
                <input className="form-input" type="text" value={execForm.environment || ''} onChange={(e) => setExecForm({ ...execForm, environment: e.target.value || null })} maxLength={50} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={execForm.notes || ''} onChange={(e) => setExecForm({ ...execForm, notes: e.target.value || null })} maxLength={2000} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowExecModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Record'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}