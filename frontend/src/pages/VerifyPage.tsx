import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_document, verify_document } from '../api-client';
import { Document, DocumentVerificationRequest, VERIFICATION_STATUS_OPTIONS } from '../types';
export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [doc, setDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifyData, setVerifyData] = useState<DocumentVerificationRequest>({ status: 'verified', verified_by: '', verification_notes: '' });
  const loadData = async () => {
    if (!id) return;
    try {
      const d = await get_document(id);
      setDoc(d);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleVerify = async () => {
    if (!id) return;
    try {
      await verify_document(id, verifyData);
      setShowVerifyModal(false);
      loadData();
      showToast('Document verified');
    } catch (e) { showToast((e as Error).message); }
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', verified: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) return <div className="loading">Loading document...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!doc) return <div className="error-message">Document not found</div>;
  return (
    <div>
      <div className="detail-header">
        <h2>{doc.file_name}</h2>
        <div className="detail-header-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          {doc.status === 'pending' && (
            <button className="btn btn-primary" onClick={() => setShowVerifyModal(true)}>Verify</button>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Document Information</h3>
          <div className="detail-item"><label>File Name</label><span>{doc.file_name}</span></div>
          <div className="detail-item"><label>Type</label><span>{doc.document_type.replace('_', ' ')}</span></div>
          <div className="detail-item"><label>Status</label><span>{getStatusPill(doc.status)}</span></div>
          <div className="detail-item"><label>MIME Type</label><span>{doc.mime_type}</span></div>
          <div className="detail-item"><label>Size</label><span>{formatBytes(doc.file_size_bytes)}</span></div>
        </div>
        <div className="detail-section">
          <h3>References</h3>
          <div className="detail-item"><label>Borrower ID</label><span>{doc.borrower_id}</span></div>
          {doc.loan_application_id && <div className="detail-item"><label>Application ID</label><span>{doc.loan_application_id}</span></div>}
          <div className="detail-item"><label>File URL</label><span style={{ wordBreak: 'break-all' }}>{doc.file_url}</span></div>
        </div>
        <div className="detail-section">
          <h3>Verification</h3>
          <div className="detail-item"><label>Verified By</label><span>{doc.verified_by || '-'}</span></div>
          <div className="detail-item"><label>Verified At</label><span>{doc.verified_at ? formatDate(doc.verified_at) : '-'}</span></div>
          {doc.verification_notes && <div className="detail-item"><label>Notes</label><span>{doc.verification_notes}</span></div>}
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="card-header"><span className="card-title">Timeline</span></div>
        <div className="card-body">
          <div className="detail-item"><label>Created</label><span>{formatDate(doc.created_at)}</span></div>
          <div className="detail-item"><label>Last Updated</label><span>{formatDate(doc.updated_at)}</span></div>
        </div>
      </div>
      {showVerifyModal && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Verify Document</span><button className="modal-close" onClick={() => setShowVerifyModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Status <span className="required">*</span></label><select className="form-select" value={verifyData.status} onChange={e => setVerifyData(d => ({ ...d, status: e.target.value as typeof verifyData.status }))}>{VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Verified By <span className="required">*</span></label><input className="form-input" value={verifyData.verified_by} onChange={e => setVerifyData(d => ({ ...d, verified_by: e.target.value }))} /></div>
              <div className="form-group"><label>Notes</label><textarea className="form-textarea" value={verifyData.verification_notes || ''} onChange={e => setVerifyData(d => ({ ...d, verification_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerify}>Verify</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}