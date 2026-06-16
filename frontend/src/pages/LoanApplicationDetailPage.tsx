import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_loan_application, update_loan_application, submit_loan_application, approve_loan_application, reject_loan_application, list_documents, create_document, verify_document } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationUpdateRequest, LoanApprovalRequest, LoanRejectionRequest, DocumentResponse, DocumentCreateRequest, DocumentVerificationRequest } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function LoanApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loan, setLoan] = useState<LoanApplicationResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentResponse | null>(null);
  const [editForm, setEditForm] = useState<LoanApplicationUpdateRequest>({});
  const [approveForm, setApproveForm] = useState<LoanApprovalRequest>({ approved_amount: 0, interest_rate: 0 });
  const [rejectForm, setRejectForm] = useState<LoanRejectionRequest>({ rejection_reason: '' });
  const [docForm, setDocForm] = useState<DocumentCreateRequest>({ customer_id: '', document_type: 'IDENTITY', file_name: '', file_url: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerificationRequest>({ verification_status: 'VERIFIED' });
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [loanData, docsData] = await Promise.all([get_loan_application(id), list_documents({ loan_application_id: id })]);
      setLoan(loanData);
      setDocuments(docsData.items);
      setDocForm(prev => ({ ...prev, customer_id: loanData.customer_id, loan_application_id: id }));
      setApproveForm({ approved_amount: loanData.requested_amount, interest_rate: 10 });
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  const formatCurrency = (val?: number | null) => val !== undefined && val !== null ? '₹' + val.toLocaleString('en-IN') : 'N/A';
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = { DRAFT: 'pill-draft', SUBMITTED: 'pill-submitted', UNDER_REVIEW: 'pill-under-review', RISK_ASSESSMENT: 'pill-risk-assessment', APPROVED: 'pill-approved', REJECTED: 'pill-rejected', DISBURSED: 'pill-disbursed', ACTIVE: 'pill-active', CLOSED: 'pill-closed', DEFAULT: 'pill-default' };
    return 'pill ' + (map[status] || '');
  };
  const getLoanTypeBadge = (type: string) => {
    const map: Record<string, string> = { PERSONAL: 'badge-personal', HOME: 'badge-home', AUTO: 'badge-auto', SME: 'badge-sme' };
    return 'badge ' + (map[type] || '');
  };
  const getVerifyPillClass = (status?: string) => {
    switch (status) { case 'PENDING': return 'pill pill-pending'; case 'VERIFIED': return 'pill pill-verified'; case 'REJECTED': return 'pill pill-rejected'; default: return 'pill'; }
  };
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name', render: (v, row) => <a href={row.file_url} target="_blank" rel="noreferrer">{String(v)}</a> },
    { key: 'document_type', header: 'Type' },
    { key: 'verification_status', header: 'Status', render: (_, row) => <span className={getVerifyPillClass(row.verification_status)}>{row.verification_status || 'N/A'}</span> },
    { key: 'created_at', header: 'Uploaded', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        {row.verification_status === 'PENDING' && <button className="icon-btn" title="Verify" onClick={() => { setSelectedDoc(row); setVerifyForm({ verification_status: 'VERIFIED' }); setShowVerifyModal(true); }}>✓</button>}
      </div>
    )}
  ];
  const handleUpdate = async () => {
    if (!loan) return;
    setSaving(true);
    try {
      const updated = await update_loan_application(loan.id, editForm);
      setLoan(updated);
      setShowEditModal(false);
      setToast('Application updated');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleSubmit = async () => {
    if (!loan || !window.confirm('Submit this application for review?')) return;
    setSubmitting(true);
    try {
      const updated = await submit_loan_application(loan.id);
      setLoan(updated);
      setToast('Application submitted');
    } catch (e) { setToast((e as Error).message); } finally { setSubmitting(false); }
  };
  const handleApprove = async () => {
    if (!loan) return;
    setSaving(true);
    try {
      const updated = await approve_loan_application(loan.id, approveForm);
      setLoan(updated);
      setShowApproveModal(false);
      setToast('Application approved');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleReject = async () => {
    if (!loan) return;
    setSaving(true);
    try {
      const updated = await reject_loan_application(loan.id, rejectForm);
      setLoan(updated);
      setShowRejectModal(false);
      setToast('Application rejected');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleCreateDoc = async () => {
    setSaving(true);
    try {
      await create_document(docForm);
      setShowDocModal(false);
      setDocForm(prev => ({ ...prev, file_name: '', file_url: '' }));
      loadData();
      setToast('Document uploaded');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  const handleVerifyDoc = async () => {
    if (!selectedDoc) return;
    setSaving(true);
    try {
      await verify_document(selectedDoc.id, verifyForm);
      setShowVerifyModal(false);
      loadData();
      setToast('Document verification updated');
    } catch (e) { setToast((e as Error).message); } finally { setSaving(false); }
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (!loan) return <div className="empty-state"><p>Application not found</p></div>;
  const canEdit = loan.status === 'DRAFT';
  const canSubmit = loan.status === 'DRAFT';
  const canApprove = ['SUBMITTED', 'UNDER_REVIEW', 'RISK_ASSESSMENT'].includes(loan.status);
  const canReject = ['SUBMITTED', 'UNDER_REVIEW', 'RISK_ASSESSMENT'].includes(loan.status);
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/loan-applications')}>← Back to Applications</button>
      <div className="page-header">
        <h1 className="page-title">{loan.application_number}</h1>
        <div className="quick-actions">
          {canEdit && <button className="btn btn-primary" onClick={() => { setEditForm({ requested_amount: loan.requested_amount, tenure_months: loan.tenure_months, purpose: loan.purpose, collateral_description: loan.collateral_description || undefined, collateral_value: loan.collateral_value || undefined }); setShowEditModal(true); }}>Edit</button>}
          {canSubmit && <button className="btn btn-secondary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>}
          {canApprove && <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>}
          {canReject && <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>}
        </div>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item"><label>Application Number</label><div className="value">{loan.application_number}</div></div>
          <div className="detail-item"><label>Customer</label><div className="value">{loan.customer_name || 'N/A'}</div></div>
          <div className="detail-item"><label>Loan Type</label><div className="value"><span className={getLoanTypeBadge(loan.loan_type)}>{loan.loan_type}</span></div></div>
          <div className="detail-item"><label>Status</label><div className="value"><span className={getStatusPillClass(loan.status)}>{loan.status}</span></div></div>
          <div className="detail-item"><label>Requested Amount</label><div className="value">{formatCurrency(loan.requested_amount)}</div></div>
          <div className="detail-item"><label>Approved Amount</label><div className="value">{formatCurrency(loan.approved_amount)}</div></div>
          <div className="detail-item"><label>Interest Rate</label><div className="value">{loan.interest_rate !== null && loan.interest_rate !== undefined ? `${loan.interest_rate}%` : 'N/A'}</div></div>
          <div className="detail-item"><label>Tenure</label><div className="value">{loan.tenure_months} months</div></div>
          <div className="detail-item"><label>Purpose</label><div className="value">{loan.purpose}</div></div>
          <div className="detail-item"><label>Collateral</label><div className="value">{loan.collateral_description || 'N/A'}</div></div>
          <div className="detail-item"><label>Collateral Value</label><div className="value">{formatCurrency(loan.collateral_value)}</div></div>
          {loan.rejection_reason && <div className="detail-item"><label>Rejection Reason</label><div className="value" style={{ color: 'var(--danger)' }}>{loan.rejection_reason}</div></div>}
          <div className="detail-item"><label>Created</label><div className="value">{new Date(loan.created_at).toLocaleString()}</div></div>
          <div className="detail-item"><label>Updated</label><div className="value">{new Date(loan.updated_at).toLocaleString()}</div></div>
        </div>
      </div>
      <div className="page-header" style={{ marginTop: '1.5rem' }}>
        <h2 className="section-title" style={{ margin: 0, border: 'none', paddingBottom: 0 }}>Documents</h2>
        <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>+ Add Document</button>
      </div>
      <div className="card">
        <DataTable data={documents} columns={docColumns} keyField="id" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Application</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Requested Amount</label><input type="number" value={editForm.requested_amount || ''} onChange={e => setEditForm({ ...editForm, requested_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="required">Tenure (months)</label><input type="number" value={editForm.tenure_months || ''} onChange={e => setEditForm({ ...editForm, tenure_months: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="required">Purpose</label><textarea value={editForm.purpose || ''} onChange={e => setEditForm({ ...editForm, purpose: e.target.value })} /></div>
              <div className="form-group"><label>Collateral Description</label><textarea value={editForm.collateral_description || ''} onChange={e => setEditForm({ ...editForm, collateral_description: e.target.value })} /></div>
              <div className="form-group"><label>Collateral Value</label><input type="number" value={editForm.collateral_value || ''} onChange={e => setEditForm({ ...editForm, collateral_value: e.target.value ? Number(e.target.value) : undefined })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Approve Application</h2><button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Approved Amount</label><input type="number" value={approveForm.approved_amount} onChange={e => setApproveForm({ ...approveForm, approved_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="required">Interest Rate (%)</label><input type="number" step="0.1" value={approveForm.interest_rate} onChange={e => setApproveForm({ ...approveForm, interest_rate: Number(e.target.value) })} /></div>
              <div className="form-group"><label>Notes</label><textarea value={approveForm.approval_notes || ''} onChange={e => setApproveForm({ ...approveForm, approval_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button><button className="btn btn-success" onClick={handleApprove} disabled={saving}>{saving ? 'Approving...' : 'Approve'}</button></div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Reject Application</h2><button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Rejection Reason</label><textarea value={rejectForm.rejection_reason} onChange={e => setRejectForm({ ...rejectForm, rejection_reason: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleReject} disabled={saving}>{saving ? 'Rejecting...' : 'Reject'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Add Document</h2><button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Document Type</label><select value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value as any })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="required">File Name</label><input value={docForm.file_name} onChange={e => setDocForm({ ...docForm, file_name: e.target.value })} /></div>
              <div className="form-group"><label className="required">File URL</label><input value={docForm.file_url} onChange={e => setDocForm({ ...docForm, file_url: e.target.value })} /></div>
              <div className="form-group"><label>File Size (bytes)</label><input type="number" value={docForm.file_size_bytes || ''} onChange={e => setDocForm({ ...docForm, file_size_bytes: e.target.value ? Number(e.target.value) : undefined })} /></div>
              <div className="form-group"><label>MIME Type</label><input value={docForm.mime_type || ''} onChange={e => setDocForm({ ...docForm, mime_type: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDoc} disabled={saving}>{saving ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {showVerifyModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Verify Document</h2><button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Status</label><select value={verifyForm.verification_status} onChange={e => setVerifyForm({ ...verifyForm, verification_status: e.target.value as any })}><option value="VERIFIED">VERIFIED</option><option value="REJECTED">REJECTED</option></select></div>
              <div className="form-group"><label>Notes</label><textarea value={verifyForm.verification_notes || ''} onChange={e => setVerifyForm({ ...verifyForm, verification_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerifyDoc} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}