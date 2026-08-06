import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_application, update_application, submit_application, list_documents, create_document, delete_document, validate_document, list_reviews } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, DocumentResponse, DocumentCreate, ReviewResponse, EmploymentStatus, LoanPurpose, LoanTerm, DocumentType, ValidationStatus, ValidationFlag, ReviewStatus, ReviewDecision, ReviewType } from '../types';
import { EMPLOYMENT_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'];
const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
const formatDate = (dateStr: string | null) => dateStr ? new Date(dateStr).toLocaleDateString() : '-';
const getStatusPill = (status: string) => {
  const colors: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', info_requested: 'pill-orange', pending: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', validated: 'pill-green', failed: 'pill-red', manual_review: 'pill-orange' };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
};
const getFlagPill = (flag: ValidationFlag | null) => {
  if (!flag) return '-';
  const colors: Record<ValidationFlag, string> = { green: 'pill-green', amber: 'pill-yellow', red: 'pill-red' };
  return <span className={`pill ${colors[flag]}`}>{flag}</span>;
};
export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [docForm, setDocForm] = useState<Omit<DocumentCreate, 'application_id'>>({ document_type: 'government_id', file_name: '', file_url: '' });
  useEffect(() => {
    if (id) loadData();
  }, [id]);
  const loadData = async () => {
    setLoading(true);
    try {
      const [appData, docsData, reviewsData] = await Promise.all([
        get_application(id!),
        list_documents({ application_id: id }),
        list_reviews({ application_id: id })
      ]);
      setApp(appData);
      setDocuments(docsData.items);
      setReviews(reviewsData.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSubmit = async () => {
    if (!window.confirm('Submit this application for review? This cannot be undone.')) return;
    setSubmitting(true);
    try {
      await submit_application(id!);
      showToast('Application submitted successfully', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = () => {
    if (!app) return;
    setEditForm({
      applicant_phone: app.applicant_phone,
      applicant_address: app.applicant_address,
      applicant_city: app.applicant_city,
      applicant_state: app.applicant_state,
      applicant_zip: app.applicant_zip,
      employment_status: app.employment_status,
      employer_name: app.employer_name,
      annual_income: app.annual_income,
      monthly_expenses: app.monthly_expenses,
      loan_amount: app.loan_amount,
      loan_purpose: app.loan_purpose,
      loan_term_months: app.loan_term_months as LoanTerm,
      fcra_consent: app.fcra_consent,
      tila_acknowledged: app.tila_acknowledged
    });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    setSaving(true);
    try {
      await update_application(id!, editForm);
      showToast('Application updated', 'success');
      setShowEditModal(false);
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleUploadDoc = async () => {
    setSaving(true);
    try {
      await create_document({ ...docForm, application_id: id! });
      showToast('Document uploaded', 'success');
      setShowDocModal(false);
      setDocForm({ document_type: 'government_id', file_name: '', file_url: '' });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleValidate = async (docId: string) => {
    setValidating(docId);
    try {
      await validate_document(docId);
      showToast('Validation triggered', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setValidating(null);
    }
  };
  const handleDeleteDoc = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete document ${doc.file_name}?`)) return;
    try {
      await delete_document(doc.id);
      showToast('Document deleted', 'success');
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'document_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'file_name', header: 'File Name' },
    { key: 'validation_status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'validation_flag', header: 'Flag', render: v => getFlagPill(v as ValidationFlag | null) },
    { key: 'validation_score', header: 'Score', render: v => v !== null ? `${v}%` : '-' },
    { key: 'created_at', header: 'Uploaded', render: v => formatDate(v as string) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="btn btn-sm btn-secondary" onClick={() => handleValidate(row.id)} disabled={validating === row.id}>
          {validating === row.id ? 'Validating...' : 'Validate'}
        </button>
        <button className="icon-btn danger" onClick={() => handleDeleteDoc(row)} title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    )}
  ];
  const reviewColumns: Column<ReviewResponse>[] = [
    { key: 'review_type', header: 'Type', render: v => <span style={{ textTransform: 'capitalize' }}>{String(v).replace('_', ' ')}</span> },
    { key: 'reviewer_name', header: 'Reviewer', render: v => v || 'Unassigned' },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as string) },
    { key: 'decision', header: 'Decision', render: v => v ? getStatusPill(v as string) : '-' },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(v as string | null) },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="overdue-badge">⚠ Overdue</span> : '-' }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading application...</div>;
  if (!app) return <div className="card">Application not found</div>;
  return (
    <div>
      <a className="back-link" onClick={() => navigate(-1)} style={{ cursor: 'pointer' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Back to Applications
      </a>
      <div className="page-header">
        <div>
          <h1 className="page-title">Application {app.application_number}</h1>
          <div style={{ marginTop: '0.5rem' }}>{getStatusPill(app.status)}</div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {app.status === 'draft' && (
            <>
              <button className="btn btn-secondary" onClick={openEdit}>Edit</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit for Review'}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="card">
          <div className="detail-section">
            <h3>Applicant Information</h3>
            <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{app.applicant_first_name} {app.applicant_last_name}</span></div>
            <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{app.applicant_email}</span></div>
            <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{app.applicant_phone}</span></div>
            <div className="detail-row"><span className="detail-label">SSN</span><span className="detail-value">{app.applicant_ssn_masked}</span></div>
            <div className="detail-row"><span className="detail-label">DOB</span><span className="detail-value">{formatDate(app.applicant_dob)}</span></div>
            <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{app.applicant_address}, {app.applicant_city}, {app.applicant_state} {app.applicant_zip}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3>Employment & Income</h3>
            <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{app.employment_status.replace('_', ' ')}</span></div>
            <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{app.employer_name || '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Annual Income</span><span className="detail-value">{formatCurrency(app.annual_income)}</span></div>
            <div className="detail-row"><span className="detail-label">Monthly Expenses</span><span className="detail-value">{app.monthly_expenses ? formatCurrency(app.monthly_expenses) : '-'}</span></div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3>Loan Details</h3>
            <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(app.loan_amount)}</span></div>
            <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value" style={{ textTransform: 'capitalize' }}>{app.loan_purpose.replace('_', ' ')}</span></div>
            <div className="detail-row"><span className="detail-label">Term</span><span className="detail-value">{app.loan_term_months} months</span></div>
          </div>
        </div>
        <div className="card">
          <div className="detail-section">
            <h3>Risk Assessment</h3>
            <div className="detail-row"><span className="detail-label">Risk Tier</span><span className="detail-value">{app.risk_tier ? <span className={`pill ${app.risk_tier === 'auto_approve' ? 'pill-green' : app.risk_tier === 'auto_reject' ? 'pill-red' : 'pill-yellow'}`}>{app.risk_tier.replace('_', ' ')}</span> : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Risk Score</span><span className="detail-value">{app.risk_score ?? '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Credit Score</span><span className="detail-value">{app.credit_score ?? '-'}</span></div>
            <div className="detail-row"><span className="detail-label">DTI Ratio</span><span className="detail-value">{app.dti_ratio ? `${app.dti_ratio}%` : '-'}</span></div>
            <div className="detail-row"><span className="detail-label">Decision</span><span className="detail-value">{app.decision ? getStatusPill(app.decision) : '-'}</span></div>
            {app.decision_reason && <div className="detail-row"><span className="detail-label">Reason</span><span className="detail-value">{app.decision_reason}</span></div>}
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Documents</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>Upload Document</button>
        </div>
        <DataTable data={documents} columns={docColumns} emptyMessage="No documents uploaded" />
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '1rem' }}>Reviews</h3>
        <DataTable data={reviews} columns={reviewColumns} emptyMessage="No reviews yet" />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={editForm.applicant_phone || ''} onChange={e => setEditForm({ ...editForm, applicant_phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={editForm.applicant_address || ''} onChange={e => setEditForm({ ...editForm, applicant_address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={editForm.applicant_city || ''} onChange={e => setEditForm({ ...editForm, applicant_city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <select className="form-input" value={editForm.applicant_state || ''} onChange={e => setEditForm({ ...editForm, applicant_state: e.target.value })}>
                    {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">ZIP</label>
                  <input className="form-input" value={editForm.applicant_zip || ''} onChange={e => setEditForm({ ...editForm, applicant_zip: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Employment Status</label>
                  <select className="form-input" value={editForm.employment_status || ''} onChange={e => setEditForm({ ...editForm, employment_status: e.target.value as EmploymentStatus })}>
                    {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Employer</label>
                  <input className="form-input" value={editForm.employer_name || ''} onChange={e => setEditForm({ ...editForm, employer_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Annual Income</label>
                  <input type="number" className="form-input" value={editForm.annual_income || ''} onChange={e => setEditForm({ ...editForm, annual_income: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Expenses</label>
                  <input type="number" className="form-input" value={editForm.monthly_expenses || ''} onChange={e => setEditForm({ ...editForm, monthly_expenses: e.target.value ? Number(e.target.value) : undefined })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Loan Amount</label>
                  <input type="number" className="form-input" value={editForm.loan_amount || ''} onChange={e => setEditForm({ ...editForm, loan_amount: Number(e.target.value) })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Loan Purpose</label>
                  <select className="form-input" value={editForm.loan_purpose || ''} onChange={e => setEditForm({ ...editForm, loan_purpose: e.target.value as LoanPurpose })}>
                    {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Loan Term</label>
                <select className="form-input" value={editForm.loan_term_months || ''} onChange={e => setEditForm({ ...editForm, loan_term_months: Number(e.target.value) as LoanTerm })}>
                  {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowDocModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="form-input" value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value as DocumentType })}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input className="form-input" value={docForm.file_name} onChange={e => setDocForm({ ...docForm, file_name: e.target.value })} placeholder="document.pdf" />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input className="form-input" value={docForm.file_url} onChange={e => setDocForm({ ...docForm, file_url: e.target.value })} placeholder="https://..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUploadDoc} disabled={saving || !docForm.file_name || !docForm.file_url}>{saving ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}