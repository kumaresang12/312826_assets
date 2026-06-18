import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function RejectPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/leave-requests'); }, [navigate]);
  return <div className="loading">Redirecting...</div>;
}