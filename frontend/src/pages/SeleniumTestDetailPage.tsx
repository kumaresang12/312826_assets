import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_selenium_test, update_selenium_test } from '../api-client';
import type { SeleniumTestResponse, SeleniumTestUpdate, Category, SeleniumTestStatus, WaitStrategy } from '../types';
import { CATEGORY_OPTIONS, SELENIUM_TEST_STATUS_OPTIONS, WAIT_STRATEGY_OPTIONS } from '../types';

export default function SeleniumTestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<SeleniumTestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<SeleniumTestUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try { const d = await get_selenium_test(id); setItem(d); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({ name: item.name, description: item.description || '', category: item.category, class_name: item.class_name, method_name: item.method_name || '', source_code: item.source_code || '', wait_strategy: item.wait_strategy, retry_enabled: item.retry_enabled, status: item.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try { await update_selenium_test(id, form); setModalOpen(false); load(); setToast({ msg: 'Test updated', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error || !item) return <div className="empty-state"><div className="empty-title">Error</div><div className="empty-text">{error || 'Not found'}</div><button className="btn btn-primary" onClick={() => navigate('/selenium-tests')}>Back</button></div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{item.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${item.status === 'passing' ? 'pill-green' : item.status === 'failing' ? 'pill-red' : item.status === 'validated' ? 'pill-emerald' : 'pill-gray'}`}>{item.status}</span>
            <span className="detail-meta-item">Class: {item.class_name}</span>
          </div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <button className="btn btn-primary" onClick={openEdit}>Edit</button>
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Details</h3>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-field"><div className="detail-field-label">Category</div><div className="detail-field-value"><span className="pill pill-blue">{item.category.replace('_', ' ')}</span></div></div>
            <div className="detail-field"><div className="detail-field-label">Wait Strategy</div><div className="detail-field-value">{item.wait_strategy}</div></div>
            <div className="detail-field"><div className="detail-field-label">Retry</div><div className="detail-field-value">{item.retry_enabled ? 'Enabled' : 'Disabled'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Exec Time</div><div className="detail-field-value">{item.execution_time_ms ? `${item.execution_time_ms}ms` : 'N/A'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Method</div><div className="detail-field-value">{item.method_name || 'N/A'}</div></div>
            <div className="detail-field"><div className="detail-field-label">Package</div><div className="detail-field-value">{item.package_path || 'N/A'}</div></div>
          </div>
          {item.description && <div style={{ marginTop: 16 }}><div className="detail-field-label">Description</div><div className="detail-field-value">{item.description}</div></div>}
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Source Playwright Test</h3>
        <div className="card">
          <button className="btn btn-secondary" onClick={() => navigate(`/playwright-tests/${item.playwright_test_id}`)}>View: {item.playwright_test_name}</button>
        </div>
      </div>
      {item.source_code && (
        <div className="detail-section">
          <h3 className="detail-section-title">Source Code</h3>
          <div className="code-block">{item.source_code}</div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Test</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={form.category || ''} onChange={e => setForm({ ...form, category: e.target.value as Category })}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as SeleniumTestStatus })}>{SELENIUM_TEST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Wait Strategy</label><select className="form-select" value={form.wait_strategy || ''} onChange={e => setForm({ ...form, wait_strategy: e.target.value as WaitStrategy })}>{WAIT_STRATEGY_OPTIONS.map(w => <option key={w} value={w}>{w}</option>)}</select></div>
              <div className="form-group"><label className="form-checkbox"><input type="checkbox" checked={form.retry_enabled ?? true} onChange={e => setForm({ ...form, retry_enabled: e.target.checked })} />Retry Enabled</label></div>
              <div className="form-group"><label className="form-label">Source Code</label><textarea className="form-textarea code" value={form.source_code || ''} onChange={e => setForm({ ...form, source_code: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}