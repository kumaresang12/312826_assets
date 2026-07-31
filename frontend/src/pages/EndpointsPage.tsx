import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function EndpointsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/executions');
  }, [navigate]);
  return null;
}