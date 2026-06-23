import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function RollbackPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/jobs');
  }, [navigate]);
  return null;
}