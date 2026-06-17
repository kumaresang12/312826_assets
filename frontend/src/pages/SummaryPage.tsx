import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
export default function SummaryPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/');
  }, [navigate]);
  return <div className="loading">Redirecting...</div>;
}