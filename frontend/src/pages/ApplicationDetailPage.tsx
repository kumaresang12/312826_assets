import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, submit_application, approve_application, reject_application, list_documents, upload_document, delete_document, download_document } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, DocumentResponse, LoanPurpose, LoanTerm, EmploymentStatus, DocumentType } from '../types';
import { LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS, EMPLOYMENT_STATUS_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';

function formatCurrency(val: number | undefined): string {
  if (val === undefined || val === null) return '-';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(val);
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString();
}

function formatDateTime(dateStr: string | null): string {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString();
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function getStatusPillClass(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', UNDER_REVIEW: 'pill-yellow',
    APPROVED: 'pill-green', REJECTED: 'pill-red', FUNDED: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}

function getScanStatusPillClass(status: string): string {
  const map: Record<string, string> = { PENDING: 'pill-yellow', CLEAN: 'pill-green', INFECTED: 'pill-red' };
  return map[status] || 'pill-gray';
}

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [approveNotes, setApproveNotes] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectNotes, setRejectNotes] = useState('');
  const [uploadType, setUploadType] = useState<DocumentType>('PROOF_OF_INCOME');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<string | null>(null);
  const [downloadingDoc, setDownloadingDoc] = useState<string | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [appData, docsData] = await Promise.all([
        get_application(id),
        list_documents({ application_id: id })
      ]);
      setApplication(appData);
      setDocuments(docsData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleEdit = () => {
    if (!application) return;
    setEditForm({
      loan_amount: application.loan_amount,
      loan_purpose: application.loan_purpose,
      loan_term_months: application.loan_term_months as LoanTerm,
      employer_name: application.employer_name,
      job_title: application.job_title,
      employment_status: application.employment_status,
      years_employed: application.years_employed,
      annual_income: application.annual_income,
      monthly_expenses: application.monthly_expenses,
      existing_debt: application.existing_debt,
      residential_address: application.residential_address,
      residential_city: application.residential_city,
      residential_state: application.residential_state,
      residential_zip: application.residential_zip
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!application) return;
    setSubmitting(true);
    try {
      const updated = await update_application(application.id, editForm);
      setApplication(updated);
      setShowEditModal(false);
      setToast({ message: 'Application updated successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!application) return;
    if (!window.confirm('Submit this application for review? This action cannot be undone.')) return;
    setSubmitting(true);
    try {
      const updated = await submit_application(application.id);
      setApplication(updated);
      setToast({ message: 'Application submitted successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (!application) return;
    setSubmitting(true);
    try {
      const updated = await approve_application(application.id, { notes: approveNotes || undefined });
      setApplication(updated);
      setShowApproveModal(false);
      setApproveNotes('');
      setToast({ message: 'Application approved', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!application || !rejectReason) return;
    setSubmitting(true);
    try {
      const updated = await reject_application(application.id, { rejection_reason: rejectReason, notes: rejectNotes || undefined });
      setApplication(updated);
      setShowRejectModal(false);
      setRejectReason('');
      setRejectNotes('');
      setToast({ message: 'Application rejected', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async () => {
    if (!application || !uploadFile) return;
    setSubmitting(true);
    try {
      const doc = await upload_document(application.id, uploadType, uploadFile);
      setDocuments(prev => [...prev, doc]);
      setShowUploadModal(false);
      setUploadFile(null);
      setToast({ message: 'Document uploaded successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDoc = async (doc: DocumentResponse) => {
    if (!window.confirm(`Delete document ${doc.file_name}?`)) return;
    setDeletingDoc(doc.id);
    try {
      await delete_document(doc.id);
      setDocuments(prev => prev.filter(d => d.id !== doc.id));
      setToast({ message: 'Document deleted', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setDeletingDoc(null);
    }
  };

  const handleDownload = async (doc: DocumentResponse) => {
    setDownloadingDoc(doc.id);
    try {
      const blob = await download_document(doc.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.file_name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setDownloadingDoc(null);
    }
  };

  if (loading) return <div className="loading">Loading application...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!application) return <div className="error">Application not found</div>;

  const isDraft = application.status === 'DRAFT';
  const canReview = application.status === 'SUBMITTED' || application.status === 'UNDER_REVIEW';

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{application.application_number}</h1>
          <span className={`pill ${getStatusPillClass(application.status)}`}>{application.status}</span>
        </div>
        <div className="actions-bar">
          {isDraft && <button className="btn btn-secondary" onClick={handleEdit}>Edit</button>}
          {isDraft && <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>}
          {canReview && <button className="btn btn-success" onClick={() => setShowApproveModal(true)}>Approve</button>}
          {canReview && <button className="btn btn-danger" onClick={() => setShowRejectModal(true)}>Reject</button>}
        </div>
      </div>
      <div className="detail-grid">
        <div className="card detail-section">
          <h3 className="detail-section-title">Customer Information</h3>
          <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{application.customer_name}</span></div>
          <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{application.customer_email}</span></div>
        </div>
        <div className="card detail-section">
          <h3 className="detail-section-title">Loan Details</h3>
          <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(application.loan_amount)}</span></div>
          <div className="detail-row"><span className="detail-label">Purpose</span><span className="detail-value">{application.loan_purpose?.replace(/_/g, ' ')}</span></div>
          <div className="detail-row"><span className="detail-label">Term</span><span className="detail-value">{application.loan_term_months} months</span></div>
        </div>
        <div className="card detail-section">
          <h3 className="detail-section-title">Employment</h3>
          <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value">{application.employment_status?.replace(/_/g, ' ') || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Employer</span><span className="detail-value">{application.employer_name || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Job Title</span><span className="detail-value">{application.job_title || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">Years</span><span className="detail-value">{application.years_employed ?? '-'}</span></div>
        </div>
        <div className="card detail-section">
          <h3 className="detail-section-title">Finances</h3>
          <div className="detail-row"><span className="detail-label">Annual Income</span><span className="detail-value">{formatCurrency(application.annual_income)}</span></div>
          <div className="detail-row"><span className="detail-label">Monthly Expenses</span><span className="detail-value">{formatCurrency(application.monthly_expenses)}</span></div>
          <div className="detail-row"><span className="detail-label">Existing Debt</span><span className="detail-value">{formatCurrency(application.existing_debt)}</span></div>
          <div className="detail-row">
            <span className="detail-label">DTI Ratio</span>
            <span className={`detail-value ${application.dti_ratio > 43 ? 'dti-warning' : ''}`}>
              {application.dti_ratio !== undefined ? `${application.dti_ratio.toFixed(1)}%` : '-'}
            </span>
          </div>
        </div>
        <div className="card detail-section">
          <h3 className="detail-section-title">Address</h3>
          <div className="detail-row"><span className="detail-label">Street</span><span className="detail-value">{application.residential_address || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{application.residential_city || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">State</span><span className="detail-value">{application.residential_state || '-'}</span></div>
          <div className="detail-row"><span className="detail-label">ZIP</span><span className="detail-value">{application.residential_zip || '-'}</span></div>
        </div>
        <div className="card detail-section">
          <h3 className="detail-section-title">Timeline</h3>
          <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{formatDateTime(application.created_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Submitted</span><span className="detail-value">{formatDateTime(application.submitted_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Decided</span><span className="detail-value">{formatDateTime(application.decided_at)}</span></div>
          <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{formatDateTime(application.updated_at)}</span></div>
        </div>
      </div>
      {application.rejection_reason && (
        <div className="card detail-section" style={{ marginTop: '16px' }}>
          <h3 className="detail-section-title">Rejection Reason</h3>
          <p>{application.rejection_reason}</p>
        </div>
      )}
      {application.decision_notes && (
        <div className="card detail-section" style={{ marginTop: '16px' }}>
          <h3 className="detail-section-title">Decision Notes</h3>
          <p>{application.decision_notes}</p>
        </div>
      )}
      <div className="card" style={{ marginTop: '24px', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 className="detail-section-title" style={{ margin: 0, border: 0, padding: 0 }}>Documents</h3>
          {isDraft && <button className="btn btn-primary btn-sm" onClick={() => setShowUploadModal(true)}>+ Upload Document</button>}
        </div>
        {documents.length === 0 ? (
          <div className="empty-state">No documents uploaded</div>
        ) : (
          documents.map(doc => (
            <div key={doc.id} className="document-item">
              <div className="document-info">
                <div className="document-name">{doc.file_name}</div>
                <div className="document-meta">
                  {doc.document_type.replace(/_/g, ' ')} • {formatFileSize(doc.file_size)} • {formatDate(doc.uploaded_at)}
                  <span className={`pill ${getScanStatusPillClass(doc.scan_status)}`} style={{ marginLeft: '8px' }}>{doc.scan_status}</span>
                </div>
              </div>
              <div className="document-actions">
                <button className="icon-btn" onClick={() => handleDownload(doc)} disabled={downloadingDoc === doc.id} title="Download">
                  {downloadingDoc === doc.id ? '...' : '⬇️'}
                </button>
                {isDraft && (
                  <button className="icon-btn" onClick={() => handleDeleteDoc(doc)} disabled={deletingDoc === doc.id} title="Delete">
                    {deletingDoc === doc.id ? '...' : '🗑️'}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Application</h2>
            <div className="form-group">
              <label className="form-label">Loan Amount</label>
              <input className="form-input" type="number" min={1000} max={100000} value={editForm.loan_amount || ''} onChange={(e) => setEditForm({ ...editForm, loan_amount: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Loan Purpose</label>
              <select className="form-select" value={editForm.loan_purpose || ''} onChange={(e) => setEditForm({ ...editForm, loan_purpose: e.target.value as LoanPurpose })}>
                {LOAN_PURPOSE_OPTIONS.map(p => (
                  <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Loan Term (months)</label>
              <select className="form-select" value={editForm.loan_term_months || ''} onChange={(e) => setEditForm({ ...editForm, loan_term_months: Number(e.target.value) as LoanTerm })}>
                {LOAN_TERM_OPTIONS.map(t => (
                  <option key={t} value={t}>{t} months</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Employment Status</label>
              <select className="form-select" value={editForm.employment_status || ''} onChange={(e) => setEditForm({ ...editForm, employment_status: e.target.value as EmploymentStatus || undefined })}>
                <option value="">Select...</option>
                {EMPLOYMENT_STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Employer Name</label>
              <input className="form-input" type="text" value={editForm.employer_name || ''} onChange={(e) => setEditForm({ ...editForm, employer_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Annual Income</label>
              <input className="form-input" type="number" value={editForm.annual_income || ''} onChange={(e) => setEditForm({ ...editForm, annual_income: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Expenses</label>
              <input className="form-input" type="number" value={editForm.monthly_expenses || ''} onChange={(e) => setEditForm({ ...editForm, monthly_expenses: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-group">
              <label className="form-label">Existing Debt</label>
              <input className="form-input" type="number" value={editForm.existing_debt || ''} onChange={(e) => setEditForm({ ...editForm, existing_debt: e.target.value ? Number(e.target.value) : undefined })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </div>
        </div>
      )}
      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Approve Application</h2>
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <textarea className="form-textarea" value={approveNotes} onChange={(e) => setApproveNotes(e.target.value)} placeholder="Add any notes about this approval..." />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>Cancel</button>
              <button className="btn btn-success" onClick={handleApprove} disabled={submitting}>{submitting ? 'Approving...' : 'Approve'}</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Reject Application</h2>
            <div className="form-group">
              <label className="form-label">Rejection Reason *</label>
              <textarea className="form-textarea" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explain why this application is being rejected..." required />
            </div>
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <textarea className="form-textarea" value={rejectNotes} onChange={(e) => setRejectNotes(e.target.value)} placeholder="Add any additional notes..." />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleReject} disabled={submitting || !rejectReason}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Upload Document</h2>
            <div className="form-group">
              <label className="form-label">Document Type *</label>
              <select className="form-select" value={uploadType} onChange={(e) => setUploadType(e.target.value as DocumentType)}>
                {DOCUMENT_TYPE_OPTIONS.map(t => (
                  <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">File *</label>
              <input className="form-input" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={submitting || !uploadFile}>{submitting ? 'Uploading...' : 'Upload'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}