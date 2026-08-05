import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_vendor, update_vendor, submit_vendor_for_review, list_documents, upload_document, update_document, delete_document, list_approvals } from '../api-client';
import type { VendorResponse, VendorUpdate, DocumentResponse, DocumentCreate, ApprovalResponse, RiskTier, PaymentTerms, DocumentType, MimeType, DocumentStatus } from '../types';
import { RISK_TIER_OPTIONS, PAYMENT_TERMS_OPTIONS, DOCUMENT_TYPE_OPTIONS, MIME_TYPE_OPTIONS } from '../types';
export default function VendorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState<VendorResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [editForm, setEditForm] = useState<VendorUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ vendor_id: '', document_type: 'W9_TAX_FORM', file_name: '', file_size: 0, mime_type: 'application/pdf' });
  const [submitting, setSubmitting] = useState(false);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [v, d, a] = await Promise.all([
          get_vendor(id),
          list_documents({ vendor_id: id }),
          list_approvals({ vendor_id: id }),
        ]);
        setVendor(v);
        setDocuments(d.items);
        setApprovals(a.items);
        setDocForm((prev) => ({ ...prev, vendor_id: id }));
      } catch (e) {
        showToast((e as Error).message, 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleEditClick = () => {
    if (!vendor) return;
    setEditForm({
      dba_name: vendor.dba_name,
      state: vendor.state,
      city: vendor.city,
      address_line_1: vendor.address_line_1,
      address_line_2: vendor.address_line_2,
      postal_code: vendor.postal_code,
      primary_contact_name: vendor.primary_contact_name,
      primary_contact_email: vendor.primary_contact_email,
      primary_contact_phone: vendor.primary_contact_phone,
      bank_name: vendor.bank_name,
      risk_tier: vendor.risk_tier,
      payment_terms: vendor.payment_terms,
    });
    setShowEditModal(true);
  };
  const handleEditSubmit = async () => {
    if (!vendor) return;
    setSubmitting(true);
    try {
      const updated = await update_vendor(vendor.id, editForm);
      setVendor(updated);
      showToast('Vendor updated', 'success');
      setShowEditModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleSubmitForReview = async () => {
    if (!vendor) return;
    if (!window.confirm('Submit this vendor for review?')) return;
    try {
      const updated = await submit_vendor_for_review(vendor.id);
      setVendor(updated);
      showToast('Vendor submitted for review', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleUploadDoc = async () => {
    setSubmitting(true);
    try {
      const doc = await upload_document(docForm);
      setDocuments([...documents, doc]);
      showToast('Document uploaded', 'success');
      setShowDocModal(false);
      setDocForm({ vendor_id: id || '', document_type: 'W9_TAX_FORM', file_name: '', file_size: 0, mime_type: 'application/pdf' });
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleVerifyDoc = async (docId: string) => {
    try {
      const updated = await update_document(docId, { status: 'VERIFIED' });
      setDocuments(documents.map((d) => (d.id === docId ? updated : d)));
      showToast('Document verified', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleRejectDocClick = (docId: string) => {
    setRejectingDocId(docId);
    setRejectReason('');
    setShowRejectModal(true);
  };
  const handleRejectDocSubmit = async () => {
    if (!rejectingDocId) return;
    setSubmitting(true);
    try {
      const updated = await update_document(rejectingDocId, { status: 'REJECTED', rejection_reason: rejectReason });
      setDocuments(documents.map((d) => (d.id === rejectingDocId ? updated : d)));
      showToast('Document rejected', 'success');
      setShowRejectModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setDocuments(documents.filter((d) => d.id !== docId));
      showToast('Document deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const getStatusPill = (status: string, type: 'vendor' | 'doc' | 'approval') => {
    const vendorStyles: Record<string, string> = { DRAFT: 'pill-gray', PENDING_REVIEW: 'pill-blue', PENDING_APPROVAL: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red', BLOCKED: 'pill-dark-red' };
    const docStyles: Record<string, string> = { PENDING: 'pill-yellow', VERIFIED: 'pill-green', REJECTED: 'pill-red', EXPIRED: 'pill-gray' };
    const approvalStyles: Record<string, string> = { PENDING: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red' };
    const styles = type === 'vendor' ? vendorStyles : type === 'doc' ? docStyles : approvalStyles;
    return <span className={`pill ${styles[status] || 'pill-gray'}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const getRiskPill = (tier: RiskTier) => {
    const styles: Record<RiskTier, string> = { HIGH: 'pill-red', MEDIUM: 'pill-orange', LOW: 'pill-green' };
    return <span className={`pill ${styles[tier]}`}>{tier}</span>;
  };
  const getVirusPill = (status: string) => {
    const styles: Record<string, string> = { PENDING: 'pill-yellow', CLEAN: 'pill-green', INFECTED: 'pill-red' };
    return <span className={`pill ${styles[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) return <div className="loading">Loading vendor details...</div>;
  if (!vendor) return <div className="empty-state"><div className="empty-state-title">Vendor not found</div></div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{vendor.legal_name}</h1>
          <div className="detail-subtitle">{vendor.vendor_id} • {getStatusPill(vendor.status, 'vendor')} • {getRiskPill(vendor.risk_tier)}</div>
        </div>
        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={() => navigate('/vendors')}>← Back to Vendors</button>
          <button className="btn btn-secondary" onClick={handleEditClick}>Edit Vendor</button>
          {vendor.status === 'DRAFT' && <button className="btn btn-primary" onClick={handleSubmitForReview}>Submit for Review</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3 className="detail-section-title">Business Information</h3>
          <div className="detail-row"><span className="detail-label">Legal Name</span><span className="detail-value">{vendor.legal_name}</span></div>
          <div className="detail-row"><span className="detail-label">DBA Name</span><span className="detail-value">{vendor.dba_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Tax ID</span><span className="detail-value">{vendor.tax_id_masked}</span></div>
          <div className="detail-row"><span className="detail-label">Business Type</span><span className="detail-value">{vendor.business_type.replace(/_/g, ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Registration #</span><span className="detail-value">{vendor.business_registration_number || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Payment Terms</span><span className="detail-value">{vendor.payment_terms.replace(/_/g, ' ')}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Address</h3>
          <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{vendor.country}</span></div>
          <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{vendor.state || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{vendor.city || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{vendor.address_line_1 || '-'}</span></div>
          {vendor.address_line_2 && <div className="detail-row"><span className="detail-label"></span><span className="detail-value">{vendor.address_line_2}</span></div>}
          <div className="detail-row"><span className="detail-label">Postal Code</span><span className="detail-value">{vendor.postal_code || '-'}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Contact Information</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{vendor.primary_contact_name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{vendor.primary_contact_email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{vendor.primary_contact_phone}</span></div>
        </div>
        <div className="detail-section">
          <h3 className="detail-section-title">Banking</h3>
          <div className="detail-row"><span className="detail-label">Bank Name</span><span className="detail-value">{vendor.bank_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Account</span><span className="detail-value">{vendor.bank_account_masked || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Verification Score</span><span className="detail-value">{vendor.verification_score ?? '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Doc Completion</span><span className="detail-value">{vendor.document_completion_percent}%</span></div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <h2 className="card-title">Documents</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>Upload Document</button>
        </div>
        {documents.length === 0 ? (
          <div className="empty-state"><div className="empty-state-title">No documents uploaded</div></div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Virus Scan</th>
                <th>Uploaded By</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {documents.map((doc) => (
                <tr key={doc.id}>
                  <td>{doc.file_name}</td>
                  <td>{doc.document_type.replace(/_/g, ' ')}</td>
                  <td>{getStatusPill(doc.status, 'doc')}</td>
                  <td>{getVirusPill(doc.virus_scan_status)}</td>
                  <td>{doc.uploaded_by}</td>
                  <td>{new Date(doc.created_at).toLocaleDateString()}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {doc.status === 'PENDING' && (
                        <>
                          <button className="btn btn-sm btn-primary" onClick={() => handleVerifyDoc(doc.id)}>Verify</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleRejectDocClick(doc.id)}>Reject</button>
                        </>
                      )}
                      <button className="btn-icon" onClick={() => handleDeleteDoc(doc.id)}>🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Approval History</h2>
        </div>
        {approvals.length === 0 ? (
          <div className="empty-state"><div className="empty-state-title">No approval records</div></div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Stage</th>
                <th>Status</th>
                <th>Due Date</th>
                <th>Approver</th>
                <th>Decided At</th>
                <th>Comments</th>
              </tr>
            </thead>
            <tbody>
              {approvals.map((a) => (
                <tr key={a.id}>
                  <td>{a.approval_stage.replace(/_/g, ' ')}</td>
                  <td>
                    {getStatusPill(a.status, 'approval')}
                    {a.is_overdue && <span className="overdue-badge" style={{ marginLeft: '8px' }}>⚠️ Overdue</span>}
                  </td>
                  <td>{new Date(a.due_date).toLocaleDateString()}</td>
                  <td>{a.approver_name || '-'}</td>
                  <td>{a.decided_at ? new Date(a.decided_at).toLocaleDateString() : '-'}</td>
                  <td>{a.comments || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Vendor</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">DBA Name</label>
                  <input type="text" className="form-input" value={editForm.dba_name || ''} onChange={(e) => setEditForm({ ...editForm, dba_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input type="text" className="form-input" value={editForm.state || ''} onChange={(e) => setEditForm({ ...editForm, state: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input type="text" className="form-input" value={editForm.city || ''} onChange={(e) => setEditForm({ ...editForm, city: e.target.value || null })} />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Address Line 1</label>
                  <input type="text" className="form-input" value={editForm.address_line_1 || ''} onChange={(e) => setEditForm({ ...editForm, address_line_1: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Address Line 2</label>
                  <input type="text" className="form-input" value={editForm.address_line_2 || ''} onChange={(e) => setEditForm({ ...editForm, address_line_2: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Postal Code</label>
                  <input type="text" className="form-input" value={editForm.postal_code || ''} onChange={(e) => setEditForm({ ...editForm, postal_code: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Name</label>
                  <input type="text" className="form-input" value={editForm.primary_contact_name || ''} onChange={(e) => setEditForm({ ...editForm, primary_contact_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Email</label>
                  <input type="email" className="form-input" value={editForm.primary_contact_email || ''} onChange={(e) => setEditForm({ ...editForm, primary_contact_email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact Phone</label>
                  <input type="text" className="form-input" value={editForm.primary_contact_phone || ''} onChange={(e) => setEditForm({ ...editForm, primary_contact_phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input type="text" className="form-input" value={editForm.bank_name || ''} onChange={(e) => setEditForm({ ...editForm, bank_name: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Risk Tier</label>
                  <select className="form-select" value={editForm.risk_tier || ''} onChange={(e) => setEditForm({ ...editForm, risk_tier: e.target.value as RiskTier })}>
                    {RISK_TIER_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <select className="form-select" value={editForm.payment_terms || ''} onChange={(e) => setEditForm({ ...editForm, payment_terms: e.target.value as PaymentTerms })}>
                    {PAYMENT_TERMS_OPTIONS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Upload Document</h3>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Document Type <span className="required">*</span></label>
                  <select className="form-select" value={docForm.document_type} onChange={(e) => setDocForm({ ...docForm, document_type: e.target.value as DocumentType })}>
                    {DOCUMENT_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">MIME Type <span className="required">*</span></label>
                  <select className="form-select" value={docForm.mime_type} onChange={(e) => setDocForm({ ...docForm, mime_type: e.target.value as MimeType })}>
                    {MIME_TYPE_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">File Name <span className="required">*</span></label>
                  <input type="text" className="form-input" value={docForm.file_name} onChange={(e) => setDocForm({ ...docForm, file_name: e.target.value })} placeholder="document.pdf" />
                </div>
                <div className="form-group">
                  <label className="form-label">File Size (bytes) <span className="required">*</span></label>
                  <input type="number" className="form-input" value={docForm.file_size || ''} onChange={(e) => setDocForm({ ...docForm, file_size: Number(e.target.value) })} placeholder="1024" />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={docForm.notes || ''} onChange={(e) => setDocForm({ ...docForm, notes: e.target.value || null })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUploadDoc} disabled={submitting}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Document</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Rejection Reason</label>
                <textarea className="form-textarea" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Enter reason for rejection..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleRejectDocSubmit} disabled={submitting}>{submitting ? 'Rejecting...' : 'Reject Document'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}