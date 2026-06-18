import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_application_documents, upload_document, delete_document, get_application } from '../api-client';
import type { DocumentResponse, DocumentCreate, ApplicationResponse, DocumentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function DocumentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [docs, setDocs] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<DocumentCreate>({ document_type: 'pay_stub', file_name: '', file_url: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, docsData] = await Promise.all([get_application(id), list_application_documents(id)]);
        setApp(appData);
        setDocs(docsData.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleUpload = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await upload_document(id, form);
      const docsData = await list_application_documents(id);
      setDocs(docsData.items);
      setShowModal(false);
      setForm({ document_type: 'pay_stub', file_name: '', file_url: '' });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setDocs(d => d.filter(doc => doc.id !== docId));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading">Loading...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Documents - {app?.application_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>Upload Document</button>
          <button className="btn btn-secondary" onClick={() => navigate(`/applications/${id}`)}>← Back</button>
        </div>
      </div>
      <div className="card card-body">
        {docs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📄</div>
            <div className="empty-state-title">No documents</div>
          </div>
        ) : (
          <div className="doc-list">
            {docs.map(doc => (
              <div key={doc.id} className="doc-item">
                <div className="doc-info">
                  <div className="doc-icon">📄</div>
                  <div>
                    <div className="doc-name">{doc.file_name}</div>
                    <div className="doc-meta">{doc.document_type.replace('_', ' ')} • {(doc.file_size_bytes / 1024).toFixed(0)} KB</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {doc.verified && <span className="pill pill-green">Verified</span>}
                  <button className="btn-icon danger" onClick={() => handleDelete(doc.id)}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <select className="form-select" value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File Name <span className="required">*</span></label>
                <input className="form-input" value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">File URL <span className="required">*</span></label>
                <input className="form-input" value={form.file_url} onChange={e => setForm(f => ({ ...f, file_url: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={saving}>{saving ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}