import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SummaryPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/migrations');
  }, [navigate]);
  return null;
}