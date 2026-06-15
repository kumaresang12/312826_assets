import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_test_case, update_test_case, list_test_executions } from '../api-client';
import type { TestCase, TestCaseUpdate, TestExecution } from '../types';
import { CATEGORY_OPTIONS, MIGRATION_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';
export default function TestCaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<TestCase | null>(null);
  const [executions, setExecutions] = useState<TestExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TestCaseUpdate>({});
  const [activeTab, setActiveTab] = useState<'details' | 'executions'>('details');
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const tc = await get_test_case(id);
        setItem(tc);
        setForm({ name: tc.name, description: tc.description, category: tc.category, priority: tc.priority, migration_status: tc.migration_status, selenium_file_path: tc.selenium_file_path, assertion_count: tc.assertion_count, tags: tc.tags, notes: tc.notes });
        const execs = await list_test_executions({ test_case_id: id, page_size: 50 });
        setExecutions(execs.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    try { const updated = await update_test_case(id, form); setItem(updated); setShowModal(false); setToast('Test case updated'); }
    catch (e) { setToast((e as Error).message); }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error || !item) return <div className="card"><p style={{ color: 'var(--error)' }}>Error: {error || 'Not found'}</p></div>;
  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Test Cases</button>
      <div className="page-header">
        <div><h1 className="page-title">{item.name}</h1><p className="page-subtitle">Test ID: {item.test_id}</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>Edit</button>
      </div>
      <div className="tabs">
        <button className={`tab ${activeTab === 'details' ? 'active' : ''}`} onClick={() => setActiveTab('details')}>Details</button>
        <button className={`tab ${activeTab === 'executions' ? 'active' : ''}`} onClick={() => setActiveTab('executions')}>Executions ({executions.length})</button>
      </div>
      {activeTab === 'details' && (
        <div className="detail-grid">
          <div className="card">
            <div className="detail-section"><div className="detail-section-title">Basic Information</div>
              <div className="detail-row"><span className="detail-label">Category</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{item.category.replace(/_/g, ' ')}</span></div>
              <div className="detail-row"><span className="detail-label">Priority</span><span className={`pill pill-${item.priority}`}>{item.priority.toUpperCase()}</span></div>
              <div className="detail-row"><span className="detail-label">Migration Status</span><span className={`pill pill-${item.migration_status.replace('_', '-')}`}>{item.migration_status.replace(/_/g, ' ')}</span></div>
              <div className="detail-row"><span className="detail-label">Assertion Count</span><span className="detail-value">{item.assertion_count}</span></div>
            </div>
          </div>
          <div className="card">
            <div className="detail-section"><div className="detail-section-title">File Paths</div>
              <div className="detail-row"><span className="detail-label">Playwright</span><code style={{ fontSize: '12px' }}>{item.playwright_file_path}</code></div>
              <div className="detail-row"><span className="detail-label">Selenium</span><span className="detail-value">{item.selenium_file_path || '-'}</span></div>
            </div>
            <div className="detail-section"><div className="detail-section-title">Tags</div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>{item.tags.length > 0 ? item.tags.map(t => <span key={t} className="pill pill-info">{t}</span>) : <span className="detail-value">No tags</span>}</div>
            </div>
          </div>
          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="detail-section"><div className="detail-section-title">Description</div><p>{item.description || 'No description'}</p></div>
            {item.notes && <div className="detail-section"><div className="detail-section-title">Notes</div><p>{item.notes}</p></div>}
            <div className="detail-section"><div className="detail-section-title">Timestamps</div>
              <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{new Date(item.created_at).toLocaleString()}</span></div>
              <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{new Date(item.updated_at).toLocaleString()}</span></div>
            </div>
          </div>
        </div>
      )}
      {activeTab === 'executions' && (
        <div className="card">
          {executions.length === 0 ? (<div className="empty-state"><div className="empty-icon">▶️</div><h3 className="empty-title">No Executions</h3></div>) : (
            <table className="data-table">
              <thead><tr><th>Execution #</th><th>Framework</th><th>Status</th><th>Browser</th><th>Duration</th><th>Executed At</th></tr></thead>
              <tbody>{executions.map(e => (<tr key={e.id} onClick={() => navigate(`/executions/${e.id}`)} style={{ cursor: 'pointer' }}><td>{e.execution_number}</td><td><span className={`pill pill-${e.framework}`}>{e.framework}</span></td><td><span className={`pill pill-${e.status}`}>{e.status}</span></td><td>{e.browser}</td><td>{e.duration_ms}ms</td><td>{new Date(e.executed_at).toLocaleString()}</td></tr>))}</tbody>
            </table>
          )}
        </div>
      )}
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">Edit Test Case</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Category</label><select className="form-input" value={form.category || ''} onChange={e => setForm(f => ({ ...f, category: e.target.value as typeof form.category }))}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Priority</label><select className="form-input" value={form.priority || ''} onChange={e => setForm(f => ({ ...f, priority: e.target.value as typeof form.priority }))}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Migration Status</label><select className="form-input" value={form.migration_status || ''} onChange={e => setForm(f => ({ ...f, migration_status: e.target.value as typeof form.migration_status }))}>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Selenium File Path</label><input className="form-input" value={form.selenium_file_path || ''} onChange={e => setForm(f => ({ ...f, selenium_file_path: e.target.value || null }))} /></div>
        <div className="form-group"><label className="form-label">Assertion Count</label><input type="number" className="form-input" value={form.assertion_count || 0} onChange={e => setForm(f => ({ ...f, assertion_count: Number(e.target.value) }))} /></div>
        <div className="form-group"><label className="form-label">Tags</label><input className="form-input" value={(form.tags || []).join(', ')} onChange={e => setForm(f => ({ ...f, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) }))} /></div>
        <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate}>Update</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}