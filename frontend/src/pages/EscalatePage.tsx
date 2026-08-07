import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function EscalatePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/exceptions'); }, [navigate]);
  return null;
}