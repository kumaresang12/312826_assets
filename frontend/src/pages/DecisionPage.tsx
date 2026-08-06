import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function DecisionPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/decisions');
  }, [navigate]);
  return null;
}