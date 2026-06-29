import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function RevokePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/consents'); }, [navigate]);
  return null;
}