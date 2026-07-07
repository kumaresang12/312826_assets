import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  get_loan_application, 
  update_loan_application, 
  submit_loan_application,
  upload_document,
  get_document
} from '../api-client';
import type { LoanApplicationResponse, LoanApplicationRequest } from '../types';
import { EMPLOYMENT_TYPE_OPTIONS, PURPOSE_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<LoanApplicationResponse | null>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState<LoanApplicationRequest>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    pan_number: '',
    aadhaar_number: '',
    monthly_income: 0,
    employment_type: 'SALARIED',
    loan_amount: 10000,
    tenure_months: 12
  });
  const [documentForm, setDocumentForm] = useState({
    document_type: 'PAN_CARD' as const,
    file: null as File | null
  });

  const loadApplication = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await get_loan_application(id);
      setApplication(data);
      setFormData({
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone: data.phone,
        pan_number: data.pan_number || '',
        aadhaar_number: data.aadhaar_number || '',
        date_of_birth: data.date_of_birth,
        monthly_income: data.monthly_income || 0,
        employment_type: data.employment_type || 'SALARIED',
        company_name: data.company_name,
        work_experience_years: data.work_experience_years,
        loan_amount: data.loan_amount,
        tenure_months: data.tenure_months,
        purpose: data.purpose
      });
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplication();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const updated = await update_loan_application(id, formData);
      setApplication(updated);
      setShowEditModal(false);
      setToast('Application updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      setSubmitting(true);
      const updated = await submit_loan_application(id);
      setApplication(updated);
      setToast('Application submitted successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !documentForm.file) return;
    try {
      setUploading(true);
      await upload_document(documentForm.file, documentForm.document_type, id);
      setShowDocumentModal(false);
      setDocumentForm({ document_type: 'PAN_CARD', file: null });
      setToast('Document uploaded successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDocumentDownload = async (docId: string, fileName: string) => {
    try {
      const blob = await get_document(docId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-IN');

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status.toLowerCase().replace('_', '-')}`}>
      {status}
    </span>
  );

  if (loading) return <div className="loading">Loading application details...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!application) return <div className="error">Application not found</div>;

  return (
    <div>
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Back to Applications
      </button>

      <div className="page-header">
        <div>
          <h1 className="page-title">Application #{application.application_number}</h1>
          <p style={{ color: 'var(--text-light)', marginTop: '0.5rem' }}>
            {application.first_name} {application.last_name} • {formatDate(application.created_at)}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => setShowEditModal(true)}
            disabled={application.status !== 'DRAFT'}
          >
            Edit Application
          </button>
          {application.status === 'DRAFT' && (
            <button 
              className="btn btn-success"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          )}
          <button 
            className="btn btn-primary"
            onClick={() => setShowDocumentModal(true)}
          >
            Upload Document
          </button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-item">
          <div className="detail-label">Status</div>
          <div className="detail-value">{getStatusPill(application.status)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Loan Amount</div>
          <div className="detail-value currency">{formatCurrency(application.loan_amount)}</div>
        </div>
        <div className="detail-item">
          <div className="detail-label">Tenure</div>
          <div className="detail-value">{application.tenure_months} months</div>
        </div>
        {application.approval_amount && (
          <div className="detail-item">
            <div className="detail-label">Approved Amount</div>
            <div className="detail-value currency">{formatCurrency(application.approval_amount)}</div>
          </div>
        )}
        {application.interest_rate && (
          <div className="detail-item">
            <div className="detail-label">Interest Rate</div>
            <div className="detail-value">{application.interest_rate}% per annum</div>
          </div>
        )}
        {application.credit_score && (
          <div className="detail-item">
            <div className="detail-label">Credit Score</div>
            <div className="detail-value">{application.credit_score}</div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Personal Details</h2>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Full Name</div>
                <div className="detail-value">{application.first_name} {application.last_name}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Email</div>
                <div className="detail-value">{application.email}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Phone</div>
                <div className="detail-value">{application.phone}</div>
              </div>
              {application.date_of_birth && (
                <div className="detail-item">
                  <div className="detail-label">Date of Birth</div>
                  <div className="detail-value">{formatDate(application.date_of_birth)}</div>
                </div>
              )}
              <div className="detail-item">
                <div className="detail-label">PAN Number</div>
                <div className="detail-value">{application.pan_number}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Aadhaar Number</div>
                <div className="detail-value">{application.aadhaar_number}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Employment Details</h2>
          </div>
          <div className="card-content">
            <div className="detail-grid">
              <div className="detail-item">
                <div className="detail-label">Employment Type</div>
                <div className="detail-value">{application.employment_type}</div>
              </div>
              {application.company_name && (
                <div className="detail-item">
                  <div className="detail-label">Company</div>
                  <div className="detail-value">{application.company_name}</div>
                </div>
              )}
              {application.work_experience_years && (
                <div className="detail-item">
                  <div className="detail-label">Work Experience</div>
                  <div className="detail-value">{application.work_experience_years} years</div>
                </div>
              )}
              <div className="detail-item">
                <div className="detail-label">Monthly Income</div>
                <div className="detail-value currency">{formatCurrency(application.monthly_income || 0)}</div>
              </div>
              {application.purpose && (
                <div className="detail-item">
                  <div className="detail-label">Loan Purpose</div>
                  <div className="detail-value">{application.purpose}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {application.rejection_reason && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <div className="card-header">
            <h2 className="card-title">Rejection Reason</h2>
          </div>
          <div className="card-content">
            <p style={{ color: 'var(--danger)' }}>{application.rejection_reason}</p>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
            </div>
            <form onSubmit={handleEdit}>
              <div className="modal-content">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.first_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, first_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      value={formData.last_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, last_name: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Amount *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="10000"
                      max="5000000"
                      value={formData.loan_amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, loan_amount: Number(e.target.value) }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tenure (months) *</label>
                    <input
                      type="number"
                      className="form-input"
                      required
                      min="6"
                      max="60"
                      value={formData.tenure_months}
                      onChange={(e) => setFormData(prev => ({ ...prev, tenure_months: Number(e.target.value) }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDocumentModal && (
        <div className="modal-overlay" onClick={() => setShowDocumentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
            </div>
            <form onSubmit={handleDocumentUpload}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label">Document Type *</label>
                  <select
                    className="form-select"
                    required
                    value={documentForm.document_type}
                    onChange={(e) => setDocumentForm(prev => ({ ...prev, document_type: e.target.value as any }))}
                  >
                    {DOCUMENT_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">File *</label>
                  <input
                    type="file"
                    className="form-input"
                    required
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setDocumentForm(prev => ({ ...prev, file: e.target.files?.[0] || null }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDocumentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  {uploading ? 'Uploading...' : 'Upload Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}