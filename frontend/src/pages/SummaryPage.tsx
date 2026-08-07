import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function SummaryPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/dashboard'); }, [navigate]);
  return <div className="loading">Redirecting to dashboard...</div>;
}