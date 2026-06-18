import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, verify_application, submit_decision, create_offer, accept_offer, disburse_funds, list_documents, upload_document, delete_document, list_underwriting_notes, create_underwriting_note } from '../api-client';
import type { ApplicationResponse, DocumentResponse, UnderwritingNoteResponse, DecisionCreate, OfferCreate, DisbursementCreate, DocumentCreate, UnderwritingNoteCreate, ApplicationStatus, VerificationStatus, Decision, DocumentType, LoanTerm } from '../types';
import { DOCUMENT_TYPE_OPTIONS, LOAN_TERM_OPTIONS } from '../types';
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [notes, setNotes] = useState<UnderwritingNoteResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showDisburseModal, setShowDisburseModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [decisionForm, setDecisionForm] = useState<DecisionCreate>({ decision: 'approved', underwriter_name: '', decision_reason: '' });
  const [offerForm, setOfferForm] = useState<OfferCreate>({ approved_amount: 0, interest_rate: 12, term_months: 36, origination_fee: 0 });
  const [disburseForm, setDisburseForm] = useState<DisbursementCreate>({ bank_account_number: '', bank_routing_number: '', account_holder_name: '' });
  const [documentForm, setDocumentForm] = useState<Omit<DocumentCreate, 'application_id'>>({ document_type: 'income_verification', file_name: '', file_url: '' });
  const [noteForm, setNoteForm] = useState<Omit<UnderwritingNoteCreate, 'application_id'>>({ note_text: '', author_name: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, docsData, notesData] = await Promise.all([
        get_application(id),
        list_documents({ application_id: id }),
        list_underwriting_notes({ application_id: id })
      ]);
      setApp(appData);
      setDocuments(docsData.items);
      setNotes(notesData.items);
      setOfferForm({ approved_amount: appData.requested_amount, interest_rate: 12, term_months: appData.loan_term_months as LoanTerm, origination_fee: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleVerify = async () => {
    if (!id) return;
    setActionLoading('verify');
    try {
      await verify_application(id);
      setToast({ message: 'Verification completed', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };
  const handleDecision = async () => {
    if (!id) return;
    setActionLoading('decision');
    try {
      await submit_decision(id, decisionForm);
      setToast({ message: `Application ${decisionForm.decision}`, type: 'success' });
      setShowDecisionModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };
  const handleOffer = async () => {
    if (!id) return;
    setActionLoading('offer');
    try {
      await create_offer(id, offerForm);
      setToast({ message: 'Offer created and sent', type: 'success' });
      setShowOfferModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };
  const handleAcceptOffer = async () => {
    if (!id) return;
    setActionLoading('accept');
    try {
      await accept_offer(id);
      setToast({ message: 'Offer accepted', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };
  const handleDisburse = async () => {
    if (!id) return;
    setActionLoading('disburse');
    try {
      await disburse_funds(id, disburseForm);
      setToast({ message: 'Disbursement initiated', type: 'success' });
      setShowDisburseModal(false);
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };
  const handleUploadDocument = async () => {
    if (!id) return;
    setActionLoading('upload');
    try {
      await upload_document({ ...documentForm, application_id: id });
      setToast({ message: 'Document uploaded', type: 'success' });
      setShowDocumentModal(false);
      setDocumentForm({ document_type: 'income_verification', file_name: '', file_url: '' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };
  const handleDeleteDocument = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setToast({ message: 'Document deleted', type: 'success' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    }
  };
  const handleAddNote = async () => {
    if (!id) return;
    setActionLoading('note');
    try {
      await create_underwriting_note({ ...noteForm, application_id: id });
      setToast({ message: 'Note added', type: 'success' });
      setShowNoteForm(false);
      setNoteForm({ note_text: '', author_name: '' });
      loadData();
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setActionLoading(null);
    }
  };
  const getStatusPill = (status: ApplicationStatus) => {
    const colors: Record<ApplicationStatus, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green',
      declined: 'pill-red', offer_sent: 'pill-purple', offer_accepted: 'pill-teal', disbursed: 'pill-emerald'
    };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getVerificationPill = (status: VerificationStatus | null) => {
    if (!status) return <span className="pill pill-gray">pending</span>;
    const colors: Record<VerificationStatus, string> = { pending: 'pill-gray', passed: 'pill-green', failed: 'pill-red', manual_review: 'pill-orange' };
    return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
  };
  const getDocTypePill = (type: string) => {
    const colors: Record<string, string> = { income_verification: 'pill-blue', id_document: 'pill-purple', bank_statement: 'pill-teal', promissory_note: 'pill-indigo', disclosure: 'pill-slate' };
    return <span className={`pill ${colors[type] || 'pill-gray'}`}>{type.replace('_', ' ')}</span>;
  };
  const formatCurrency = (val: number | null) => val ? `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-';
  const getCreditScoreClass = (score: number | null) => {
    if (score === null) return '';
    if (score < 600) return 'low';
    if (score <= 700) return 'medium';
    return 'high';
  };
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!app) return null;
  const canVerify = app.status === 'submitted';
  const canDecide = app.status === 'under_review';
  const canOffer = app.status === 'approved';
  const canAccept = app.status === 'offer_sent' && app.offer_expires_at && new Date(app.offer_expires_at) > new Date();
  const canDisburse = app.status === 'offer_accepted';
  return (
    <div>
      <a className="back-link" onClick={() => navigate('/applications')} style={{ cursor: 'pointer' }}>← Back to Applications</a>
      <div className="page-header">
        <div>
          <h1 className="page-title">{app.application_number}</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '0.25rem' }}>{app.applicant_first_name} {app.applicant_last_name}</p>
        </div>
        {getStatusPill(app.status)}
      </div>
      <div className="actions-bar">
        {canVerify && <button className="btn btn-primary" onClick={handleVerify} disabled={actionLoading === 'verify'}>{actionLoading === 'verify' ? 'Verifying...' : 'Run Verification'}</button>}
        {canDecide && (
          <>
            <button className="btn btn-success" onClick={() => { setDecisionForm({ ...decisionForm, decision: 'approved' }); setShowDecisionModal(true); }}>Approve</button>
            <button className="btn btn-danger" onClick={() => { setDecisionForm({ ...decisionForm, decision: 'declined' }); setShowDecisionModal(true); }}>Decline</button>
          </>
        )}
        {canOffer && <button className="btn btn-primary" onClick={() => setShowOfferModal(true)}>Create Offer</button>}
        {canAccept && <button className="btn btn-success" onClick={handleAcceptOffer} disabled={actionLoading === 'accept'}>{actionLoading === 'accept' ? 'Accepting...' : 'Accept Offer'}</button>}
        {canDisburse && <button className="btn btn-primary" onClick={() => setShowDisburseModal(true)}>Disburse Funds</button>}
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="detail-section-title">Applicant Information</div>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{app.applicant_first_name} {app.applicant_last_name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{app.applicant_email}</span></div>
          <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{app.applicant_phone}</span></div>
          <div className="detail-row"><span className="detail-label">DOB</span><span className="detail-value">{app.applicant_dob}</span></div>
          <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{app.address_street}, {app.address_city}, {app.address_state} {app.address_zip}</span></div>
        </div>
        <div className="card">
          <div className="detail-section-title">Employment</div>
          <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{app.employer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Job Title</span><span className="detail-value">{app.job_title}</span></div>
          <div className="detail-row"><span className="detail-label">Start Date</span><span className="detail-value">{app.employment_start_date}</span></div>
          <div className="detail-row"><span className="detail-label">Annual Income</span><span className="detail-value">{formatCurrency(app.annual_income)}</span></div>
        </div>
        <div className="card">
          <div className="detail-section-title">Loan Request</div>
          <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(app.requested_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value">{app.loan_purpose.replace('_', ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Term</span><span className="detail-value">{app.loan_term_months} months</span></div>
        </div>
        <div className="card">
          <div className="detail-section-title">Verification & Credit</div>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{getVerificationPill(app.verification_status)}</span></div>
          <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value"><span className={`credit-score ${getCreditScoreClass(app.credit_score)}`}>{app.credit_score ?? '-'}</span></span></div>
          <div className="detail-row"><span className="detail-label">DTI Ratio</span><span className="detail-value">{app.dti_ratio ? `${(app.dti_ratio * 100).toFixed(1)}%` : '-'}</span></div>
          {app.decision_reason && <div className="detail-row"><span className="detail-label">Decision Reason</span><span className="detail-value">{app.decision_reason}</span></div>}
        </div>
        {(app.approved_amount || app.interest_rate) && (
          <div className="card">
            <div className="detail-section-title">Offer Details</div>
            <div className="detail-row"><span className="detail-label">Approved Amount</span><span className="detail-value">{formatCurrency(app.approved_amount)}</span></div>
            <div className="detail-row"><span className="detail-label">Interest Rate</span><span className="detail-value">{app.interest_rate}%</span></div>
            <div className="detail-row"><span className="detail-label">Monthly Payment</span><span className="detail-value">{formatCurrency(app.monthly_payment)}</span></div>
            {app.offer_expires_at && <div className="detail-row"><span className="detail-label">Expires</span><span className="detail-value">{new Date(app.offer_expires_at).toLocaleString()}</span></div>}
          </div>
        )}
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="detail-section-title" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>Documents</div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowDocumentModal(true)}>Upload Document</button>
        </div>
        {documents.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No documents uploaded.</p>
        ) : (
          <div className="documents-list">
            {documents.map(doc => (
              <div key={doc.id} className="document-item">
                <div className="document-info">
                  <span className="document-icon">📄</span>
                  <div>
                    <div className="document-name">{doc.file_name}</div>
                    <div className="document-meta">{getDocTypePill(doc.document_type)} · {doc.file_size_bytes ? `${(doc.file_size_bytes / 1024).toFixed(1)} KB` : '-'}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {doc.verified && <span className="verified-badge">✓ Verified</span>}
                  <button className="btn btn-icon btn-sm" onClick={() => handleDeleteDocument(doc.id)}>🗑️</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div className="detail-section-title" style={{ marginBottom: 0, borderBottom: 'none', paddingBottom: 0 }}>Underwriting Notes</div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNoteForm(true)}>Add Note</button>
        </div>
        {showNoteForm && (
          <div style={{ marginBottom: '1rem', padding: '1rem', background: 'var(--bg)', borderRadius: '8px' }}>
            <div className="form-group">
              <label className="form-label">Your Name <span className="required">*</span></label>
              <input className="form-input" value={noteForm.author_name} onChange={(e) => setNoteForm({ ...noteForm, author_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Note <span className="required">*</span></label>
              <textarea className="form-textarea" value={noteForm.note_text} onChange={(e) => setNoteForm({ ...noteForm, note_text: e.target.value })}></textarea>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-primary btn-sm" onClick={handleAddNote} disabled={actionLoading === 'note'}>{actionLoading === 'note' ? 'Adding...' : 'Add Note'}</button>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowNoteForm(false)}>Cancel</button>
            </div>
          </div>
        )}
        {notes.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No notes yet.</p>
        ) : (
          <div className="notes-list">
            {notes.map(note => (
              <div key={note.id} className="note-item">
                <div className="note-header">
                  <span className="note-author">{note.author_name}</span>
                  <span className="note-date">{new Date(note.created_at).toLocaleString()}</span>
                </div>
                <div className="note-text">{note.note_text}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {showDecisionModal && (
        <div className="modal-overlay" onClick={() => setShowDecisionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Submit Decision</h2>
              <button className="modal-close" onClick={() => setShowDecisionModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Decision <span className="required">*</span></label>
                <div className="radio-group">
                  <label className="radio-label"><input type="radio" name="decision" checked={decisionForm.decision === 'approved'} onChange={() => setDecisionForm({ ...decisionForm, decision: 'approved' })} /> Approve</label>
                  <label className="radio-label"><input type="radio" name="decision" checked={decisionForm.decision === 'declined'} onChange={() => setDecisionForm({ ...decisionForm, decision: 'declined' })} /> Decline</label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Underwriter Name <span className="required">*</span></label>
                <input className="form-input" value={decisionForm.underwriter_name} onChange={(e) => setDecisionForm({ ...decisionForm, underwriter_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <textarea className="form-textarea" value={decisionForm.decision_reason || ''} onChange={(e) => setDecisionForm({ ...decisionForm, decision_reason: e.target.value })}></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDecisionModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDecision} disabled={actionLoading === 'decision'}>{actionLoading === 'decision' ? 'Submitting...' : 'Submit Decision'}</button>
            </div>
          </div>
        </div>
      )}
      {showOfferModal && (
        <div className="modal-overlay" onClick={() => setShowOfferModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Loan Offer</h2>
              <button className="modal-close" onClick={() => setShowOfferModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Approved Amount <span className="required">*</span></label>
                <input className="form-input" type="number" min="1000" max="50000" value={offerForm.approved_amount} onChange={(e) => setOfferForm({ ...offerForm, approved_amount: Number(e.target.value) })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Interest Rate (%) <span className="required">*</span></label>
                  <input className="form-input" type="number" min="0" max="36" step="0.1" value={offerForm.interest_rate} onChange={(e) => setOfferForm({ ...offerForm, interest_rate: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Term (months) <span className="required">*</span></label>
                  <select className="form-select" value={offerForm.term_months} onChange={(e) => setOfferForm({ ...offerForm, term_months: Number(e.target.value) as LoanTerm })}>
                    {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Origination Fee</label>
                <input className="form-input" type="number" min="0" value={offerForm.origination_fee || 0} onChange={(e) => setOfferForm({ ...offerForm, origination_fee: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowOfferModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleOffer} disabled={actionLoading === 'offer'}>{actionLoading === 'offer' ? 'Creating...' : 'Create Offer'}</button>
            </div>
          </div>
        </div>
      )}
      {showDisburseModal && (
        <div className="modal-overlay" onClick={() => setShowDisburseModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Disburse Funds</h2>
              <button className="modal-close" onClick={() => setShowDisburseModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Account Holder Name <span className="required">*</span></label>
                <input className="form-input" value={disburseForm.account_holder_name} onChange={(e) => setDisburseForm({ ...disburseForm, account_holder_name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Account Number <span className="required">*</span></label>
                  <input className="form-input" value={disburseForm.bank_account_number} onChange={(e) => setDisburseForm({ ...disburseForm, bank_account_number: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Routing Number <span className="required">*</span></label>
                  <input className="form-input" maxLength={9} value={disburseForm.bank_routing_number} onChange={(e) => setDisburseForm({ ...disburseForm, bank_routing_number: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDisburseModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDisburse} disabled={actionLoading === 'disburse'}>{actionLoading === 'disburse' ? 'Processing...' : 'Disburse Funds'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocumentModal && (
        <div className="modal-overlay" onClick={() => setShowDocumentModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowDocumentModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <select className="form-select" value={documentForm.document_type} onChange={(e) => setDocumentForm({ ...documentForm, document_type: e.target.value as DocumentType })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File Name <span className="required">*</span></label>
                <input className="form-input" value={documentForm.file_name} onChange={(e) => setDocumentForm({ ...documentForm, file_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">File URL <span className="required">*</span></label>
                <input className="form-input" value={documentForm.file_url} onChange={(e) => setDocumentForm({ ...documentForm, file_url: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocumentModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUploadDocument} disabled={actionLoading === 'upload'}>{actionLoading === 'upload' ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}