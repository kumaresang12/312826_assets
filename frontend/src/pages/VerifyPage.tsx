import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_document, update_document, verify_document } from '../api-client';
import type { DocumentResponse, DocumentUpdate, DocumentStatus } from '../types';
import { DOCUMENT_STATUS_OPTIONS } from '../types';

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [document, setDocument] = useState<DocumentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [editForm, setEditForm] = useState<DocumentUpdate>({});

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get_document(id);
      setDocument(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openEditModal = () => {
    if (!document) return;
    setEditForm({ file_name: document.file_name, file_url: document.file_url || '', notes: document.notes || '', status: document.status });
    setShowEditModal(true);
  };

  const handleEditSubmit = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_document(id, editForm);
      setDocument(updated);
      setShowEditModal(false);
      setToast('Document updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = async () => {
    if (!id) return;
    setVerifying(true);
    try {
      const updated = await verify_document(id, 'verify');
      setDocument(updated);
      setToast('Document verified');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  const handleReject = async () => {
    if (!id) return;
    setVerifying(true);
    try {
      const updated = await verify_document(id, 'reject', rejectionReason);
      setDocument(updated);
      setShowRejectModal(false);
      setToast('Document rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!document) return <div className="error">Document not found</div>;

  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to Documents</button>
      <div className="page-header">
        <h1 className="page-title">{document.document_type.replace(/_/g, ' ')}</h1>
        <div className="actions">
          {document.status === 'submitted' && (
            <>
              <button className="btn btn-success" onClick={handleVerify} disabled={verifying}>{verifying ? 'Verifying...' : 'Verify'}</button>
              <button className="btn btn-danger" onClick={() => setShowRejectModal(true)} disabled={verifying}>Reject</button>
            </>
          )}
          <button className="btn btn-primary" onClick={openEditModal}>Edit</button>
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><div className="detail-label">Document Type</div><div className="detail-value">{document.document_type.replace(/_/g, ' ')}</div></div>
          <div className="detail-item"><div className="detail-label">Employee</div><div className="detail-value">{document.employee_name}</div></div>
          <div className="detail-item"><div className="detail-label">File Name</div><div className="detail-value">{document.file_name}</div></div>
          <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value"><span className={`pill pill-${document.status}`}>{document.status}</span></div></div>
          <div className="detail-item"><div className="detail-label">Verified By</div><div className="detail-value">{document.verified_by || '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Verified At</div><div className="detail-value">{document.verified_at ? new Date(document.verified_at).toLocaleString() : '-'}</div></div>
          <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{new Date(document.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><div className="detail-label">Updated</div><div className="detail-value">{new Date(document.updated_at).toLocaleString()}</div></div>
        </div>
        {document.file_url && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">File URL</div>
            <div className="detail-value"><a href={document.file_url} target="_blank" rel="noopener noreferrer">{document.file_url}</a></div>
          </div>
        )}
        {document.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Notes</div>
            <div className="detail-value">{document.notes}</div>
          </div>
        )}
        {document.rejection_reason && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Rejection Reason</div>
            <div className="detail-value" style={{ color: 'var(--color-danger)' }}>{document.rejection_reason}</div>
          </div>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Document</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">File Name</label><input type="text" className="form-input" value={editForm.file_name || ''} onChange={(e) => setEditForm(f => ({ ...f, file_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">File URL</label><input type="text" className="form-input" value={editForm.file_url || ''} onChange={(e) => setEditForm(f => ({ ...f, file_url: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm(f => ({ ...f, status: e.target.value as DocumentStatus }))}>{DOCUMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEditSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Reject Document</h3><button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Rejection Reason</label><textarea className="form-textarea" value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Enter reason for rejection..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleReject} disabled={verifying}>{verifying ? 'Rejecting...' : 'Reject'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}