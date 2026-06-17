import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
export default function CheckInPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/');
  }, [navigate]);
  return <div className="loading">Redirecting...</div>;
}