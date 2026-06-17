import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function TodaysAppointmentsPage() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];
  useEffect(() => {
    navigate(`/appointments?date_from=${today}&date_to=${today}`, { replace: true });
  }, [navigate, today]);
  return <div className="loading">Redirecting to today's appointments...</div>;
}