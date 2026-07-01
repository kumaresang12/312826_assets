import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function RunPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/test-comparisons');
  }, [navigate]);
  return null;
}