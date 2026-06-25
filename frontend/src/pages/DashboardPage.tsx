import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_upcoming_appointments } from '../api-client';
import type { DashboardStats, Appointment } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [upcoming, setUpcoming] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, u] = await Promise.all([get_dashboard_stats(), get_upcoming_appointments(10)]);
        setStats(s);
        setUpcoming(u.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatDateTime = (dt: string) => {
    const d = new Date(dt);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      scheduled: 'pill-blue', confirmed: 'pill-cyan', in_progress: 'pill-yellow',
      completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-orange',
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace(/_/g, ' ')}</span>;
  };
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><h3>Error: {error}</h3></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <h3>Total Patients</h3>
          <div className="value">{stats?.total_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/doctors?status=active')}>
          <h3>Active Doctors</h3>
          <div className="value">{stats?.active_doctors ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <h3>Today's Appointments</h3>
          <div className="value">{stats?.todays_appointments ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Pending Appointments</h3>
          <div className="value">{stats?.pending_appointments ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Completed Today</h3>
          <div className="value">{stats?.completed_appointments_today ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Cancelled Today</h3>
          <div className="value">{stats?.cancelled_appointments_today ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '16px', fontSize: '18px' }}>Upcoming Appointments</h2>
        {upcoming.length === 0 ? (
          <div className="empty-state"><h3>No upcoming appointments</h3></div>
        ) : (
          <div className="upcoming-list">
            {upcoming.map((apt) => (
              <div key={apt.id} className="upcoming-item" onClick={() => navigate('/appointments')}>
                <div className="upcoming-info">
                  <h4>{apt.patient_name} with Dr. {apt.doctor_name}</h4>
                  <p>{formatDateTime(apt.scheduled_at)} • {apt.appointment_type.replace(/_/g, ' ')}</p>
                </div>
                {getStatusPill(apt.status)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}