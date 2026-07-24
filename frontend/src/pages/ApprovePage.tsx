import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { approve_correction_request, get_correction_requests } from '../api-client';
import type { CorrectionRequestResponse } from '../types';

function ApprovePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<CorrectionRequestResponse | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const loadRequest = async () => {
      if (!id) return;
      try {
        const response = await get_correction_requests();
        const foundRequest = response.requests.find(r => r.id === id);
        if (foundRequest) {
          setRequest(foundRequest);
        } else {
          setToast('Request not found');
        }
      } catch (error) {
        setToast((error as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadRequest();
  }, [id]);

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !adminNotes.trim()) return;
    
    setSubmitting(true);
    try {
      await approve_correction_request(id, adminNotes);
      setToast('Request approved successfully');
      setTimeout(() => navigate('/corrections'), 2000);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading request...</div>;
  }

  if (!request) {
    return (
      <div className="page-header">
        <h1 className="page-title">Request Not Found</h1>
        <button className="btn btn-primary" onClick={() => navigate('/corrections')}>
          Back to Corrections
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approve Correction Request</h1>
        <button className="btn" onClick={() => navigate('/corrections')}>
          Back to Corrections
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Request Details</h2>
        </div>
        <div className="card-content">
          <div className="form-group">
            <label className="form-label">Student</label>
            <div>{request.student_name}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Class</label>
            <div>{request.class_name}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Date</label>
            <div>{new Date(request.attendance_date).toLocaleDateString()}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Original Status</label>
            <div><span className={`status-pill status-${request.original_status}`}>{request.original_status}</span></div>
          </div>
          <div className="form-group">
            <label className="form-label">Requested Status</label>
            <div><span className={`status-pill status-${request.requested_status}`}>{request.requested_status}</span></div>
          </div>
          <div className="form-group">
            <label className="form-label">Reason</label>
            <div>{request.reason}</div>
          </div>
          {request.supporting_documents && (
            <div className="form-group">
              <label className="form-label">Supporting Documents</label>
              <div>{request.supporting_documents}</div>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleApprove}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Approval Notes</h2>
          </div>
          <div className="card-content">
            <div className="form-group">
              <label className="form-label">Admin Notes *</label>
              <textarea
                className="form-textarea"
                required
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Enter approval notes..."
                rows={4}
              />
            </div>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => navigate('/corrections')}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-success"
              disabled={submitting || !adminNotes.trim()}
            >
              {submitting ? 'Approving...' : 'Approve Request'}
            </button>
          </div>
        </div>
      </form>

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default ApprovePage;