import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function DocumentsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/applications', { replace: true });
  }, [navigate]);
  return <div className="loading"><div className="spinner"></div>Redirecting to Applications...</div>;
}