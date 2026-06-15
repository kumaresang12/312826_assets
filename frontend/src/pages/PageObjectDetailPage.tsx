import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_page_object, update_page_object } from '../api-client';
import type { PageObjectResponse, PageObjectUpdate, ComponentType, PageObjectStatus } from '../types';
import { COMPONENT_TYPE_OPTIONS, PAGE_OBJECT_STATUS_OPTIONS } from '../types';

export default function PageObjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PageObjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PageObjectUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [methodInput, setMethodInput] = useState('');

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try { const d = await get_page_object(id); setItem(d); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({ name: item.name, description: item.description || '', component_type: item.component_type, class_name: item.class_name, package_path: item.package_path || '', source_code: item.source_code || '', methods: item.methods, locators: item.locators, status: item.status });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try { await update_page_object(id, form); setModalOpen(false); load(); setToast({ msg: 'Page object updated', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const addMethod = () => { if (methodInput.trim() && !form.methods?.includes(methodInput.trim())) { setForm({ ...form, methods: [...(form.methods || []), methodInput.trim()] }); setMethodInput(''); } };
  const removeMethod = (m: string) => setForm({ ...form, methods: form.methods?.filter(x => x !== m) });

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error || !item) return <div className="empty-state"><div className="empty-title">Error</div><div className="empty-text">{error || 'Not found'}</div><button className="btn btn-primary" onClick={() => navigate('/page-objects')}>Back</button></div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{item.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${item.status === 'draft' ? 'pill-gray' : item.status === 'implemented' ? 'pill-blue' : item.status === 'tested' ? 'pill-yellow' : 'pill-green'}`}>{item.status}</span>
            <span className="detail-meta-item">Reused {item.reuse_count} times</span>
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
            <div className="detail-field"><div className="detail-field-label">Type</div><div className="detail-field-value"><span className="pill pill-purple">{item.component_type}</span></div></div>
            <div className="detail-field"><div className="detail-field-label">Class Name</div><div className="detail-field-value">{item.class_name}</div></div>
            <div className="detail-field"><div className="detail-field-label">Package Path</div><div className="detail-field-value">{item.package_path || 'N/A'}</div></div>
          </div>
          {item.description && <div style={{ marginTop: 16 }}><div className="detail-field-label">Description</div><div className="detail-field-value">{item.description}</div></div>}
        </div>
      </div>
      {item.methods.length > 0 && (
        <div className="detail-section">
          <h3 className="detail-section-title">Methods</h3>
          <div className="card"><div className="tags-container">{item.methods.map(m => <span key={m} className="tag">{m}</span>)}</div></div>
        </div>
      )}
      {Object.keys(item.locators).length > 0 && (
        <div className="detail-section">
          <h3 className="detail-section-title">Locators</h3>
          <div className="card">
            <table className="data-table">
              <thead><tr><th>Name</th><th>Selector</th></tr></thead>
              <tbody>{Object.entries(item.locators).map(([k, v]) => <tr key={k}><td>{k}</td><td style={{ fontFamily: 'monospace' }}>{v}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
      {item.source_code && (
        <div className="detail-section">
          <h3 className="detail-section-title">Source Code</h3>
          <div className="code-block">{item.source_code}</div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Page Object</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Type</label><select className="form-select" value={form.component_type || ''} onChange={e => setForm({ ...form, component_type: e.target.value as ComponentType })}>{COMPONENT_TYPE_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || ''} onChange={e => setForm({ ...form, status: e.target.value as PageObjectStatus })}>{PAGE_OBJECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Class Name</label><input className="form-input" value={form.class_name || ''} onChange={e => setForm({ ...form, class_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Source Code</label><textarea className="form-textarea code" value={form.source_code || ''} onChange={e => setForm({ ...form, source_code: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Methods</label>
                <div className="multi-input-container">{form.methods?.map(m => <span key={m} className="multi-input-tag">{m}<button onClick={() => removeMethod(m)}>×</button></span>)}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><input className="form-input" value={methodInput} onChange={e => setMethodInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addMethod())} /><button className="btn btn-sm btn-secondary" type="button" onClick={addMethod}>Add</button></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>Update</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}