import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_application, update_loan_application, submit_loan_application, approve_loan_application, reject_loan_application, list_documents, list_payments, create_document, verify_document, process_payment } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { LoanApplication, LoanApplicationUpdate, LoanApprovalRequest, LoanRejectionRequest, Document, Payment, DocumentCreate, DocumentVerificationRequest, DOCUMENT_TYPE_OPTIONS, VERIFICATION_STATUS_OPTIONS } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplication | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [verifyingDoc, setVerifyingDoc] = useState<Document | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [editData, setEditData] = useState<LoanApplicationUpdate>({});
  const [approveData, setApproveData] = useState<LoanApprovalRequest>({ amount_approved: 0, interest_rate: 5, approved_by: '' });
  const [rejectData, setRejectData] = useState<LoanRejectionRequest>({ rejection_reason: '' });
  const [docData, setDocData] = useState<DocumentCreate>({ borrower_id: '', document_type: 'id_proof', file_name: '', file_url: '', file_size_bytes: 0, mime_type: 'application/pdf' });
  const [verifyData, setVerifyData] = useState<DocumentVerificationRequest>({ status: 'verified', verified_by: '', verification_notes: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [application, docs, pays] = await Promise.all([get_loan_application(id), list_documents({ loan_application_id: id, page_size: 100 }), list_payments({ loan_application_id: id, page_size: 100 })]);
      setApp(application);
      setDocuments(docs.items);
      setPayments(pays.items);
      setApproveData(d => ({ ...d, amount_approved: application.amount_requested }));
      if (application.borrower_id) {
        setDocData(d => ({ ...d, borrower_id: application.borrower_id, loan_application_id: id }));
      }
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id]);
  const handleEdit = async () => {
    if (!id) return;
    try {
      await update_loan_application(id, editData);
      setShowEditModal(false);
      loadData();
      showToast('Application updated');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleSubmit = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    try {
      await submit_loan_application(id);
      loadData();
      showToast('Application submitted');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleApprove = async () => {
    if (!id) return;
    try {
      await approve_loan_application(id, approveData);
      setShowApproveModal(false);
      loadData();
      showToast('Application approved');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleReject = async () => {
    if (!id) return;
    try {
      await reject_loan_application(id, rejectData);
      setShowRejectModal(false);
      loadData();
      showToast('Application rejected');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleCreateDoc = async () => {
    try {
      await create_document(docData);
      setShowDocModal(false);
      loadData();
      showToast('Document uploaded');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleVerify = async () => {
    if (!verifyingDoc) return;
    try {
      await verify_document(verifyingDoc.id, verifyData);
      setShowVerifyModal(false);
      setVerifyingDoc(null);
      loadData();
      showToast('Document verified');
    } catch (e) { showToast((e as Error).message); }
  };
  const handleProcessPayment = async (paymentId: string) => {
    setProcessing(paymentId);
    try {
      await process_payment(paymentId);
      loadData();
      showToast('Payment processed');
    } catch (e) { showToast((e as Error).message); }
    finally { setProcessing(null); }
  };
  const openEditModal = () => {
    if (!app) return;
    setEditData({ amount_requested: app.amount_requested, term_months: app.term_months, purpose: app.purpose });
    setShowEditModal(true);
  };
  const openVerifyModal = (doc: Document) => {
    setVerifyingDoc(doc);
    setVerifyData({ status: 'verified', verified_by: '', verification_notes: '' });
    setShowVerifyModal(true);
  };
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const getLoanTypePill = (type: string) => {
    const map: Record<string, string> = { personal: 'pill-blue', home: 'pill-green', auto: 'pill-orange' };
    return <span className={`pill ${map[type] || 'pill-gray'}`}>{type}</span>;
  };
  const getDocStatusPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-yellow', verified: 'pill-green', rejected: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  const getPaymentStatusPill = (status: string) => {
    const map: Record<string, string> = { scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', retry_pending: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const docColumns: Column<Document>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => getDocStatusPill(String(v)) },
    { key: 'created_at', header: 'Uploaded', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => row.status === 'pending' ? (
      <button className="icon-btn" title="Verify" onClick={() => openVerifyModal(row)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
      </button>
    ) : null }
  ];
  const payColumns: Column<Payment>[] = [
    { key: 'payment_number', header: 'Payment #' },
    { key: 'payment_type', header: 'Type' },
    { key: 'amount', header: 'Amount', render: (v) => formatCurrency(Number(v)) },
    { key: 'due_date', header: 'Due Date', render: (v) => formatDate(String(v)) },
    { key: 'status', header: 'Status', render: (v) => getPaymentStatusPill(String(v)) },
    { key: 'paid_date', header: 'Paid Date', render: (v) => v ? formatDate(String(v)) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="icon-btn" title="View" onClick={() => { setSelectedPayment(row); setShowPaymentModal(true); }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
        {(row.status === 'scheduled' || row.status === 'retry_pending') && (
          <button className="btn btn-sm btn-success" disabled={processing === row.id} onClick={() => handleProcessPayment(row.id)}>
            {processing === row.id ? 'Processing...' : 'Process'}
          </button>
        )}
      </div>
    )}
  ];
  if (loading) return <div className="loading">Loading application...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!app) return <div className="error-message">Application not found</div>;
  return (
    <div>
      <div className="detail-header">
        <div>
          <h2>Application {app.application_number}</h2>
          <div style={{ marginTop: '0.5rem' }}>{getStatusPill(app.status)} {getLoanTypePill(app.loan_type)}</div>
        </div>
        <div className="detail-header-actions">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>Back</button>
          {app.status === 'draft' && <button className="btn btn-primary" onClick={openEditModal}>Edit</button>}
          {app.status === 'draft' && <button className="btn btn-success" onClick={handleSubmit}>Submit for Review</button>}
          {app.status === 'under_review' && <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>}
          {app.status === 'under_review' && <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <h3>Loan Details</h3>
          <div className="detail-item"><label>Amount Requested</label><span>{formatCurrency(app.amount_requested)}</span></div>
          {app.amount_approved && <div className="detail-item"><label>Amount Approved</label><span>{formatCurrency(app.amount_approved)}</span></div>}
          <div className="detail-item"><label>Term</label><span>{app.term_months} months</span></div>
          {app.interest_rate && <div className="detail-item"><label>Interest Rate</label><span>{app.interest_rate}%</span></div>}
          {app.monthly_payment && <div className="detail-item"><label>Monthly Payment</label><span>{formatCurrency(app.monthly_payment)}</span></div>}
          <div className="detail-item"><label>Purpose</label><span>{app.purpose}</span></div>
        </div>
        <div className="detail-section">
          <h3>Borrower</h3>
          {app.borrower ? (
            <>
              <div className="detail-item"><label>Name</label><span>{app.borrower.first_name} {app.borrower.last_name}</span></div>
              <div className="detail-item"><label>Email</label><span>{app.borrower.email}</span></div>
              <div className="detail-item"><label>Phone</label><span>{app.borrower.phone}</span></div>
              <div className="detail-item"><label>Credit Score</label><span>{app.credit_score_at_application ?? app.borrower.credit_score ?? 'N/A'}</span></div>
              {app.debt_to_income_ratio && <div className="detail-item"><label>DTI Ratio</label><span>{app.debt_to_income_ratio}%</span></div>}
            </>
          ) : <p style={{ color: 'var(--gray-500)' }}>Borrower ID: {app.borrower_id}</p>}
        </div>
        <div className="detail-section">
          <h3>Timeline</h3>
          <div className="detail-item"><label>Created</label><span>{formatDate(app.created_at)}</span></div>
          <div className="detail-item"><label>Last Updated</label><span>{formatDate(app.updated_at)}</span></div>
          {app.approved_at && <div className="detail-item"><label>Approved</label><span>{formatDate(app.approved_at)}</span></div>}
          {app.approved_by && <div className="detail-item"><label>Approved By</label><span>{app.approved_by}</span></div>}
          {app.disbursed_at && <div className="detail-item"><label>Disbursed</label><span>{formatDate(app.disbursed_at)}</span></div>}
          {app.rejection_reason && <div className="detail-item"><label>Rejection Reason</label><span style={{ color: 'var(--danger)' }}>{app.rejection_reason}</span></div>}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header"><span className="card-title">Documents</span><button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>+ Upload Document</button></div>
        {documents.length === 0 ? <div className="card-body"><p style={{ color: 'var(--gray-500)' }}>No documents</p></div> : <DataTable data={documents} columns={docColumns} keyField="id" />}
      </div>
      <div className="card">
        <div className="card-header"><span className="card-title">Payments</span></div>
        {payments.length === 0 ? <div className="card-body"><p style={{ color: 'var(--gray-500)' }}>No payments scheduled</p></div> : <DataTable data={payments} columns={payColumns} keyField="id" />}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Edit Application</span><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group"><label>Amount <span className="required">*</span></label><input type="number" className="form-input" value={editData.amount_requested || 0} onChange={e => setEditData(d => ({ ...d, amount_requested: Number(e.target.value) }))} /></div>
                <div className="form-group"><label>Term (months) <span className="required">*</span></label><input type="number" className="form-input" value={editData.term_months || 0} onChange={e => setEditData(d => ({ ...d, term_months: Number(e.target.value) }))} /></div>
              </div>
              <div className="form-group"><label>Purpose <span className="required">*</span></label><textarea className="form-textarea" value={editData.purpose || ''} onChange={e => setEditData(d => ({ ...d, purpose: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleEdit}>Save</button></div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Approve Application</span><button className="modal-close" onClick={() => setShowApproveModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Amount Approved <span className="required">*</span></label><input type="number" className="form-input" value={approveData.amount_approved} onChange={e => setApproveData(d => ({ ...d, amount_approved: Number(e.target.value) }))} /></div>
              <div className="form-group"><label>Interest Rate (%) <span className="required">*</span></label><input type="number" step="0.1" className="form-input" value={approveData.interest_rate} onChange={e => setApproveData(d => ({ ...d, interest_rate: Number(e.target.value) }))} /></div>
              <div className="form-group"><label>Approved By <span className="required">*</span></label><input className="form-input" value={approveData.approved_by} onChange={e => setApproveData(d => ({ ...d, approved_by: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button><button className="btn btn-success" onClick={handleApprove}>Approve</button></div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Reject Application</span><button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Rejection Reason <span className="required">*</span></label><textarea className="form-textarea" value={rejectData.rejection_reason} onChange={e => setRejectData(d => ({ ...d, rejection_reason: e.target.value }))} placeholder="Explain why this application is being rejected..." /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button><button className="btn btn-danger" onClick={handleReject}>Reject</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Upload Document</span><button className="modal-close" onClick={() => setShowDocModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label>Document Type <span className="required">*</span></label><select className="form-select" value={docData.document_type} onChange={e => setDocData(d => ({ ...d, document_type: e.target.value as typeof docData.document_type }))}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label>File Name <span className="required">*</span></label><input className="form-input" value={docData.file_name} onChange={e => setDocData(d => ({ ...d, file_name: e.target.value }))} /></div>
              <div className="form-group"><label>File URL <span className="required">*</span></label><input className="form-input" value={docData.file_url} onChange={e => setDocData(d => ({ ...d, file_url: e.target.value }))} /></div>
              <div className="form-row">
                <div className="form-group"><label>File Size (bytes)</label><input type="number" className="form-input" value={docData.file_size_bytes} onChange={e => setDocData(d => ({ ...d, file_size_bytes: Number(e.target.value) }))} /></div>
                <div className="form-group"><label>MIME Type</label><input className="form-input" value={docData.mime_type} onChange={e => setDocData(d => ({ ...d, mime_type: e.target.value }))} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreateDoc}>Upload</button></div>
          </div>
        </div>
      )}
      {showVerifyModal && verifyingDoc && (
        <div className="modal-overlay" onClick={() => setShowVerifyModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Verify Document</span><button className="modal-close" onClick={() => setShowVerifyModal(false)}>×</button></div>
            <div className="modal-body">
              <p style={{ marginBottom: '1rem' }}>Document: <strong>{verifyingDoc.file_name}</strong></p>
              <div className="form-group"><label>Status <span className="required">*</span></label><select className="form-select" value={verifyData.status} onChange={e => setVerifyData(d => ({ ...d, status: e.target.value as typeof verifyData.status }))}>{VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              <div className="form-group"><label>Verified By <span className="required">*</span></label><input className="form-input" value={verifyData.verified_by} onChange={e => setVerifyData(d => ({ ...d, verified_by: e.target.value }))} /></div>
              <div className="form-group"><label>Notes</label><textarea className="form-textarea" value={verifyData.verification_notes || ''} onChange={e => setVerifyData(d => ({ ...d, verification_notes: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowVerifyModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleVerify}>Verify</button></div>
          </div>
        </div>
      )}
      {showPaymentModal && selectedPayment && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><span className="modal-title">Payment Details</span><button className="modal-close" onClick={() => setShowPaymentModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="detail-item"><label>Payment Number</label><span>{selectedPayment.payment_number}</span></div>
              <div className="detail-item"><label>Type</label><span>{selectedPayment.payment_type}</span></div>
              <div className="detail-item"><label>Amount</label><span>{formatCurrency(selectedPayment.amount)}</span></div>
              <div className="detail-item"><label>Principal</label><span>{formatCurrency(selectedPayment.principal_amount)}</span></div>
              <div className="detail-item"><label>Interest</label><span>{formatCurrency(selectedPayment.interest_amount)}</span></div>
              <div className="detail-item"><label>Due Date</label><span>{formatDate(selectedPayment.due_date)}</span></div>
              <div className="detail-item"><label>Paid Date</label><span>{selectedPayment.paid_date ? formatDate(selectedPayment.paid_date) : '-'}</span></div>
              <div className="detail-item"><label>Status</label><span>{getPaymentStatusPill(selectedPayment.status)}</span></div>
              {selectedPayment.failure_reason && <div className="detail-item"><label>Failure Reason</label><span style={{ color: 'var(--danger)' }}>{selectedPayment.failure_reason}</span></div>}
              {selectedPayment.transaction_reference && <div className="detail-item"><label>Transaction Ref</label><span>{selectedPayment.transaction_reference}</span></div>}
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowPaymentModal(false)}>Close</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}