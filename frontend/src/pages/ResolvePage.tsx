import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function ResolvePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/complaints'); }, [navigate]);
  return null;
}