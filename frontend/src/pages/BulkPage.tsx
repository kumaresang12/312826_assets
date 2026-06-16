import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function BulkPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/attendance'); }, [navigate]);
  return null;
}