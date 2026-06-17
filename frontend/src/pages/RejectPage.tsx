import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
export default function RejectPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  useEffect(() => {
    if (id) navigate(`/applications/${id}`);
  }, [id, navigate]);
  return <div className="loading">Redirecting...</div>;
}