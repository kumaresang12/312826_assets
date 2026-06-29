import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function VerifyPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/documents?verification_status=pending');
  }, [navigate]);
  return <div className="loading">Redirecting to documents...</div>;
}