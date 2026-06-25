import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_upcoming_appointments } from '../api-client';
import type { AppointmentResponse } from '../types';
function formatTime(dt: string): string {
  return new Date(dt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}
function formatDate(dt: string): string {
  return new Date(dt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export default function UpcomingAppointmentsPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_upcoming_appointments(20);
        setAppointments(res.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: '300px' }}></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upcoming Appointments</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/appointments')}>View All Appointments</button>
      </div>
      <div className="card">
        {appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📅</div>
            <p>No upcoming appointments</p>
          </div>
        ) : (
          <div className="upcoming-list">
            {appointments.map(apt => (
              <div key={apt.id} className="upcoming-item" onClick={() => navigate('/appointments')}>
                <div className="upcoming-info">
                  <div className="upcoming-time">{formatDate(apt.appointment_datetime)} at {formatTime(apt.appointment_datetime)}</div>
                  <div className="upcoming-patient">{apt.patient_name} with Dr. {apt.doctor_name}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--gray-500)' }}>{apt.appointment_type} • {apt.duration_minutes} min</div>
                </div>
                <span className={`pill pill-${getStatusColor(apt.status)}`}>{apt.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
function getStatusColor(status: string): string {
  const colors: Record<string, string> = { scheduled: 'blue', confirmed: 'cyan', in_progress: 'yellow', completed: 'green', cancelled: 'red', no_show: 'orange' };
  return colors[status] || 'gray';
}