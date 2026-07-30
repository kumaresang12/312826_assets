import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_application, review_application } from '../api-client';
import type { ApplicationDetailResponse, ApplicationReviewRequest, Decision } from '../types';
import { DECISION_OPTIONS } from '../types';
export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [application, setApplication] = useState<ApplicationDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<ApplicationReviewRequest>({ decision: 'APPROVED', review_comments: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      if (!id) return;
      try {
        const app = await get_application(id);
        setApplication(app);
      } catch (e) {
        setToast((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);
  const handleSubmit = async () => {
    if (!id) return;
    if (form.decision === 'REJECTED' && !form.review_comments?.trim()) {
      setToast('Please provide comments for rejection');
      return;
    }
    setSubmitting(true);
    try {
      await review_application(id, form);
      setToast(`Application ${form.decision.toLowerCase()}`);
      setTimeout(() => navigate('/applications'), 1500);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const getStatusPill = (status: string) => {
    const cls: Record<string, string> = {
      PENDING: 'pill-gray', UPLOADED: 'pill-blue', VERIFIED: 'pill-green', REJECTED: 'pill-red'
    };
    return <span className={`pill ${cls[status] || 'pill-gray'}`}>{status}</span>;
  };
  if (loading) return <div className="card">Loading...</div>;
  if (!application) return <div className="card">Application not found</div>;
  return (
    <div>
      <div className="page-header">
        <h1>Review Application</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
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
        <h2 className="section-title">Course</h2>
        <div className="card">
          <div className="detail-grid">
            <div className="detail-item"><label>Course Name</label><p>{application.course.name}</p></div>
            <div className="detail-item"><label>Duration</label><p>{application.course.start_date} to {application.course.end_date}</p></div>
            <div className="detail-item"><label>Available Seats</label><p>{application.course.available_seats ?? application.course.capacity - application.course.enrolled_count}</p></div>
          </div>
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Documents</h2>
        <div className="card">
          {application.documents.length === 0 ? (
            <div className="empty-state"><p>No documents uploaded</p></div>
          ) : (
            <div className="document-list">
              {application.documents.map(doc => (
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
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Review Decision</h2>
        <div className="card">
          <div className="form-group">
            <label>Decision *</label>
            <select value={form.decision} onChange={e => setForm({ ...form, decision: e.target.value as Decision })}>
              {DECISION_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Comments {form.decision === 'REJECTED' ? '*' : '(optional)'}</label>
            <textarea rows={4} value={form.review_comments || ''} onChange={e => setForm({ ...form, review_comments: e.target.value })}
              placeholder={form.decision === 'REJECTED' ? 'Please provide reason for rejection...' : 'Optional comments...'} />
          </div>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button className="btn btn-success" onClick={() => { setForm({ ...form, decision: 'APPROVED' }); handleSubmit(); }} disabled={submitting}>
              {submitting && form.decision === 'APPROVED' ? 'Approving...' : '✓ Approve'}
            </button>
            <button className="btn btn-danger" onClick={() => { setForm({ ...form, decision: 'REJECTED' }); if (form.review_comments?.trim()) handleSubmit(); else setToast('Please add comments for rejection'); }} disabled={submitting}>
              {submitting && form.decision === 'REJECTED' ? 'Rejecting...' : '✗ Reject'}
            </button>
          </div>
        </div>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}