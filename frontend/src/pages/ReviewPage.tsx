import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    if (id) {
      navigate(`/applications/${id}`, { replace: true });
    }
  }, [id, navigate]);
  return <div className="loading"><div className="spinner"></div>Redirecting...</div>;
}