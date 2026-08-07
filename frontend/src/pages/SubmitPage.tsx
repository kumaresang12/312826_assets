import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, update_application, submit_application, review_application, list_documents, upload_document, delete_document, list_programs } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ApplicationResponse, DocumentResponse, ProgramResponse, ApplicationUpdateRequest, DocumentType, ReviewAction, ApplicationStatus, Gender, Qualification, GuardianRelationship, PaymentMethod } from '../types';
import { DOCUMENT_TYPE_OPTIONS, GENDER_OPTIONS, QUALIFICATION_OPTIONS, GUARDIAN_RELATIONSHIP_OPTIONS, PAYMENT_METHOD_OPTIONS } from '../types';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
function getStatusPill(status: ApplicationStatus): string {
  const map: Record<ApplicationStatus, string> = {
    DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', VALIDATING: 'pill-blue',
    PENDING_REVIEW: 'pill-yellow', IN_REVIEW: 'pill-orange',
    APPROVED: 'pill-green', REJECTED: 'pill-red', COMPLETED: 'pill-purple'
  };
  return map[status] || 'pill-gray';
}
function getScanPill(status: string): string {
  const map: Record<string, string> = { PENDING: 'pill-yellow', CLEAN: 'pill-green', INFECTED: 'pill-red', ERROR: 'pill-gray' };
  return map[status] || 'pill-gray';
}
export default function SubmitPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<ApplicationResponse | null>(null);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [programs, setPrograms] = useState<ProgramResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewAction, setReviewAction] = useState<ReviewAction>('APPROVE');
  const [reviewNotes, setReviewNotes] = useState('');
  const [form, setForm] = useState<ApplicationUpdateRequest>({});
  const [docForm, setDocForm] = useState<{ document_type: DocumentType; file: File | null; description: string }>({ document_type: 'TRANSCRIPT', file: null, description: '' });
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const [appData, docsData, progsData] = await Promise.all([
          get_application(id),
          list_documents({ application_id: id, page_size: 100 }),
          list_programs({ page_size: 100 })
        ]);
        setApp(appData);
        setDocuments(docsData.items);
        setPrograms(progsData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const reloadApp = async () => {
    if (!id) return;
    const data = await get_application(id);
    setApp(data);
  };
  const reloadDocs = async () => {
    if (!id) return;
    const data = await list_documents({ application_id: id, page_size: 100 });
    setDocuments(data.items);
  };
  const handleSubmitApplication = async () => {
    if (!id || !window.confirm('Submit this application for review?')) return;
    setSubmitting(true);
    try {
      await submit_application(id);
      showToast('Application submitted', 'success');
      reloadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openEdit = () => {
    if (!app) return;
    setForm({
      first_name: app.first_name,
      last_name: app.last_name,
      phone: app.phone,
      alternate_phone: app.alternate_phone || undefined,
      current_address: app.current_address || undefined,
      permanent_address: app.permanent_address || undefined,
      program_id: app.program_id,
      intake_term: app.intake_term,
      is_transfer_student: app.is_transfer_student,
      previous_institution: app.previous_institution || undefined,
      highest_qualification: app.highest_qualification || undefined,
      guardian_name: app.guardian_name || undefined,
      guardian_relationship: app.guardian_relationship || undefined,
      guardian_phone: app.guardian_phone || undefined,
      guardian_email: app.guardian_email || undefined,
      payment_method: app.payment_method || undefined,
      sponsor_name: app.sponsor_name || undefined
    });
    setShowEditModal(true);
  };
  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    try {
      await update_application(id, form);
      showToast('Application updated', 'success');
      setShowEditModal(false);
      reloadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const openReview = (action: ReviewAction) => {
    setReviewAction(action);
    setReviewNotes('');
    setShowReviewModal(true);
  };
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    if ((reviewAction === 'REJECT' || reviewAction === 'REQUEST_CHANGES') && !reviewNotes.trim()) {
      showToast('Notes are required', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await review_application(id, { action: reviewAction, notes: reviewNotes || undefined });
      showToast(`Application ${reviewAction.toLowerCase().replace('_', ' ')}d`, 'success');
      setShowReviewModal(false);
      reloadApp();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !docForm.file) return;
    setSubmitting(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        await upload_document({
          application_id: id,
          document_type: docForm.document_type,
          file_name: docForm.file!.name,
          file_content_base64: base64,
          description: docForm.description || undefined
        });
        showToast('Document uploaded', 'success');
        setShowUploadModal(false);
        setDocForm({ document_type: 'TRANSCRIPT', file: null, description: '' });
        reloadDocs();
        setSubmitting(false);
      };
      reader.readAsDataURL(docForm.file);
    } catch (e) {
      showToast((e as Error).message, 'error');
      setSubmitting(false);
    }
  };
  const handleDeleteDoc = async (docId: string) => {
    if (!window.confirm('Delete this document?')) return;
    try {
      await delete_document(docId);
      showToast('Document deleted', 'success');
      reloadDocs();
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const docColumns: Column<DocumentResponse>[] = [
    { key: 'file_name', header: 'File Name' },
    { key: 'document_type', header: 'Type' },
    { key: 'file_size_bytes', header: 'Size', render: (v) => formatBytes(v as number) },
    { key: 'scan_status', header: 'Scan', render: (v) => <span className={`pill ${getScanPill(v as string)}`}>{v}</span> },
    { key: 'uploaded_at', header: 'Uploaded', render: (v) => formatDate(v as string) }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!app) return null;
  const canEdit = app.status === 'DRAFT';
  const canSubmit = app.status === 'DRAFT';
  const canReview = app.status === 'PENDING_REVIEW' || app.status === 'IN_REVIEW';
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '0.5rem' }}>← Back</button>
          <h1 className="page-title">Application: {app.application_number}</h1>
        </div>
        <div className="actions">
          {canEdit && <button className="btn btn-secondary" onClick={openEdit}>Edit</button>}
          {canSubmit && <button className="btn btn-primary" onClick={handleSubmitApplication} disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>}
          {canReview && (
            <>
              <button className="btn btn-success" onClick={() => openReview('APPROVE')}>Approve</button>
              <button className="btn btn-danger" onClick={() => openReview('REJECT')}>Reject</button>
              <button className="btn btn-warning" onClick={() => openReview('REQUEST_CHANGES')}>Request Changes</button>
            </>
          )}
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <span className={`pill ${getStatusPill(app.status)}`}>{app.status}</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Created: {formatDate(app.created_at)}</span>
        </div>
        <div className="detail-grid">
          <div className="detail-section">
            <h3 className="detail-section-title">Personal Information</h3>
            <div className="detail-row"><span className="detail-label">Full Name</span><span className="detail-value">{app.first_name} {app.middle_name || ''} {app.last_name}</span></div>
            <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{app.email}</span></div>
            <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{app.phone}</span></div>
            {app.alternate_phone && <div className="detail-row"><span className="detail-label">Alt Phone</span><span className="detail-value">{app.alternate_phone}</span></div>}
            <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{formatDate(app.date_of_birth)}</span></div>
            <div className="detail-row"><span className="detail-label">Gender</span><span className="detail-value">{app.gender.charAt(0)}</span></div>
            <div className="detail-row"><span className="detail-label">Nationality</span><span className="detail-value">{app.nationality}</span></div>
            {app.national_id && <div className="detail-row"><span className="detail-label">National ID</span><span className="detail-value">{app.national_id}</span></div>}
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Academic Information</h3>
            <div className="detail-row"><span className="detail-label">Program</span><span className="detail-value">{app.program_name}</span></div>
            <div className="detail-row"><span className="detail-label">Intake Term</span><span className="detail-value">{app.intake_term}</span></div>
            <div className="detail-row"><span className="detail-label">Transfer</span><span className="detail-value">{app.is_transfer_student ? 'Yes' : 'No'}</span></div>
            {app.previous_institution && <div className="detail-row"><span className="detail-label">Previous Institution</span><span className="detail-value">{app.previous_institution}</span></div>}
            {app.highest_qualification && <div className="detail-row"><span className="detail-label">Highest Qualification</span><span className="detail-value">{app.highest_qualification.replace(/_/g, ' ')}</span></div>}
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Guardian Information</h3>
            {app.guardian_name ? (
              <>
                <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{app.guardian_name}</span></div>
                {app.guardian_relationship && <div className="detail-row"><span className="detail-label">Relationship</span><span className="detail-value">{app.guardian_relationship}</span></div>}
                {app.guardian_phone && <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{app.guardian_phone}</span></div>}
                {app.guardian_email && <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{app.guardian_email}</span></div>}
              </>
            ) : <p style={{ color: 'var(--text-muted)' }}>No guardian info</p>}
          </div>
          <div className="detail-section">
            <h3 className="detail-section-title">Payment Information</h3>
            {app.payment_method ? (
              <>
                <div className="detail-row"><span className="detail-label">Method</span><span className="detail-value">{app.payment_method.replace(/_/g, ' ')}</span></div>
                {app.sponsor_name && <div className="detail-row"><span className="detail-label">Sponsor</span><span className="detail-value">{app.sponsor_name}</span></div>}
              </>
            ) : <p style={{ color: 'var(--text-muted)' }}>No payment info</p>}
          </div>
        </div>
        {(app.current_address || app.permanent_address) && (
          <div className="detail-section">
            <h3 className="detail-section-title">Address</h3>
            {app.current_address && <div className="detail-row"><span className="detail-label">Current</span><span className="detail-value">{app.current_address}</span></div>}
            {app.permanent_address && <div className="detail-row"><span className="detail-label">Permanent</span><span className="detail-value">{app.permanent_address}</span></div>}
          </div>
        )}
        {app.review_notes && (
          <div className="detail-section">
            <h3 className="detail-section-title">Review Notes</h3>
            <p>{app.review_notes}</p>
          </div>
        )}
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Documents</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowUploadModal(true)}>+ Upload Document</button>
        </div>
        <DataTable
          data={documents}
          columns={docColumns}
          actions={row => (
            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteDoc(row.id)}>Delete</button>
          )}
        />
      </div>
      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Application</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUpdateSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" value={form.first_name || ''} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" value={form.last_name || ''} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Alternate Phone</label>
                    <input className="form-input" value={form.alternate_phone || ''} onChange={e => setForm({ ...form, alternate_phone: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Program</label>
                    <select className="form-select" value={form.program_id || ''} onChange={e => setForm({ ...form, program_id: e.target.value })}>
                      {programs.filter(p => p.is_active).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Intake Term</label>
                    <input className="form-input" value={form.intake_term || ''} onChange={e => setForm({ ...form, intake_term: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Highest Qualification</label>
                  <select className="form-select" value={form.highest_qualification || ''} onChange={e => setForm({ ...form, highest_qualification: e.target.value as Qualification || undefined })}>
                    <option value="">Select...</option>
                    {QUALIFICATION_OPTIONS.map(q => <option key={q} value={q}>{q.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-checkbox">
                    <input type="checkbox" checked={form.is_transfer_student || false} onChange={e => setForm({ ...form, is_transfer_student: e.target.checked })} />
                    Transfer Student
                  </label>
                </div>
                {form.is_transfer_student && (
                  <div className="form-group">
                    <label className="form-label">Previous Institution</label>
                    <input className="form-input" value={form.previous_institution || ''} onChange={e => setForm({ ...form, previous_institution: e.target.value })} />
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Guardian Name</label>
                    <input className="form-input" value={form.guardian_name || ''} onChange={e => setForm({ ...form, guardian_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Guardian Relationship</label>
                    <select className="form-select" value={form.guardian_relationship || ''} onChange={e => setForm({ ...form, guardian_relationship: e.target.value as GuardianRelationship || undefined })}>
                      <option value="">Select...</option>
                      {GUARDIAN_RELATIONSHIP_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Guardian Phone</label>
                    <input className="form-input" value={form.guardian_phone || ''} onChange={e => setForm({ ...form, guardian_phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Guardian Email</label>
                    <input className="form-input" type="email" value={form.guardian_email || ''} onChange={e => setForm({ ...form, guardian_email: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Payment Method</label>
                    <select className="form-select" value={form.payment_method || ''} onChange={e => setForm({ ...form, payment_method: e.target.value as PaymentMethod || undefined })}>
                      <option value="">Select...</option>
                      {PAYMENT_METHOD_OPTIONS.map(p => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                  {form.payment_method === 'SPONSOR' && (
                    <div className="form-group">
                      <label className="form-label">Sponsor Name</label>
                      <input className="form-input" value={form.sponsor_name || ''} onChange={e => setForm({ ...form, sponsor_name: e.target.value })} />
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Current Address</label>
                  <textarea className="form-textarea" value={form.current_address || ''} onChange={e => setForm({ ...form, current_address: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Permanent Address</label>
                  <textarea className="form-textarea" value={form.permanent_address || ''} onChange={e => setForm({ ...form, permanent_address: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Update'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showUploadModal && (
        <div className="modal-overlay" onClick={() => setShowUploadModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Upload Document</h2>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleUploadSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Document Type</label>
                  <select className="form-select" required value={docForm.document_type} onChange={e => setDocForm({ ...docForm, document_type: e.target.value as DocumentType })}>
                    {DOCUMENT_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">File</label>
                  <input type="file" className="form-input" required onChange={e => setDocForm({ ...docForm, file: e.target.files?.[0] || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={docForm.description} onChange={e => setDocForm({ ...docForm, description: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowUploadModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting || !docForm.file}>{submitting ? 'Uploading...' : 'Upload'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showReviewModal && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{reviewAction === 'APPROVE' ? 'Approve' : reviewAction === 'REJECT' ? 'Reject' : 'Request Changes'} Application</h2>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">{reviewAction === 'APPROVE' ? 'Notes (optional)' : 'Notes (required)'}</label>
                  <textarea
                    className="form-textarea"
                    value={reviewNotes}
                    onChange={e => setReviewNotes(e.target.value)}
                    placeholder="Enter review notes..."
                    required={reviewAction !== 'APPROVE'}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
                <button type="submit" className={`btn ${reviewAction === 'APPROVE' ? 'btn-success' : reviewAction === 'REJECT' ? 'btn-danger' : 'btn-warning'}`} disabled={submitting}>
                  {submitting ? 'Processing...' : reviewAction === 'APPROVE' ? 'Approve' : reviewAction === 'REJECT' ? 'Reject' : 'Request Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}