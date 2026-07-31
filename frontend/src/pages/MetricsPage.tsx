import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function MetricsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/executions');
  }, [navigate]);
  return null;
}