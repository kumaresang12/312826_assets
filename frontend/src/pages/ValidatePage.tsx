import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_extraction_config, update_extraction_config, delete_extraction_config } from '../api-client';
import type { ExtractionConfigResponse, ExtractionConfigUpdateRequest, DocumentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function ExtractionConfigDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [config, setConfig] = useState<ExtractionConfigResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<ExtractionConfigUpdateRequest>({});
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try { const c = await get_extraction_config(id); setConfig(c); setEditForm({ name: c.name, description: c.description || '', document_type: c.document_type, extraction_fields: c.extraction_fields, is_active: c.is_active }); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleUpdate = async () => {
    if (!id) return;
    setProcessing('update');
    try { await update_extraction_config(id, editForm); showToast('Config updated', 'success'); setShowEdit(false); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure?')) return;
    try { await delete_extraction_config(id); navigate('/extraction-configs'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: 200 }} /></div>;
  if (!config) return <div className="card"><p>Config not found</p><button className="btn btn-secondary" onClick={() => navigate('/extraction-configs')}>Back</button></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-ghost" onClick={() => navigate('/extraction-configs')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
          <div><h1>{config.name}</h1><p>Extraction configuration details</p></div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="card-title" style={{ marginBottom: 20 }}>Configuration Details</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Name</div><div className="detail-value">{config.name}</div></div>
          <div className="detail-item"><div className="detail-label">Document Type</div><div className="detail-value" style={{ textTransform: 'capitalize' }}>{config.document_type}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`status-badge ${config.is_active ? 'status-active' : 'status-inactive'}`}><span className="status-dot" />{config.is_active ? 'Active' : 'Inactive'}</span></div></div>
          <div className="detail-item"><div className="detail-label">Version</div><div className="detail-value">{config.version}</div></div>
          <div className="detail-item"><div className="detail-label">Fields Count</div><div className="detail-value">{config.extraction_fields.length}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(config.created_at).toLocaleString()}</div></div>
        </div>
        {config.description && <div style={{ marginTop: 20 }}><div className="detail-label">Description</div><p style={{ color: 'var(--text-secondary)' }}>{config.description}</p></div>}
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="card-title" style={{ marginBottom: 20 }}>Extraction Fields</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {config.extraction_fields.map((field, i) => (
            <div key={i} style={{ padding: 16, background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontWeight: 600 }}>{field.field_name}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{field.field_type} {field.required && <span style={{ color: 'var(--error)' }}>*</span>}</span>
              </div>
              {field.description && <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 8 }}>{field.description}</p>}
              {field.extraction_hints.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{field.extraction_hints.map((h, j) => <span key={j} style={{ padding: '2px 8px', background: 'var(--bg-tertiary)', borderRadius: 12, fontSize: 12 }}>{h}</span>)}</div>}
            </div>
          ))}
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Config</h2><button className="modal-close" onClick={() => setShowEdit(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Document Type</label><select className="input select" value={editForm.document_type || ''} onChange={e => setEditForm({ ...editForm, document_type: e.target.value as DocumentType })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Active</label><label className="toggle-switch"><input type="checkbox" checked={editForm.is_active ?? true} onChange={e => setEditForm({ ...editForm, is_active: e.target.checked })} /><span className="toggle-slider" /></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={processing === 'update'}>{processing === 'update' ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}