import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_upcoming_appointments } from '../api-client';
import type { DashboardStats, AppointmentResponse } from '../types';
function formatDateTime(dt: string): string {
  const d = new Date(dt);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}
function formatTime(dt: string): string {
  const d = new Date(dt);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [upcoming, setUpcoming] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, u] = await Promise.all([get_dashboard_stats(), get_upcoming_appointments(5)]);
        setStats(s);
        setUpcoming(u.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="card"><div className="loading-skeleton" style={{ height: '200px' }}></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/doctors?status=active')}>
          <div className="stat-label">Active Doctors</div>
          <div className="stat-value">{stats.active_doctors}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats.todays_appointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Appointments</div>
          <div className="stat-value">{stats.pending_appointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">{stats.completed_appointments_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Cancelled Today</div>
          <div className="stat-value">{stats.cancelled_appointments_today}</div>
        </div>
      </div>
      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Upcoming Appointments</h2>
          <a className="link" onClick={() => navigate('/appointments')}>View All →</a>
        </div>
        {upcoming.length === 0 ? (
          <div className="empty-state"><p>No upcoming appointments</p></div>
        ) : (
          <div className="upcoming-list">
            {upcoming.map(apt => (
              <div key={apt.id} className="upcoming-item" onClick={() => navigate('/appointments')}>
                <div className="upcoming-info">
                  <div className="upcoming-time">{formatTime(apt.appointment_datetime)}</div>
                  <div className="upcoming-patient">{apt.patient_name} with Dr. {apt.doctor_name}</div>
                </div>
                <span className={`pill pill-${getAppointmentStatusColor(apt.status)}`}>{apt.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
function getAppointmentStatusColor(status: string): string {
  const colors: Record<string, string> = { scheduled: 'blue', confirmed: 'cyan', in_progress: 'yellow', completed: 'green', cancelled: 'red', no_show: 'orange' };
  return colors[status] || 'gray';
}