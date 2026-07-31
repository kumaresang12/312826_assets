import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
export default function QuarantinePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/serial-numbers'); }, [navigate]);
  return null;
}