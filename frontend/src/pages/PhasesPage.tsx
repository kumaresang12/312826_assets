import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function PhasesPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/'); }, [navigate]);
  return null;
}