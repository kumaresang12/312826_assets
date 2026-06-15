import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_document, update_document, delete_document, trigger_extraction, trigger_validation } from '../api-client';
import type { DocumentResponse, DocumentUpdateRequest, DocumentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<DocumentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<DocumentUpdateRequest>({});
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try { const d = await get_document(id); setDoc(d); setEditForm({ document_type: d.document_type, metadata: d.metadata }); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleExtract = async () => {
    if (!id) return;
    setProcessing('extract');
    try { await trigger_extraction(id); showToast('Extraction started', 'success'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleValidate = async () => {
    if (!id) return;
    setProcessing('validate');
    try { await trigger_validation(id); showToast('Validation started', 'success'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleUpdate = async () => {
    if (!id) return;
    setProcessing('update');
    try { await update_document(id, editForm); showToast('Document updated', 'success'); setShowEdit(false); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Are you sure?')) return;
    try { await delete_document(id); navigate('/documents'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const formatSize = (bytes: number) => bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: 200 }} /></div>;
  if (!doc) return <div className="card"><p>Document not found</p><button className="btn btn-secondary" onClick={() => navigate('/documents')}>Back</button></div>;
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-ghost" onClick={() => navigate('/documents')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg></button>
          <div>
            <h1>{doc.filename}</h1>
            <p>Document details and extracted data</p>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" onClick={handleExtract} disabled={processing === 'extract'}>{processing === 'extract' ? 'Processing...' : 'Extract'}</button>
          <button className="btn btn-secondary" onClick={handleValidate} disabled={processing === 'validate'}>{processing === 'validate' ? 'Validating...' : 'Validate'}</button>
          <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
          <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 className="card-title" style={{ marginBottom: 20 }}>Document Information</h3>
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Filename</div><div className="detail-value">{doc.original_filename}</div></div>
          <div className="detail-item"><div className="detail-label">Type</div><div className="detail-value" style={{ textTransform: 'capitalize' }}>{doc.document_type}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`status-badge status-${doc.status}`}><span className="status-dot" />{doc.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">File Size</div><div className="detail-value">{formatSize(doc.file_size)}</div></div>
          <div className="detail-item"><div className="detail-label">MIME Type</div><div className="detail-value">{doc.mime_type}</div></div>
          <div className="detail-item"><div className="detail-label">Confidence</div><div className="detail-value">{doc.extraction_confidence !== null ? `${Math.round(doc.extraction_confidence * 100)}%` : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(doc.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(doc.updated_at).toLocaleString()}</div></div>
        </div>
      </div>
      {doc.extracted_data && Object.keys(doc.extracted_data).length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 className="card-title" style={{ marginBottom: 20 }}>Extracted Data</h3>
          <pre className="json-view">{JSON.stringify(doc.extracted_data, null, 2)}</pre>
        </div>
      )}
      {doc.validation_errors && doc.validation_errors.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 className="card-title" style={{ marginBottom: 20 }}>Validation Errors</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {doc.validation_errors.map((err, i) => (
              <div key={i} style={{ padding: 12, background: 'var(--error-bg)', borderRadius: 'var(--radius-sm)', color: 'var(--error)' }}>{JSON.stringify(err)}</div>
            ))}
          </div>
        </div>
      )}
      <div className="card">
        <h3 className="card-title" style={{ marginBottom: 20 }}>Metadata</h3>
        <pre className="json-view">{JSON.stringify(doc.metadata, null, 2)}</pre>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Document</h2><button className="modal-close" onClick={() => setShowEdit(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Document Type</label><select className="input select" value={editForm.document_type || ''} onChange={e => setEditForm({ ...editForm, document_type: e.target.value as DocumentType })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Metadata (JSON)</label><textarea className="input" style={{ minHeight: 150 }} value={JSON.stringify(editForm.metadata || {}, null, 2)} onChange={e => { try { setEditForm({ ...editForm, metadata: JSON.parse(e.target.value) }); } catch {} }} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={processing === 'update'}>{processing === 'update' ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}