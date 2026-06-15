import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_playwright_test, update_playwright_test } from '../api-client';
import type { PlaywrightTestResponse, PlaywrightTestUpdate, Category, Priority, EstimatedComplexity, MigrationStatus } from '../types';
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS, ESTIMATED_COMPLEXITY_OPTIONS, MIGRATION_STATUS_OPTIONS } from '../types';

export default function PlaywrightTestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PlaywrightTestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PlaywrightTestUpdate>({});
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [tagInput, setTagInput] = useState('');

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try { const d = await get_playwright_test(id); setItem(d); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEdit = () => {
    if (!item) return;
    setForm({ name: item.name, description: item.description || '', category: item.category, priority: item.priority, source_code: item.source_code, assertions_count: item.assertions_count, has_async_await: item.has_async_await, estimated_complexity: item.estimated_complexity, migration_status: item.migration_status, tags: item.tags });
    setTagInput('');
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    if (!id) return;
    try { await update_playwright_test(id, form); setModalOpen(false); load(); setToast({ msg: 'Test updated', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const addTag = () => { if (tagInput.trim() && !form.tags?.includes(tagInput.trim())) { setForm({ ...form, tags: [...(form.tags || []), tagInput.trim()] }); setTagInput(''); } };
  const removeTag = (t: string) => setForm({ ...form, tags: form.tags?.filter(x => x !== t) });

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error || !item) return <div className="empty-state"><div className="empty-title">Error</div><div className="empty-text">{error || 'Not found'}</div><button className="btn btn-primary" onClick={() => navigate('/playwright-tests')}>Back</button></div>;

  return (
    <div className="detail-page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{item.name}</h1>
          <div className="detail-meta">
            <span className={`pill ${item.migration_status === 'pending' ? 'pill-gray' : item.migration_status === 'in_progress' ? 'pill-blue' : item.migration_status === 'migrated' ? 'pill-yellow' : 'pill-green'}`}>{item.migration_status.replace('_', ' ')}</span>
            <span className="detail-meta-item">Created: {new Date(item.created_at).toLocaleDateString()}</span>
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
            <div className="detail-field"><div className="detail-field-label">Priority</div><div className="detail-field-value"><span className={`pill ${item.priority === 'high' ? 'pill-red' : item.priority === 'medium' ? 'pill-orange' : 'pill-yellow'}`}>{item.priority}</span></div></div>
            <div className="detail-field"><div className="detail-field-label">Complexity</div><div className="detail-field-value">{item.estimated_complexity}</div></div>
            <div className="detail-field"><div className="detail-field-label">Assertions</div><div className="detail-field-value">{item.assertions_count}</div></div>
            <div className="detail-field"><div className="detail-field-label">Async/Await</div><div className="detail-field-value">{item.has_async_await ? 'Yes' : 'No'}</div></div>
            <div className="detail-field"><div className="detail-field-label">File Path</div><div className="detail-field-value">{item.source_file_path}</div></div>
          </div>
          {item.description && <div style={{ marginTop: 16 }}><div className="detail-field-label">Description</div><div className="detail-field-value">{item.description}</div></div>}
          {item.tags.length > 0 && <div style={{ marginTop: 16 }}><div className="detail-field-label">Tags</div><div className="tags-container">{item.tags.map(t => <span key={t} className="tag">{t}</span>)}</div></div>}
        </div>
      </div>
      <div className="detail-section">
        <h3 className="detail-section-title">Source Code</h3>
        <div className="code-block">{item.source_code}</div>
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Test</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Name</label><input className="form-input" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={form.category || ''} onChange={e => setForm({ ...form, category: e.target.value as Category })}>{CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Priority</label><select className="form-select" value={form.priority || ''} onChange={e => setForm({ ...form, priority: e.target.value as Priority })}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Migration Status</label><select className="form-select" value={form.migration_status || ''} onChange={e => setForm({ ...form, migration_status: e.target.value as MigrationStatus })}>{MIGRATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Complexity</label><select className="form-select" value={form.estimated_complexity || ''} onChange={e => setForm({ ...form, estimated_complexity: e.target.value as EstimatedComplexity })}>{ESTIMATED_COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Source Code</label><textarea className="form-textarea code" value={form.source_code || ''} onChange={e => setForm({ ...form, source_code: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Tags</label>
                <div className="multi-input-container">{form.tags?.map(t => <span key={t} className="multi-input-tag">{t}<button onClick={() => removeTag(t)}>×</button></span>)}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><input className="form-input" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())} /><button className="btn btn-sm btn-secondary" type="button" onClick={addTag}>Add</button></div>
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