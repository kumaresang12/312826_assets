import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function RollbackPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/deployments');
  }, [navigate]);
  return null;
}