import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function UpcomingAppointmentsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/appointments');
  }, [navigate]);
  return null;
}