import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function DispatchPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/routes'); }, [navigate]);
  return null;
}