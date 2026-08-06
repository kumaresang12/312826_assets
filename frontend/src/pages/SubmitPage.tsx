import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, submit_application, list_application_documents, upload_document, delete_document } from '../api-client';
import type { ApplicationResponse, ApplicationUpdate, DocumentResponse, DocumentCreate } from '../types';
import { EMPLOYMENT_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS, LOAN_TERM_OPTIONS, DOCUMENT_TYPE_OPTIONS } from '../types';

function mapResponseToUpdate(app: ApplicationResponse): ApplicationUpdate {
  return {
    first_name: app.first_name,
    last_name: app.last_name,
    email: app.email,
    phone: app.phone,
    address_street: app.address_street,
    address_city: app.address_city,
    address_state: app.address_state,
    address_zip: app.address_zip,
    employment_status: app.employment_status as ApplicationUpdate['employment_status'],
    employer_name: app.employer_name,
    job_title: app.job_title,
    years_employed: app.years_employed,
    annual_income: app.annual_income,
    loan_amount: app.loan_amount,
    loan_purpose: app.loan_purpose as ApplicationUpdate['loan_purpose'],
    loan_term_months: app.loan_term_months as ApplicationUpdate['loan_term_months'],
  };
}

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [docs, setDocs] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadForm, setUploadForm] = useState<DocumentCreate>({ document_type: 'id_document', file_name: '', file_url: '' });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const [appData, docsData] = await Promise.all([get_application(id), list_application_documents(id)]);
        setApp(appData);
        setDocs(docsData.items);
        setEditForm(mapResponseToUpdate(appData));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    try {
      const updated = await update_application(id, editForm);
      setApp(updated);
      setEditing(false);
      setToast('Application saved');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      await submit_application(id);
      setToast('Application submitted');
      navigate('/applications');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async () => {
    if (!id) return;
    setUploading(true);
    try {
      const doc = await upload_document(id, uploadForm);
      setDocs(d => [...d, doc]);
      setShowUpload(false);
      setUploadForm({ document_type: 'id_document', file_name: '', file_url: '' });
      setToast('Document uploaded');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      setDocs(d => d.filter(doc => doc.id !== docId));
      setToast('Document deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = {
      draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow',
      pending_approval: 'pill-orange', approved: 'pill-green', rejected: 'pill-red'
    };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const getValidationPill = (status: string) => {
    const map: Record<string, string> = { pending: 'pill-gray', validated: 'pill-green', failed: 'pill-red', manual_review: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-US');

  if (loading) return <div className="loading">Loading application...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!app) return null;

  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate('/applications')} style={{ marginRight: '1rem' }}>← Back</button>
          <span className="page-title">Application {app.application_number}</span>
          <span style={{ marginLeft: '1rem' }}>{getStatusPill(app.status)}</span>
        </div>
        <div className="header-actions">
          {app.status === 'draft' && !editing && (
            <>
              <button className="btn btn-secondary" onClick={() => setEditing(true)}>Edit</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </>
          )}
          {editing && (
            <>
              <button className="btn btn-secondary" onClick={() => { setEditing(false); setEditForm(mapResponseToUpdate(app)); }}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header">Personal Information</div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Full Name</div>
                  {editing ? (
                    <div className="form-row">
                      <input value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} placeholder="First" />
                      <input value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} placeholder="Last" />
                    </div>
                  ) : (
                    <div className="detail-value">{app.first_name} {app.last_name}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Email</div>
                  {editing ? (
                    <input className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
                  ) : (
                    <div className="detail-value">{app.email}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Phone</div>
                  {editing ? (
                    <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
                  ) : (
                    <div className="detail-value">{app.phone}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Date of Birth</div>
                  <div className="detail-value">{formatDate(app.date_of_birth)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">SSN</div>
                  <div className="detail-value">{app.ssn_masked}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header">Address</div>
            <div className="card-body">
              {editing ? (
                <div className="detail-grid">
                  <div className="detail-item">
                    <div className="detail-label">Street</div>
                    <input className="form-input" value={editForm.address_street || ''} onChange={e => setEditForm(f => ({ ...f, address_street: e.target.value }))} />
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">City</div>
                    <input className="form-input" value={editForm.address_city || ''} onChange={e => setEditForm(f => ({ ...f, address_city: e.target.value }))} />
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">State</div>
                    <input className="form-input" value={editForm.address_state || ''} onChange={e => setEditForm(f => ({ ...f, address_state: e.target.value }))} maxLength={2} />
                  </div>
                  <div className="detail-item">
                    <div className="detail-label">ZIP</div>
                    <input className="form-input" value={editForm.address_zip || ''} onChange={e => setEditForm(f => ({ ...f, address_zip: e.target.value }))} />
                  </div>
                </div>
              ) : (
                <div className="detail-value">{app.address_street}, {app.address_city}, {app.address_state} {app.address_zip}</div>
              )}
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header">Employment</div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Status</div>
                  {editing ? (
                    <select className="form-input" value={editForm.employment_status || ''} onChange={e => setEditForm(f => ({ ...f, employment_status: e.target.value as ApplicationUpdate['employment_status'] }))}>
                      {EMPLOYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                    </select>
                  ) : (
                    <div className="detail-value">{app.employment_status.replace('_', ' ')}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Employer</div>
                  {editing ? (
                    <input className="form-input" value={editForm.employer_name || ''} onChange={e => setEditForm(f => ({ ...f, employer_name: e.target.value || null }))} />
                  ) : (
                    <div className="detail-value">{app.employer_name || 'N/A'}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Job Title</div>
                  {editing ? (
                    <input className="form-input" value={editForm.job_title || ''} onChange={e => setEditForm(f => ({ ...f, job_title: e.target.value || null }))} />
                  ) : (
                    <div className="detail-value">{app.job_title || 'N/A'}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Years Employed</div>
                  {editing ? (
                    <input className="form-input" type="number" value={editForm.years_employed ?? ''} onChange={e => setEditForm(f => ({ ...f, years_employed: e.target.value ? Number(e.target.value) : null }))} />
                  ) : (
                    <div className="detail-value">{app.years_employed ?? 'N/A'}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Annual Income</div>
                  {editing ? (
                    <input className="form-input" type="number" value={editForm.annual_income ?? ''} onChange={e => setEditForm(f => ({ ...f, annual_income: Number(e.target.value) }))} />
                  ) : (
                    <div className="detail-value">{formatCurrency(app.annual_income)}</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header">Loan Details</div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">Amount</div>
                  {editing ? (
                    <input className="form-input" type="number" value={editForm.loan_amount ?? ''} onChange={e => setEditForm(f => ({ ...f, loan_amount: Number(e.target.value) }))} />
                  ) : (
                    <div className="detail-value">{formatCurrency(app.loan_amount)}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Purpose</div>
                  {editing ? (
                    <select className="form-input" value={editForm.loan_purpose || ''} onChange={e => setEditForm(f => ({ ...f, loan_purpose: e.target.value as ApplicationUpdate['loan_purpose'] }))}>
                      {LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                    </select>
                  ) : (
                    <div className="detail-value">{app.loan_purpose.replace('_', ' ')}</div>
                  )}
                </div>
                <div className="detail-item">
                  <div className="detail-label">Term</div>
                  {editing ? (
                    <select className="form-input" value={editForm.loan_term_months ?? ''} onChange={e => setEditForm(f => ({ ...f, loan_term_months: Number(e.target.value) as ApplicationUpdate['loan_term_months'] }))}>
                      {LOAN_TERM_OPTIONS.map(t => <option key={t} value={t}>{t} months</option>)}
                    </select>
                  ) : (
                    <div className="detail-value">{app.loan_term_months} months</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="card" style={{ marginBottom: '1.5rem' }}>
            <div className="card-header">Risk Assessment</div>
            <div className="card-body">
              <div className="detail-item">
                <div className="detail-label">Risk Tier</div>
                <div className="detail-value">
                  {app.risk_tier ? (
                    <span className={`pill ${app.risk_tier === 'low' ? 'pill-green' : app.risk_tier === 'medium' ? 'pill-yellow' : app.risk_tier === 'high' ? 'pill-orange' : 'pill-red'}`}>
                      {app.risk_tier.replace('_', ' ')}
                    </span>
                  ) : 'N/A'}
                </div>
              </div>
              <div className="detail-item">
                <div className="detail-label">Credit Score</div>
                <div className="detail-value">{app.credit_score ?? 'N/A'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">DTI Ratio</div>
                <div className="detail-value">{app.dti_ratio ? `${(app.dti_ratio * 100).toFixed(1)}%` : 'N/A'}</div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Documents</span>
              {app.status === 'draft' && (
                <button className="btn btn-sm btn-primary" onClick={() => setShowUpload(true)}>+ Upload</button>
              )}
            </div>
            <div className="card-body">
              {docs.length === 0 ? (
                <p style={{ color: 'var(--color-text-muted)' }}>No documents uploaded.</p>
              ) : (
                docs.map(doc => (
                  <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--color-border)' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{doc.file_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{doc.document_type.replace('_', ' ')}</div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {getValidationPill(doc.validation_status)}
                      {app.status === 'draft' && (
                        <button className="btn btn-icon btn-sm" onClick={() => handleDeleteDoc(doc.id)}>🗑️</button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Upload Document</span>
              <button className="btn btn-icon" onClick={() => setShowUpload(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Document Type</label>
                <select className="form-input" value={uploadForm.document_type} onChange={e => setUploadForm(f => ({ ...f, document_type: e.target.value as DocumentCreate['document_type'] }))}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">File Name</label>
                <input className="form-input" value={uploadForm.file_name} onChange={e => setUploadForm(f => ({ ...f, file_name: e.target.value }))} placeholder="document.pdf" />
              </div>
              <div className="form-group">
                <label className="form-label required">File URL</label>
                <input className="form-input" value={uploadForm.file_url} onChange={e => setUploadForm(f => ({ ...f, file_url: e.target.value }))} placeholder="https://..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowUpload(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={uploading || !uploadForm.file_name || !uploadForm.file_url}>
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}