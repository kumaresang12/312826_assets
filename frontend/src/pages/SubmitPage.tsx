import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, submit_application, list_courses, update_application, list_user_documents, upload_document, delete_document, get_current_user } from '../api-client';
import type { ApplicationDetailResponse, CourseResponse, DocumentResponse, DocumentUploadRequest, DocumentType, ContentType, UserResponse } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function SubmitPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [application, setApplication] = useState<ApplicationDetailResponse | null>(null);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [documents, setDocuments] = useState<DocumentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [docType, setDocType] = useState<DocumentType>('ID_PROOF');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const u = await get_current_user();
        setUser(u);
        const app = await get_application(id);
        setApplication(app);
        setDocuments(app.documents);
        const c = await list_courses({ status: 'ACTIVE', page_size: 100 });
        setCourses(c.items);
        const d = await list_user_documents();
        setDocuments(d.items);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleCourseChange = async (courseId: string) => {
    if (!id || !application || application.status !== 'DRAFT') return;
    try {
      await update_application(id, { course_id: courseId });
      const updated = await get_application(id);
      setApplication(updated);
      setToast('Course updated');
      setTimeout(() => setToast(null), 2000);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async () => {
    if (!id) return;
    if (documents.length < 3) {
      setToast('Please upload all required documents (ID Proof, Address Proof, Educational Certificate)');
      return;
    }
    setSubmitting(true);
    try {
      await submit_application(id);
      const updated = await get_application(id);
      setApplication(updated);
      setToast('Application submitted successfully!');
      setTimeout(() => setToast(null), 3000);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5242880) { setToast('File must be less than 5MB'); return; }
      setSelectedFile(file);
    }
  };
  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploading(true);
    try {
      const req: DocumentUploadRequest = {
        document_type: docType, file_name: selectedFile.name,
        content_type: selectedFile.type as ContentType, file_size: selectedFile.size
      };
      const res = await upload_document(req);
      await fetch(res.upload_url, { method: 'PUT', body: selectedFile, headers: { 'Content-Type': selectedFile.type } });
      const docs = await list_user_documents();
      setDocuments(docs.items);
      setShowUpload(false);
      setSelectedFile(null);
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
      setDocuments(documents.filter(d => d.id !== docId));
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const getStatusPill = (status: string) => {
    const cls: Record<string, string> = {
      DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', UNDER_REVIEW: 'pill-yellow',
      APPROVED: 'pill-green', REJECTED: 'pill-red', PENDING: 'pill-gray',
      UPLOADED: 'pill-blue', VERIFIED: 'pill-green'
    };
    return <span className={`pill ${cls[status] || 'pill-gray'}`}>{status}</span>;
  };
  const isAdmin = user?.role === 'ADMIN';
  const isDraft = application?.status === 'DRAFT';
  const canReview = isAdmin && (application?.status === 'SUBMITTED' || application?.status === 'UNDER_REVIEW');
  if (loading) return <div className="card">Loading...</div>;
  if (!application) return <div className="card">Application not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1>Application Details</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Status</h3>
            {getStatusPill(application.status)}
          </div>
          {application.review_comments && (
            <div style={{ padding: '1rem', background: application.status === 'REJECTED' ? '#fee2e2' : '#d1fae5', borderRadius: 'var(--radius)', marginBottom: '1rem' }}>
              <strong>Review Comments:</strong> {application.review_comments}
            </div>
          )}
          <div className="detail-grid">
            <div className="detail-item"><label>Created</label><p>{new Date(application.created_at).toLocaleString()}</p></div>
            {application.submitted_at && <div className="detail-item"><label>Submitted</label><p>{new Date(application.submitted_at).toLocaleString()}</p></div>}
            {application.reviewed_at && <div className="detail-item"><label>Reviewed</label><p>{new Date(application.reviewed_at).toLocaleString()}</p></div>}
          </div>
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Student Information</h2>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><label>Name</label><p>{application.user.name}</p></div>
            <div className="detail-item"><label>Email</label><p>{application.user.email}</p></div>
            <div className="detail-item"><label>Phone</label><p>{application.user.phone}</p></div>
          </div>
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Course Selection</h2>
        <div className="card">
          {isDraft && !isAdmin ? (
            <div className="form-group">
              <label>Select Course</label>
              <select value={application.course_id} onChange={e => handleCourseChange(e.target.value)}>
                {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          ) : (
            <div className="detail-grid">
              <div className="detail-item"><label>Course</label><p>{application.course.name}</p></div>
              <div className="detail-item"><label>Description</label><p>{application.course.description}</p></div>
              <div className="detail-item"><label>Duration</label><p>{application.course.start_date} to {application.course.end_date}</p></div>
            </div>
          )}
        </div>
      </div>
      <div className="section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>Documents</h2>
          {isDraft && !isAdmin && <button className="btn btn-secondary btn-sm" onClick={() => setShowUpload(true)}>+ Upload</button>}
        </div>
        <div className="card">
          {documents.length === 0 ? (
            <div className="empty-state"><p>No documents uploaded</p></div>
          ) : (
            <div className="document-list">
              {documents.map(doc => (
                <div key={doc.id} className="document-item">
                  <div className="document-info">
                    <div className="document-icon">📄</div>
                    <div className="document-details">
                      <h4>{doc.file_name}</h4>
                      <p>{doc.document_type.replace(/_/g, ' ')}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {getStatusPill(doc.status)}
                    {doc.download_url && <a href={doc.download_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">View</a>}
                    {isDraft && !isAdmin && <button className="action-btn delete" onClick={() => handleDeleteDoc(doc.id)}>🗑️</button>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {isDraft && !isAdmin && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <p style={{ marginBottom: '1rem' }}>Upload all required documents (ID Proof, Address Proof, Educational Certificate) before submitting.</p>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || documents.length < 3}>
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      )}
      {canReview && (
        <div className="card" style={{ marginTop: '1rem' }}>
          <button className="btn btn-primary" onClick={() => navigate(`/applications/${id}/review`)}>Review Application</button>
        </div>
      )}
      {showUpload && (
        <div className="modal-overlay" onClick={() => setShowUpload(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Upload Document</h2>
              <button className="modal-close" onClick={() => setShowUpload(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Document Type</label>
                <select value={docType} onChange={e => setDocType(e.target.value as DocumentType)}>
                  {DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>File</label>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileSelect} />
                {selectedFile && <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>{selectedFile.name}</p>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowUpload(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpload} disabled={uploading || !selectedFile}>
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