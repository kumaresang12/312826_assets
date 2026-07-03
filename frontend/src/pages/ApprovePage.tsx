import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { approve_request } from '../api-client';
import type { ApprovalAction } from '../types';

export default function ApprovePage() {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const [form, setForm] = useState<ApprovalAction>({ comments: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestId) return;
    
    try {
      setSubmitting(true);
      await approve_request(requestId, form);
      navigate('/approvals');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="page-title">Approve Request</h1>
      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Comments *</label>
              <textarea 
                className="form-input"
                rows={4}
                value={form.comments}
                onChange={(e) => setForm({...form, comments: e.target.value})}
                required
              />
            </div>
            
            {error && (
              <p style={{color: 'var(--error-color)', marginBottom: '1rem'}}>{error}</p>
            )}
            
            <div>
              <button 
                type="submit" 
                className="btn btn-success"
                disabled={submitting}
              >
                {submitting ? 'Approving...' : 'Approve Request'}
              </button>
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => navigate('/approvals')}
                style={{ marginLeft: '1rem' }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}