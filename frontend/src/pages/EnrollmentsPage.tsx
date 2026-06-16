import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function EnrollmentsPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/courses'); }, [navigate]);
  return null;
}