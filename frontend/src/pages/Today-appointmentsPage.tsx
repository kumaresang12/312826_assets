import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function TodayAppointmentsPage() {
  const navigate = useNavigate();
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    navigate(`/appointments?date_from=${today}&date_to=${today}`, { replace: true });
  }, [navigate]);
  return <div className="loading">Redirecting...</div>;
}