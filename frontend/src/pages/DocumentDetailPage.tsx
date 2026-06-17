import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_document, update_document } from '../api-client';
import type { Document, DocumentUpdate, DocumentCategory, DocumentStatus } from '../types';
import { DOCUMENT_CATEGORY_OPTIONS, DOCUMENT_STATUS_OPTIONS } from '../types';
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<DocumentUpdate>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const data = await get_document(id);
        setDoc(data);
        setEditForm({ title: data.title, description: data.description, category: data.category, status: data.status });
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_document(id, editForm);
      setDoc(updated);
      setShowEdit(false);
      setToast('Document updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const getCategoryPill = (cat: DocumentCategory) => {
    const classes: Record<DocumentCategory, string> = { report: 'pill-blue', contract: 'pill-purple', invoice: 'pill-green', policy: 'pill-orange', other: 'pill-gray' };
    return <span className={`pill ${classes[cat]}`}>{cat}</span>;
  };
  const getStatusPill = (status: DocumentStatus) => {
    const classes: Record<DocumentStatus, string> = { draft: 'pill-gray', pending_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${classes[status]}`}>{status.replace('_', ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading document...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!doc) return <div className="error">Document not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title" style={{ marginTop: '1rem' }}>{doc.title}</h1>
        </div>
        <button className="btn btn-primary" onClick={() => setShowEdit(true)}>Edit</button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div>
            <div className="detail-item">
              <div className="detail-label">Title</div>
              <div className="detail-value">{doc.title}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Description</div>
              <div className="detail-value">{doc.description || '—'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Category</div>
              <div className="detail-value">{getCategoryPill(doc.category)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Status</div>
              <div className="detail-value">{getStatusPill(doc.status)}</div>
            </div>
          </div>
          <div>
            <div className="detail-item">
              <div className="detail-label">File Name</div>
              <div className="detail-value">{doc.file_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">File URL</div>
              <div className="detail-value"><a href={doc.file_url} target="_blank" rel="noopener noreferrer">{doc.file_url}</a></div>
            </div>
            <div className="detail-item">
              <div className="detail-label">File Size</div>
              <div className="detail-value">{formatFileSize(doc.file_size)}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">File Type</div>
              <div className="detail-value">{doc.file_type}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Uploaded By</div>
              <div className="detail-value">{doc.uploader_name}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Created At</div>
              <div className="detail-value">{new Date(doc.created_at).toLocaleString()}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Updated At</div>
              <div className="detail-value">{new Date(doc.updated_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Document</h2>
              <button className="icon-btn" onClick={() => setShowEdit(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value || null })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select className="form-select" value={editForm.category || ''} onChange={(e) => setEditForm({ ...editForm, category: e.target.value as DocumentCategory })}>
                  {DOCUMENT_CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as DocumentStatus })}>
                  {DOCUMENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}