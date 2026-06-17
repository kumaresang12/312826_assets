import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
export default function EnrollmentsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/orientation');
  }, [navigate]);
  return <div className="loading">Redirecting to Orientation...</div>;
}