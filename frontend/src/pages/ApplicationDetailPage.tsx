import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_loan_application, update_loan_application, submit_loan_application, approve_loan_application, reject_loan_application, list_documents, upload_document, delete_document, verify_document, list_emi_schedules, mark_emi_paid } from '../api-client';
import type { LoanApplication, LoanApplicationUpdate, ApprovalDecision, RejectionDecision, Document, DocumentCreate, DocumentVerification, EMISchedule, EMIPayment, LoanPurpose, DocumentType, DocumentVerificationStatus } from '../types';
import { LOAN_PURPOSE_OPTIONS, DOCUMENT_TYPE_OPTIONS, DOCUMENT_VERIFICATION_STATUS_OPTIONS } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplication | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [emis, setEmis] = useState<EMISchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [selectedEmi, setSelectedEmi] = useState<EMISchedule | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<LoanApplicationUpdate>({});
  const [approveForm, setApproveForm] = useState<ApprovalDecision>({ approved_amount: 0, interest_rate: 12 });
  const [rejectForm, setRejectForm] = useState<RejectionDecision>({ rejection_reason: '' });
  const [docForm, setDocForm] = useState<Omit<DocumentCreate, 'application_id'>>({ document_type: 'identity_proof', file_name: '', file_size_bytes: 0, mime_type: 'application/pdf', storage_path: '' });
  const [verifyForm, setVerifyForm] = useState<DocumentVerification>({ status: 'verified' });
  const [payForm, setPayForm] = useState<EMIPayment>({ payment_reference: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [app, docs, emiRes] = await Promise.all([
        get_loan_application(id),
        list_documents({ application_id: id }),
        list_emi_schedules({ application_id: id }),
      ]);
      setApplication(app);
      setDocuments(docs.items);
      setEmis(emiRes.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id]);
  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  const formatDate = (date: string | null) => date ? new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_loan_application(id, editForm);
      setApplication(updated);
      setShowEditModal(false);
      setToast('Application updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleSubmitApp = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    setSubmitting(true);
    try {
      const updated = await submit_loan_application(id);
      setApplication(updated);
      setToast('Application submitted for review');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await approve_loan_application(id, approveForm);
      setApplication(updated);
      setShowApproveModal(false);
      setToast('Application approved');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await reject_loan_application(id, rejectForm);
      setApplication(updated);
      setShowRejectModal(false);
      setToast('Application rejected');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await upload_document({ ...docForm, application_id: id });
      setShowDocModal(false);
      setToast('Document uploaded');
      const docs = await list_documents({ application_id: id });
      setDocuments(docs.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteDoc = async (doc: Document) => {
    if (!window.confirm(`Delete document "${doc.file_name}"?`)) return;
    try {
      await delete_document(doc.id);
      setToast('Document deleted');
      setDocuments((d) => d.filter((x) => x.id !== doc.id));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openVerifyModal = (doc: Document) => {
    setSelectedDoc(doc);
    setVerifyForm({ status: 'verified', verification_notes: '' });
    setShowVerifyModal(true);
  };
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc) return;
    setSubmitting(true);
    try {
      const updated = await verify_document(selectedDoc.id, verifyForm);
      setDocuments((d) => d.map((x) => (x.id === updated.id ? updated : x)));
      setShowVerifyModal(false);
      setToast('Document verification updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openPayModal = (emi: EMISchedule) => {
    setSelectedEmi(emi);
    setPayForm({ payment_reference: '' });
    setShowPayModal(true);
  };
  const handleMarkPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmi) return;
    setSubmitting(true);
    try {
      const updated = await mark_emi_paid(selectedEmi.id, payForm);
      setEmis((e) => e.map((x) => (x.id === updated.id ? updated : x)));
      setShowPayModal(false);
      setToast('EMI marked as paid');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const openEditModal = () => {
    if (!application || application.status !== 'draft') return;
    setEditForm({
      loan_amount: application.loan_amount, loan_tenure_months: application.loan_tenure_months, purpose: application.purpose,
      employer_name: application.employer_name, employment_tenure_months: application.employment_tenure_months,
      bank_account_number: application.bank_account_number, bank_ifsc: application.bank_ifsc,
    });
    setShowEditModal(true);
  };
  const docColumns: Column<Document>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'file_size_bytes', header: 'Size', render: (v) => `${Math.round((v as number) / 1024)} KB` },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Uploaded', render: (v) => formatDate(v as string) },
  ];
  const emiColumns: Column<EMISchedule>[] = [
    { key: 'installment_number', header: '#' },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(v as string) },
    { key: 'total_amount', header: 'Total', render: (v) => formatCurrency(v as number) },
    { key: 'principal_amount', header: 'Principal', render: (v) => formatCurrency(v as number) },
    { key: 'interest_amount', header: 'Interest', render: (v) => formatCurrency(v as number) },
    { key: 'outstanding_balance', header: 'Outstanding', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Application Details</h1></div>
        <div className="card"><div className="card-body"><div className="loading-skeleton" style={{ height: 300 }}></div></div></div>
      </div>
    );
  }
  if (!application) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Application Not Found</h1></div>
        <button className="btn btn-secondary" onClick={() => navigate('/applications')}>Back</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application: {application.application_number}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/applications')}>Back</button>
          {application.status === 'draft' && (
            <>
              <button className="btn btn-secondary" onClick={openEditModal}>Edit</button>
              <button className="btn btn-primary" onClick={handleSubmitApp} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>
            </>
          )}
          {(application.status === 'submitted' || application.status === 'under_review') && (
            <>
              <button className="btn btn-success" onClick={() => { setApproveForm({ approved_amount: application.loan_amount, interest_rate: 12 }); setShowApproveModal(true); }}>Approve</button>
              <button className="btn btn-danger" onClick={() => { setRejectForm({ rejection_reason: '' }); setShowRejectModal(true); }}>Reject</button>
            </>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <span className="card-title">Loan Details</span>
          <span className={`pill pill-${application.status}`}>{application.status.replace('_', ' ')}</span>
        </div>
        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Customer</div><div className="detail-value">{application.customer_name}</div></div>
            <div className="detail-item"><div className="detail-label">Loan Amount</div><div className="detail-value">{formatCurrency(application.loan_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Tenure</div><div className="detail-value">{application.loan_tenure_months} months</div></div>
            <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{application.purpose.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{application.interest_rate}%</div></div>
            <div className="detail-item"><div className="detail-label">Employer</div><div className="detail-value">{application.employer_name}</div></div>
            <div className="detail-item"><div className="detail-label">Employment Tenure</div><div className="detail-value">{application.employment_tenure_months} months</div></div>
            <div className="detail-item"><div className="detail-label">Bank Account</div><div className="detail-value">{application.bank_account_number}</div></div>
            <div className="detail-item"><div className="detail-label">IFSC Code</div><div className="detail-value">{application.bank_ifsc}</div></div>
            {application.credit_score && <div className="detail-item"><div className="detail-label">Credit Score</div><div className="detail-value">{application.credit_score}</div></div>}
            {application.approved_amount && <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value">{formatCurrency(application.approved_amount)}</div></div>}
            {application.rejection_reason && <div className="detail-item"><div className="detail-label">Rejection Reason</div><div className="detail-value">{application.rejection_reason}</div></div>}
            {application.reviewer_notes && <div className="detail-item"><div className="detail-label">Reviewer Notes</div><div className="detail-value">{application.reviewer_notes}</div></div>}
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(application.created_at)}</div></div>
            {application.submitted_at && <div className="detail-item"><div className="detail-label">Submitted</div><div className="detail-value">{formatDate(application.submitted_at)}</div></div>}
            {application.reviewed_at && <div className="detail-item"><div className="detail-label">Reviewed</div><div className="detail-value">{formatDate(application.reviewed_at)}</div></div>}
            {application.disbursed_at && <div className="detail-item"><div className="detail-label">Disbursed</div><div className="detail-value">{formatDate(application.disbursed_at)}</div></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <span className="card-title">Documents ({documents.length})</span>
          <button className="btn btn-sm btn-primary" onClick={() => { setDocForm({ document_type: 'identity_proof', file_name: '', file_size_bytes: 0, mime_type: 'application/pdf', storage_path: '' }); setShowDocModal(true); }}>+ Upload</button>
        </div>
        <div className="card-body">
          <DataTable<Document>
            data={documents}
            columns={docColumns}
            emptyMessage="No documents uploaded yet."
            actions={(row) => (
              <>
                {row.status === 'pending' && <button className="btn btn-sm btn-secondary" onClick={() => openVerifyModal(row)}>Verify</button>}
                <button className="btn btn-sm btn-icon" onClick={() => handleDeleteDoc(row)}>🗑️</button>
              </>
            )}
          />
        </div>
      </div>
      {(application.status === 'approved' || application.status === 'disbursed') && emis.length > 0 && (
        <div className="card">
          <div className="card-header"><span className="card-title">EMI Schedule ({emis.length})</span></div>
          <div className="card-body">
            <DataTable<EMISchedule>
              data={emis}
              columns={emiColumns}
              emptyMessage="No EMI schedule found."
              actions={(row) => row.status === 'pending' || row.status === 'overdue' ? (
                <button className="btn btn-sm btn-success" onClick={() => openPayModal(row)}>Mark Paid</button>
              ) : null}
            />
          </div>
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Loan Amount (₹)</label>
                    <input className="form-input" type="number" min={10000} value={editForm.loan_amount || 0} onChange={(e) => setEditForm({ ...editForm, loan_amount: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (months)</label>
                    <input className="form-input" type="number" min={6} max={84} value={editForm.loan_tenure_months || 0} onChange={(e) => setEditForm({ ...editForm, loan_tenure_months: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose</label>
                  <select className="form-select" value={editForm.purpose || ''} onChange={(e) => setEditForm({ ...editForm, purpose: e.target.value as LoanPurpose })}>
                    {LOAN_PURPOSE_OPTIONS.map((p) => (<option key={p} value={p}>{p.replace('_', ' ')}</option>))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Employer Name</label>
                    <input className="form-input" value={editForm.employer_name || ''} onChange={(e) => setEditForm({ ...editForm, employer_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment (months)</label>
                    <input className="form-input" type="number" min={0} value={editForm.employment_tenure_months || 0} onChange={(e) => setEditForm({ ...editForm, employment_tenure_months: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Bank Account #</label>
                    <input className="form-input" value={editForm.bank_account_number || ''} onChange={(e) => setEditForm({ ...editForm, bank_account_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">IFSC Code</label>
                    <input className="form-input" maxLength={11} value={editForm.bank_ifsc || ''} onChange={(e) => setEditForm({ ...editForm, bank_ifsc: e.target.value.toUpperCase() })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Approve Application</h3>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleApprove}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Approved Amount (₹)</label>
                  <input className="form-input" type="number" required min={10000} value={approveForm.approved_amount} onChange={(e) => setApproveForm({ ...approveForm, approved_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Interest Rate (%)</label>
                  <input className="form-input" type="number" required min={0} max={36} step={0.1} value={approveForm.interest_rate} onChange={(e) => setApproveForm({ ...approveForm, interest_rate: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Reviewer Notes</label>
                  <textarea className="form-textarea" value={approveForm.reviewer_notes || ''} onChange={(e) => setApproveForm({ ...approveForm, reviewer_notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={submitting}>{submitting ? 'Approving...' : 'Approve'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Application</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleReject}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Rejection Reason</label>
                  <textarea className="form-textarea" required value={rejectForm.rejection_reason} onChange={(e) => setRejectForm({ ...rejectForm, rejection_reason: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Reviewer Notes</label>
                  <textarea className="form-textarea" value={rejectForm.reviewer_notes || ''} onChange={(e) => setRejectForm({ ...rejectForm, reviewer_notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={submitting}>{submitting ? 'Rejecting...' : 'Reject'}</button>
              </div>
            </form>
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
            <form onSubmit={handleUploadDoc}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Document Type</label>
                  <select className="form-select" required value={docForm.document_type} onChange={(e) => setDocForm({ ...docForm, document_type: e.target.value as DocumentType })}>
                    {DOCUMENT_TYPE_OPTIONS.map((t) => (<option key={t} value={t}>{t.replace('_', ' ')}</option>))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">File Name</label>
                  <input className="form-input" required value={docForm.file_name} onChange={(e) => setDocForm({ ...docForm, file_name: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">File Size (bytes)</label>
                    <input className="form-input" type="number" required min={0} value={docForm.file_size_bytes} onChange={(e) => setDocForm({ ...docForm, file_size_bytes: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">MIME Type</label>
                    <input className="form-input" required value={docForm.mime_type} onChange={(e) => setDocForm({ ...docForm, mime_type: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Storage Path</label>
                  <input className="form-input" required value={docForm.storage_path} onChange={(e) => setDocForm({ ...docForm, storage_path: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Uploading...' : 'Upload'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showVerifyModal && selectedDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Verify Document</h3>
              <button className="modal-close" onClick={() => setShowVerifyModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleVerify}>
              <div className="modal-body">
                <p style={{ marginBottom: '1rem' }}>Document: <strong>{selectedDoc.file_name}</strong></p>
                <div className="form-group">
                  <label className="form-label required">Status</label>
                  <select className="form-select" required value={verifyForm.status} onChange={(e) => setVerifyForm({ ...verifyForm, status: e.target.value as DocumentVerificationStatus })}>
                    {DOCUMENT_VERIFICATION_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s}</option>))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-textarea" value={verifyForm.verification_notes || ''} onChange={(e) => setVerifyForm({ ...verifyForm, verification_notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showPayModal && selectedEmi && (
        <div className="modal-overlay" onClick={() => setShowPayModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Mark EMI as Paid</h3>
              <button className="modal-close" onClick={() => setShowPayModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleMarkPaid}>
              <div className="modal-body">
                <p style={{ marginBottom: '1rem' }}>Installment #{selectedEmi.installment_number} — {formatCurrency(selectedEmi.total_amount)}</p>
                <div className="form-group">
                  <label className="form-label required">Payment Reference</label>
                  <input className="form-input" required value={payForm.payment_reference} onChange={(e) => setPayForm({ payment_reference: e.target.value })} placeholder="Transaction ID / UTR" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowPayModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success" disabled={submitting}>{submitting ? 'Processing...' : 'Mark Paid'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}