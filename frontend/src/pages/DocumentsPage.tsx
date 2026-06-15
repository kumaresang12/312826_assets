import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_application_documents, upload_application_document, delete_application_document, get_loan_application } from '../api-client';
import type { LoanApplicationDocumentResponse, LoanApplicationDocumentCreateRequest, LoanApplicationDetailResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DocumentsPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationDetailResponse | null>(null);
  const [documents, setDocuments] = useState<LoanApplicationDocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<LoanApplicationDocumentCreateRequest>({ document_type: 'PAN_CARD', file_name: '', file_size: 0, content_type: 'application/pdf' });
  const load = async () => {
    if (!applicationId) return;
    setLoading(true);
    try {
      const [a, d] = await Promise.all([get_loan_application(applicationId), list_application_documents(applicationId)]);
      setApp(a);
      setDocuments(d);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [applicationId]);
  const handleUpload = async () => {
    if (!applicationId) return;
    try {
      await upload_application_document(applicationId, form);
      setShowModal(false);
      setToast('Document uploaded');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (docId: string) => {
    if (!applicationId || !window.confirm('Delete this document?')) return;
    try { await delete_application_document(applicationId, docId); setToast('Document deleted'); load(); }
    catch (e) { setToast((e as Error).message); }
  };
  const formatSize = (bytes: number) => bytes > 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + ' MB' : (bytes / 1024).toFixed(0) + ' KB';
  const columns: Column<LoanApplicationDocumentResponse>[] = [
    { key: 'document_type', header: 'Type', render: v => <span className="badge badge-info">{String(v)}</span> },
    { key: 'file_name', header: 'File Name' },
    { key: 'file_size', header: 'Size', render: v => formatSize(Number(v)) },
    { key: 'verification_status', header: 'Status', render: v => <span className={`badge ${v === 'VERIFIED' ? 'badge-success' : v === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => <button className="action-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button> }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: '8px' }}>← Back</button>
          <h1 className="page-title">Application Documents</h1>
          <p className="page-subtitle">{app?.application_number || 'Loading...'}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Upload Document</button>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : <DataTable data={documents} columns={columns} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Upload Document</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Document Type</label><select className="form-select" value={form.document_type} onChange={e => setForm({ ...form, document_type: e.target.value as LoanApplicationDocumentCreateRequest['document_type'] })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">File Name</label><input className="form-input" value={form.file_name} onChange={e => setForm({ ...form, file_name: e.target.value })} placeholder="document.pdf" /></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">File Size (bytes)</label><input className="form-input" type="number" value={form.file_size} onChange={e => setForm({ ...form, file_size: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label required">Content Type</label><input className="form-input" value={form.content_type} onChange={e => setForm({ ...form, content_type: e.target.value })} /></div>
              </div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpload}>Upload</button></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}