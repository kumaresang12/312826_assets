import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
export default function OnboardPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/customers'); }, [navigate]);
  return <div className="loading">Redirecting...</div>;
}