import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function MedicationsPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/patients'); }, [navigate]);
  return null;
}