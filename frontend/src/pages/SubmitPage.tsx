import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, submit_application, verify_application, make_decision, list_application_documents, upload_document, delete_document, create_offer } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, DocumentResponse, DocumentCreate, DecisionCreate, OfferCreate, LoanPurpose, LoanTerm, Decision, DocumentType } from '../types';
import { LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
export default function SubmitPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [docs, setDocs] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [toastError, setToastError] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDecision, setShowDecision] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [showOffer, setShowOffer] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [decisionForm, setDecisionForm] = useState<DecisionCreate>({ decision: 'approved' });
  const [uploadForm, setUploadForm] = useState<DocumentCreate>({ document_type: 'pay_stub', file_name: '', file_url: '' });
  const [offerForm, setOfferForm] = useState<OfferCreate>({ application_id: '', interest_rate: 12, origination_fee: 100 });
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [id]);
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, docsData] = await Promise.all([get_application(id), list_application_documents(id)]);
      setApp(appData);
      setDocs(docsData.items);
      setOfferForm(f => ({ ...f, application_id: id }));
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setLoading(false);
    }
  };
  const showToast = (msg: string, error = false) => {
    setToast(msg);
    setToastError(error);
    setTimeout(() => setToast(null), 3000);
  };
  const formatCurrency = (val: number) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2 });
  const formatDate = (val: string) => new Date(val).toLocaleDateString('en-US');
  const getStatusPill = (status: string) => {
    const styles: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green',
      declined: 'pill-red', offer_sent: 'pill-purple', offer_accepted: 'pill-teal', disbursed: 'pill-emerald',
      pending: 'pill-gray', passed: 'pill-green', failed: 'pill-red', manual_review: 'pill-orange'
    };
    return <span className={`pill ${styles[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const handleSubmitApp = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    setActionLoading('submit');
    try {
      const updated = await submit_application(id);
      setApp(updated);
      showToast('Application submitted');
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setActionLoading(null);
    }
  };
  const handleVerify = async () => {
    if (!id) return;
    setActionLoading('verify');
    try {
      await verify_application(id);
      await loadData();
      showToast('Verification completed');
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setActionLoading(null);
    }
  };
  const openEdit = () => {
    if (!app) return;
    setEditForm({
      first_name: app.first_name, last_name: app.last_name, email: app.email, phone: app.phone,
      street_address: app.street_address, city: app.city, state: app.state, zip_code: app.zip_code,
      employer_name: app.employer_name, job_title: app.job_title,
      annual_income: app.annual_income, monthly_debt_payments: app.monthly_debt_payments,
      loan_amount: app.loan_amount, loan_purpose: app.loan_purpose, loan_term_months: app.loan_term_months as LoanTerm
    });
    setShowEdit(true);
  };
  const handleEditSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setShowEdit(false);
      showToast('Application updated');
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setSaving(false);
    }
  };
  const openDecision = (decision: Decision) => {
    setDecisionForm({ decision, decline_reason: null, underwriter_notes: null });
    setShowDecision(true);
  };
  const handleDecisionSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await make_decision(id, decisionForm);
      setApp(updated);
      setShowDecision(false);
      showToast(`Application ${decisionForm.decision}`);
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setSaving(false);
    }
  };
  const handleUploadSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await upload_document(id, uploadForm);
      const docsData = await list_application_documents(id);
      setDocs(docsData.items);
      setShowUpload(false);
      setUploadForm({ document_type: 'pay_stub', file_name: '', file_url: '' });
      showToast('Document uploaded');
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setSaving(false);
    }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!id || !window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setDocs(d => d.filter(doc => doc.id !== docId));
      showToast('Document deleted');
    } catch (e) {
      showToast((e as Error).message, true);
    }
  };
  const handleOfferSave = async () => {
    setSaving(true);
    try {
      const offer = await create_offer(offerForm);
      showToast('Offer created');
      navigate(`/offers/${offer.id}`);
    } catch (e) {
      showToast((e as Error).message, true);
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <div className="loading">Loading application...</div>;
  if (!app) return <div className="empty-state"><div className="empty-state-title">Application not found</div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Application {app.application_number}</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/applications')}>← Back</button>
      </div>
      <div className="actions-bar">
        {(app.status === 'draft' || app.status === 'submitted') && (
          <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
        )}
        {app.status === 'draft' && (
          <button className="btn btn-primary" onClick={handleSubmitApp} disabled={actionLoading === 'submit'}>
            {actionLoading === 'submit' ? 'Submitting...' : 'Submit for Review'}
          </button>
        )}
        {app.status === 'submitted' && (
          <button className="btn btn-primary" onClick={handleVerify} disabled={actionLoading === 'verify'}>
            {actionLoading === 'verify' ? 'Verifying...' : 'Run Verification'}
          </button>
        )}
        {app.status === 'under_review' && (
          <>
            <button className="btn btn-success" onClick={() => openDecision('approved')}>Approve</button>
            <button className="btn btn-danger" onClick={() => openDecision('declined')}>Decline</button>
          </>
        )}
        {app.status === 'approved' && (
          <button className="btn btn-primary" onClick={() => setShowOffer(true)}>Generate Offer</button>
        )}
        <button className="btn btn-secondary" onClick={() => setShowUpload(true)}>Upload Document</button>
      </div>
      <div className="detail-grid">
        <div className="detail-section">
          <div className="detail-section-header">Application Status</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Status</span>{getStatusPill(app.status)}</div>
            {app.verification_status && <div className="detail-row"><span className="detail-label">Verification</span>{getStatusPill(app.verification_status)}</div>}
            {app.credit_score && <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{app.credit_score}</span></div>}
            {app.dti_ratio !== null && <div className="detail-row"><span className="detail-label">DTI Ratio</span><span className="detail-value">{(app.dti_ratio * 100).toFixed(1)}%</span></div>}
            {app.decline_reason && <div className="detail-row"><span className="detail-label">Decline Reason</span><span className="detail-value">{app.decline_reason}</span></div>}
            {app.underwriter_notes && <div className="detail-row"><span className="detail-label">Notes</span><span className="detail-value">{app.underwriter_notes}</span></div>}
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Personal Information</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{app.first_name} {app.last_name}</span></div>
            <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{app.email}</span></div>
            <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{app.phone}</span></div>
            <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(app.date_of_birth)}</span></div>
            <div className="detail-row"><span className="detail-label">SSN</span><span className="detail-value">•••-••-{app.ssn_last_four}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Address</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Street</span><span className="detail-value">{app.street_address}</span></div>
            <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{app.city}</span></div>
            <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{app.state}</span></div>
            <div className="detail-row"><span className="detail-label">ZIP</span><span className="detail-value">{app.zip_code}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Employment</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{app.employer_name}</span></div>
            <div className="detail-row"><span className="detail-label">Job Title</span><span className="detail-value">{app.job_title}</span></div>
            <div className="detail-row"><span className="detail-label">Start Date</span><span className="detail-value">{formatDate(app.employment_start_date)}</span></div>
            <div className="detail-row"><span className="detail-label">Annual Income</span><span className="detail-value">{formatCurrency(app.annual_income)}</span></div>
            <div className="detail-row"><span className="detail-label">Monthly Debt</span><span className="detail-value">{formatCurrency(app.monthly_debt_payments)}</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Loan Details</div>
          <div className="detail-section-body">
            <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(app.loan_amount)}</span></div>
            <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value">{app.loan_purpose.replace('_', ' ')}</span></div>
            <div className="detail-row"><span className="detail-label">Term</span><span className="detail-value">{app.loan_term_months} months</span></div>
          </div>
        </div>
        <div className="detail-section">
          <div className="detail-section-header">Documents ({docs.length})</div>
          <div className="detail-section-body">
            {docs.length === 0 ? (
              <div style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>No documents uploaded</div>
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
                      <button className="btn-icon danger" onClick={() => handleDeleteDoc(doc.id)}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEdit(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Loan Amount</label>
                  <input type="number" className="form-input" value={editForm.loan_amount || ''} onChange={e => setEditForm(f => ({ ...f, loan_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Loan Purpose</label>
                  <select className="form-select" value={editForm.loan_purpose || ''} onChange={e => setEditForm(f => ({ ...f, loan_purpose: e.target.value as LoanPurpose }))}>
                    {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Loan Term</label>
                <select className="form-select" value={editForm.loan_term_months || ''} onChange={e => setEditForm(f => ({ ...f, loan_term_months: Number(e.target.value) as LoanTerm }))}>
                  {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEdit(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEditSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showDecision && (
        <div className="modal-overlay" onClick={() => setShowDecision(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Make Decision</h2>
              <button className="modal-close" onClick={() => setShowDecision(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Decision</label>
                <div className="radio-group">
                  <label className="radio-option">
                    <input type="radio" checked={decisionForm.decision === 'approved'} onChange={() => setDecisionForm(f => ({ ...f, decision: 'approved' }))} />
                    Approve
                  </label>
                  <label className="radio-option">
                    <input type="radio" checked={decisionForm.decision === 'declined'} onChange={() => setDecisionForm(f => ({ ...f, decision: 'declined' }))} />
                    Decline
                  </label>
                </div>
              </div>
              {decisionForm.decision === 'declined' && (
                <div className="form-group">
                  <label className="form-label">Decline Reason <span className="required">*</span></label>
                  <textarea className="form-textarea" value={decisionForm.decline_reason || ''} onChange={e => setDecisionForm(f => ({ ...f, decline_reason: e.target.value }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Underwriter Notes</label>
                <textarea className="form-textarea" value={decisionForm.underwriter_notes || ''} onChange={e => setDecisionForm(f => ({ ...f, underwriter_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDecision(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleDecisionSave} disabled={saving}>{saving ? 'Saving...' : 'Submit Decision'}</button>
            </div>
          </div>
        </div>
      )}
      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowUpload(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Document Type <span className="required">*</span></label>
                <select className="form-select" value={uploadForm.document_type} onChange={e => setUploadForm(f => ({ ...f, document_type: e.target.value as DocumentType }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">File Name <span className="required">*</span></label>
                <input className="form-input" value={uploadForm.file_name} onChange={e => setUploadForm(f => ({ ...f, file_name: e.target.value }))} placeholder="document.pdf" />
              </div>
              <div className="form-group">
                <label className="form-label">File URL <span className="required">*</span></label>
                <input className="form-input" value={uploadForm.file_url} onChange={e => setUploadForm(f => ({ ...f, file_url: e.target.value }))} placeholder="https://..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowUpload(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUploadSave} disabled={saving}>{saving ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {showOffer && (
        <div className="modal-overlay" onClick={() => setShowOffer(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Generate Offer</h2>
              <button className="modal-close" onClick={() => setShowOffer(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Interest Rate (%) <span className="required">*</span></label>
                <input type="number" step="0.1" min="0" max="36" className="form-input" value={offerForm.interest_rate} onChange={e => setOfferForm(f => ({ ...f, interest_rate: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Origination Fee ($) <span className="required">*</span></label>
                <input type="number" step="1" min="0" className="form-input" value={offerForm.origination_fee} onChange={e => setOfferForm(f => ({ ...f, origination_fee: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowOffer(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleOfferSave} disabled={saving}>{saving ? 'Creating...' : 'Create Offer'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toastError ? 'error' : 'success'}`}>{toast}</div>}
    </div>
  );
}