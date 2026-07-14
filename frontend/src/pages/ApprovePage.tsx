import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_leave_request, approve_task } from '../api-client';
import type { LeaveRequest } from '../types';

export default function ApprovePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<LeaveRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (id) {
      loadRequest();
    }
  }, [id]);

  const loadRequest = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const data = await get_leave_request(id);
      setRequest(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!id) return;

    try {
      setSubmitting(true);
      await approve_task(id, comments);
      navigate('/approvals');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading request details...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!request) return <div className="error">Request not found</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Approve Leave Request</h1>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>
          Back
        </button>
      </div>

      <div className="card">
        <h2 className="card-title">Request Details</h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
          <div>
            <strong>Employee:</strong> {request.employee_name}
          </div>
          <div>
            <strong>Leave Type:</strong> {request.leave_type}
          </div>
          <div>
            <strong>Start Date:</strong> {new Date(request.start_date).toLocaleDateString()}
          </div>
          <div>
            <strong>End Date:</strong> {new Date(request.end_date).toLocaleDateString()}
          </div>
          <div>
            <strong>Duration:</strong> {request.duration_days} days
          </div>
          <div>
            <strong>Status:</strong> <span className={`status-badge status-${request.status}`}>{request.status}</span>
          </div>
        </div>

        {request.reason && (
          <div style={{ marginBottom: '24px' }}>
            <strong>Reason:</strong>
            <p style={{ marginTop: '8px', padding: '12px', background: 'var(--gray-50)', borderRadius: '8px' }}>
              {request.reason}
            </p>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Approval Comments (Optional)</label>
          <textarea 
            className="textarea"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Add any comments for this approval"
          />
        </div>

        <div className="form-actions">
          <button 
            className="btn btn-secondary"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
          <button 
            className="btn btn-success"
            onClick={handleApprove}
            disabled={submitting}
          >
            {submitting ? 'Approving...' : 'Approve Request'}
          </button>
        </div>
      </div>
    </div>
  );
}