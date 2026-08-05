import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function ApprovePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    if (id) {
      navigate('/approvals', { replace: true });
    }
  }, [id, navigate]);
  return <div className="loading">Redirecting...</div>;
}