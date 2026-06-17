import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function ProcessPaymentPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/settlements'); }, [navigate]);
  return null;
}