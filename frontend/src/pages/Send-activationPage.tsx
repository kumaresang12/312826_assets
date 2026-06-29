import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function SendActivationPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/students'); }, [navigate]);
  return null;
}