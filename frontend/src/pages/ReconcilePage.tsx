import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function ReconcilePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/payments'); }, [navigate]);
  return null;
}