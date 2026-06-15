import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function StopPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/agents'); }, [navigate]);
  return null;
}