import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, delete_application, submit_application, list_application_documents, upload_document, delete_document } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationUpdate, DocumentResponse, DocumentCreate, ApplicationStatus, EmploymentType, LoanPurpose } from '../types';
import { EMPLOYMENT_TYPE_OPTIONS, LOAN_PURPOSE_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const getStatusPill = (status: ApplicationStatus) => {
  const colors: Record<ApplicationStatus, string> = {
    draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
    approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple', closed: 'pill-gray'
  };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
export default function SubmitPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<LoanApplicationResponse | null>(null);
  const [docs, setDocs] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'details' | 'documents'>('details');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocModal, setShowDocModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [editForm, setEditForm] = useState<LoanApplicationUpdate>({});
  const [docForm, setDocForm] = useState<DocumentCreate>({ document_type: 'pan_card', file_name: '', file_url: '', file_size: 0 });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [a, d] = await Promise.all([get_application(id), list_application_documents(id)]);
      setApp(a);
      setDocs(d.items);
      setEditForm({
        applicant_name: a.applicant_name, mobile_number: a.mobile_number, email: a.email,
        employment_type: a.employment_type, monthly_income: a.monthly_income,
        requested_amount: a.requested_amount, tenure_months: a.tenure_months, loan_purpose: a.loan_purpose
      });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [id]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setShowEditModal(false);
      setToast({ type: 'success', message: 'Application updated' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleSubmit = async () => {
    if (!id || !window.confirm('Submit this application for processing?')) return;
    setSubmitting(true);
    try {
      const updated = await submit_application(id);
      setApp(updated);
      setToast({ type: 'success', message: 'Application submitted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this draft application?')) return;
    setSubmitting(true);
    try {
      await delete_application(id);
      setToast({ type: 'success', message: 'Application deleted' });
      navigate('/applications');
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleUploadDoc = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await upload_document(id, docForm);
      setShowDocModal(false);
      setDocForm({ document_type: 'pan_card', file_name: '', file_url: '', file_size: 0 });
      setToast({ type: 'success', message: 'Document uploaded' });
      const d = await list_application_documents(id);
      setDocs(d.items);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setDocs(docs.filter(d => d.id !== docId));
      setToast({ type: 'success', message: 'Document deleted' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (!app) return <div className="alert alert-danger">Application not found</div>;
  return (
    <div>
      <button className="back-btn" onClick={() => navigate('/applications')}>← Back to Applications</button>
      <div className="page-header">
        <div>
          <h1 className="page-title">{app.application_number}</h1>
          <p className="page-subtitle">{app.applicant_name}</p>
        </div>
        <div className="flex gap-2">
          {app.status === 'draft' && (
            <>
              <button className="btn btn-secondary" onClick={() => setShowEditModal(true)}>Edit</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={submitting}>Delete</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>Submit Application</button>
            </>
          )}
          {getStatusPill(app.status)}
        </div>
      </div>
      <div className="tabs">
        <button className={`tab ${tab === 'details' ? 'active' : ''}`} onClick={() => setTab('details')}>Details</button>
        <button className={`tab ${tab === 'documents' ? 'active' : ''}`} onClick={() => setTab('documents')}>Documents ({docs.length})</button>
      </div>
      {tab === 'details' && (
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><div className="detail-label">Application #</div><div className="detail-value">{app.application_number}</div></div>
            <div className="detail-item"><div className="detail-label">Status</div><div className="detail-value">{getStatusPill(app.status)}</div></div>
            <div className="detail-item"><div className="detail-label">Channel</div><div className="detail-value">{app.channel.toUpperCase()}</div></div>
            <div className="detail-item"><div className="detail-label">Applicant Name</div><div className="detail-value">{app.applicant_name}</div></div>
            <div className="detail-item"><div className="detail-label">Email</div><div className="detail-value">{app.email}</div></div>
            <div className="detail-item"><div className="detail-label">Mobile</div><div className="detail-value">{app.mobile_number}</div></div>
            <div className="detail-item"><div className="detail-label">Date of Birth</div><div className="detail-value">{formatDate(app.date_of_birth)}</div></div>
            <div className="detail-item"><div className="detail-label">PAN (Masked)</div><div className="detail-value">{app.pan_number_masked}</div></div>
            <div className="detail-item"><div className="detail-label">Aadhaar (Masked)</div><div className="detail-value">{app.aadhaar_number_masked}</div></div>
            <div className="detail-item"><div className="detail-label">Employment Type</div><div className="detail-value">{app.employment_type.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="detail-label">Employer</div><div className="detail-value">{app.employer_name || '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Monthly Income</div><div className="detail-value amount">{formatCurrency(app.monthly_income)}</div></div>
            <div className="detail-item"><div className="detail-label">Requested Amount</div><div className="detail-value amount">{formatCurrency(app.requested_amount)}</div></div>
            <div className="detail-item"><div className="detail-label">Approved Amount</div><div className="detail-value amount">{app.approved_amount ? formatCurrency(app.approved_amount) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Tenure</div><div className="detail-value">{app.tenure_months} months</div></div>
            <div className="detail-item"><div className="detail-label">Interest Rate</div><div className="detail-value">{app.interest_rate ? `${app.interest_rate}%` : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">EMI Amount</div><div className="detail-value amount">{app.emi_amount ? formatCurrency(app.emi_amount) : '-'}</div></div>
            <div className="detail-item"><div className="detail-label">Purpose</div><div className="detail-value">{app.loan_purpose.replace('_', ' ')}</div></div>
            <div className="detail-item"><div className="detail-label">Created</div><div className="detail-value">{formatDate(app.created_at)}</div></div>
            <div className="detail-item"><div className="detail-label">Submitted</div><div className="detail-value">{app.submitted_at ? formatDate(app.submitted_at) : '-'}</div></div>
            {app.rejection_reason && <div className="detail-item" style={{ gridColumn: '1/-1' }}><div className="detail-label">Rejection Reason</div><div className="detail-value" style={{ color: 'var(--accent-red)' }}>{app.rejection_reason}</div></div>}
          </div>
        </div>
      )}
      {tab === 'documents' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Documents</h3>
            <button className="btn btn-primary btn-sm" onClick={() => setShowDocModal(true)}>+ Upload Document</button>
          </div>
          {docs.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon">📄</div><p className="empty-state-text">No documents uploaded</p></div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead><tr><th>Type</th><th>File Name</th><th>Size</th><th>Status</th><th>Uploaded</th><th>Actions</th></tr></thead>
                <tbody>
                  {docs.map(doc => (
                    <tr key={doc.id}>
                      <td>{doc.document_type.replace('_', ' ')}</td>
                      <td>{doc.file_name}</td>
                      <td>{(doc.file_size / 1024).toFixed(1)} KB</td>
                      <td><span className={`pill ${doc.verification_status === 'verified' ? 'pill-green' : doc.verification_status === 'rejected' ? 'pill-red' : 'pill-yellow'}`}>{doc.verification_status}</span></td>
                      <td>{formatDate(doc.uploaded_at)}</td>
                      <td className="actions-cell">
                        <a href={doc.file_url} target="_blank" rel="noreferrer" className="icon-btn">👁️</a>
                        {doc.verification_status === 'pending' && <button className="icon-btn danger" onClick={() => handleDeleteDoc(doc.id)}>🗑️</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Edit Application</h3><button className="modal-close" onClick={() => setShowEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Applicant Name</label><input className="input" value={editForm.applicant_name || ''} onChange={e => setEditForm({ ...editForm, applicant_name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Mobile</label><input className="input" value={editForm.mobile_number || ''} onChange={e => setEditForm({ ...editForm, mobile_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input type="email" className="input" value={editForm.email || ''} onChange={e => setEditForm({ ...editForm, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Employment Type</label><select className="select" value={editForm.employment_type || ''} onChange={e => setEditForm({ ...editForm, employment_type: e.target.value as EmploymentType })}>{EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Monthly Income</label><input type="number" className="input" value={editForm.monthly_income || 0} onChange={e => setEditForm({ ...editForm, monthly_income: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Requested Amount</label><input type="number" className="input" value={editForm.requested_amount || 0} onChange={e => setEditForm({ ...editForm, requested_amount: Number(e.target.value) })} /></div>
                <div className="form-group"><label className="form-label">Tenure</label><select className="select" value={editForm.tenure_months || 12} onChange={e => setEditForm({ ...editForm, tenure_months: Number(e.target.value) })}>{[6, 12, 18, 24, 36, 48, 60, 72, 84].map(m => <option key={m} value={m}>{m} months</option>)}</select></div>
                <div className="form-group"><label className="form-label">Loan Purpose</label><select className="select" value={editForm.loan_purpose || ''} onChange={e => setEditForm({ ...editForm, loan_purpose: e.target.value as LoanPurpose })}>{LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}</select></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button></div>
          </div>
        </div>
      )}
      {showDocModal && (
        <div className="modal-overlay" onClick={() => setShowDocModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Upload Document</h3><button className="modal-close" onClick={() => setShowDocModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width"><label className="form-label">Document Type <span className="required">*</span></label><select className="select" value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value as typeof docForm.document_type })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group full-width"><label className="form-label">File Name <span className="required">*</span></label><input className="input" value={docForm.file_name} onChange={e => setDocForm({ ...docForm, file_name: e.target.value })} /></div>
                <div className="form-group full-width"><label className="form-label">File URL <span className="required">*</span></label><input className="input" value={docForm.file_url} placeholder="https://..." onChange={e => setDocForm({ ...docForm, file_url: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">File Size (bytes) <span className="required">*</span></label><input type="number" className="input" value={docForm.file_size} onChange={e => setDocForm({ ...docForm, file_size: Number(e.target.value) })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowDocModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUploadDoc} disabled={submitting}>{submitting ? 'Uploading...' : 'Upload'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}