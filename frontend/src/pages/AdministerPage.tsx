import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function AdministerPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/medications'); }, [navigate]);
  return null;
}