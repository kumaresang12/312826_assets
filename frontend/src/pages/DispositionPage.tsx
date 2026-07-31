import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
export default function DispositionPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/defects'); }, [navigate]);
  return null;
}