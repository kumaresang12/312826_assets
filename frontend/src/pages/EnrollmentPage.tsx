import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function EnrollmentPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/reports'); }, [navigate]);
  return null;
}