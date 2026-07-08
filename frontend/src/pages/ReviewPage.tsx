import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_submission_details, submit_review, download_document } from '../api-client';
import type { SubmissionDetailResponse, ReviewSubmissionRequest, ReviewStatus } from '../types';
import { REVIEW_STATUS_OPTIONS } from '../types';

export default function ReviewPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const navigate = useNavigate();
  const [submission, setSubmission] = useState<SubmissionDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState<ReviewSubmissionRequest>({
    status: 'approved',
    notes: ''
  });

  useEffect(() => {
    if (submissionId) {
      loadSubmissionDetails();
    }
  }, [submissionId]);

  const loadSubmissionDetails = async () => {
    if (!submissionId) return;
    try {
      setLoading(true);
      const data = await get_submission_details(submissionId);
      setSubmission(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (documentId: string, fileName: string) => {
    setDownloading(documentId);
    try {
      const blob = await download_document(documentId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setToast('Document downloaded successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setDownloading(null);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submissionId) return;
    setReviewing(true);
    try {
      await submit_review(submissionId, reviewForm);
      setToast('Review submitted successfully');
      setShowReviewModal(false);
      await loadSubmissionDetails();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setReviewing(false);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <p>Loading submission details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ color: 'var(--error)', padding: '1rem', textAlign: 'center' }}>
        Error loading submission: {error}
      </div>
    );
  }

  if (!submission) return null;

  const getStatusClassName = (status: string) => {
    return `status-pill status-${status}`;
  };

  return (
    <div>
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}

      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="page-title">Submission Details</h1>
            <p className="page-subtitle">Review application and documents</p>
          </div>
          <button 
            className="btn btn-secondary" 
            onClick={() => navigate('/admin/submissions')}
          >
            Back to Submissions
          </button>
        </div>
      </div>

      <div className="student-details">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3>Student Information</h3>
          <span className={getStatusClassName(submission.status)}>
            {submission.status.replace('_', ' ')}
          </span>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Name</div>
            <div className="detail-value">{submission.student.first_name} {submission.student.last_name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Email</div>
            <div className="detail-value">{submission.student.email}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Phone</div>
            <div className="detail-value">{submission.student.phone}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Date of Birth</div>
            <div className="detail-value">{new Date(submission.student.date_of_birth).toLocaleDateString()}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Address</div>
            <div className="detail-value">
              {submission.student.address.line1}
              {submission.student.address.line2 && `, ${submission.student.address.line2}`}
              <br />
              {submission.student.address.city}, {submission.student.address.state} {submission.student.address.postal_code}
              <br />
              {submission.student.address.country}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Emergency Contact</div>
            <div className="detail-value">
              {submission.student.emergency_contact.name}
              <br />
              {submission.student.emergency_contact.phone}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Submission Date</div>
            <div className="detail-value">{new Date(submission.submission_date).toLocaleDateString()}</div>
          </div>
          {submission.reviewed_by && (
            <div className="detail-item">
              <div className="detail-label">Reviewed By</div>
              <div className="detail-value">{submission.reviewed_by}</div>
            </div>
          )}
        </div>

        {submission.notes && (
          <div style={{ marginTop: '1rem' }}>
            <div className="detail-label">Review Notes</div>
            <div className="detail-value">{submission.notes}</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h3>Documents ({submission.documents.length})</h3>
        </div>
        <div className="card-content">
          {submission.documents.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No documents uploaded</p>
          ) : (
            <ul className="document-list">
              {submission.documents.map((doc) => (
                <li key={doc.id}>
                  <div className="document-info">
                    <div className="document-name">{doc.file_name}</div>
                    <div className="document-meta">
                      Type: {doc.document_type.replace('_', ' ')} • 
                      Size: {(doc.file_size_bytes / 1024 / 1024).toFixed(2)} MB • 
                      Scan Status: {doc.virus_scan_status}
                    </div>
                  </div>
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleDownload(doc.id, doc.file_name)}
                    disabled={downloading === doc.id}
                    style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                  >
                    {downloading === doc.id ? 'Downloading...' : 'Download'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {submission.status !== 'approved' && submission.status !== 'rejected' && (
        <div style={{ textAlign: 'center', marginTop: '2rem' }}>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowReviewModal(true)}
            style={{ fontSize: '1.125rem', padding: '1rem 2rem' }}
          >
            Submit Review
          </button>
        </div>
      )}

      {showReviewModal && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Submit Review</h3>
              <button 
                className="modal-close" 
                onClick={() => setShowReviewModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleReviewSubmit}>
              <div className="modal-content">
                <div className="form-group">
                  <label className="form-label required">Decision</label>
                  <select
                    className="form-select"
                    value={reviewForm.status}
                    onChange={(e) => setReviewForm(prev => ({ 
                      ...prev, 
                      status: e.target.value as ReviewStatus 
                    }))}
                    required
                  >
                    {REVIEW_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    value={reviewForm.notes}
                    onChange={(e) => setReviewForm(prev => ({ 
                      ...prev, 
                      notes: e.target.value 
                    }))}
                    placeholder="Add review comments..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setShowReviewModal(false)}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  disabled={reviewing}
                >
                  {reviewing ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}