import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function AppealPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/denials'); }, [navigate]);
  return null;
}