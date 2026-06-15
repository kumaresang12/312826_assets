import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function ProcessPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/invoices'); }, [navigate]);
  return null;
}