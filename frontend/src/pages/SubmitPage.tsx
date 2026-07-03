import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_request, submit_request } from '../api-client';
import type { RequestResponse } from '../types';

export default function SubmitPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<RequestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const loadRequest = async () => {
      try {
        const data = await get_request(id);
        setRequest(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadRequest();
  }, [id]);

  const handleSubmit = async () => {
    if (!id || !request) return;
    try {
      setSubmitting(true);
      await submit_request(id);
      navigate('/requests');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!request) return <div>Request not found</div>;

  return (
    <div>
      <h1 className="page-title">Submit Request</h1>
      <div className="card">
        <div className="card-body">
          <h3>{request.title}</h3>
          <p><strong>Department:</strong> {request.department}</p>
          <p><strong>Location:</strong> {request.location_address}</p>
          <p><strong>Priority:</strong> {request.priority}</p>
          <p><strong>Status:</strong> {request.status}</p>
          
          <div style={{ marginTop: '2rem' }}>
            <button 
              className="btn btn-primary" 
              onClick={handleSubmit}
              disabled={submitting || request.status !== 'draft'}
            >
              {submitting ? 'Submitting...' : 'Submit for Approval'}
            </button>
            <button 
              className="btn btn-secondary" 
              onClick={() => navigate('/requests')}
              style={{ marginLeft: '1rem' }}
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}