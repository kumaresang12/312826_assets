import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_upcoming_appointments } from '../api-client';
import type { Appointment } from '../types';
export default function UpcomingAppointmentsPage() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_upcoming_appointments(50);
        setAppointments(res.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatDateTime = (dt: string) => new Date(dt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = {
      scheduled: 'pill-blue', confirmed: 'pill-cyan', in_progress: 'pill-yellow',
      completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-orange',
    };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s.replace(/_/g, ' ')}</span>;
  };
  if (loading) return <div className="loading">Loading appointments...</div>;
  if (error) return <div className="empty-state"><h3>Error: {error}</h3></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Upcoming Appointments</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/dashboard')}>← Back to Dashboard</button>
      </div>
      {appointments.length === 0 ? (
        <div className="empty-state"><h3>No upcoming appointments</h3></div>
      ) : (
        <div className="card">
          <div className="upcoming-list">
            {appointments.map((apt) => (
              <div key={apt.id} className="upcoming-item" onClick={() => navigate('/appointments')}>
                <div className="upcoming-info">
                  <h4>{apt.patient_name} with Dr. {apt.doctor_name}</h4>
                  <p>{formatDateTime(apt.scheduled_at)} • {apt.appointment_type.replace(/_/g, ' ')} • {apt.duration_minutes} min</p>
                  <p style={{ fontSize: '12px', color: 'var(--gray-400)' }}>{apt.reason}</p>
                </div>
                {getStatusPill(apt.status)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}