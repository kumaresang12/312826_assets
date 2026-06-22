import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_todays_appointments } from '../api-client';
import type { DashboardStats, AppointmentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [todaysAppts, setTodaysAppts] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [s, t] = await Promise.all([get_dashboard_stats(), get_todays_appointments()]);
        setStats(s);
        setTodaysAppts(t.items);
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const today = new Date().toISOString().split('T')[0];
  const getStatusBadge = (status: string) => {
    const map: Record<string, string> = { SCHEDULED: 'badge-blue', CONFIRMED: 'badge-indigo', IN_PROGRESS: 'badge-yellow', COMPLETED: 'badge-green', CANCELLED: 'badge-red', NO_SHOW: 'badge-gray' };
    return <span className={`badge ${map[status] || 'badge-gray'}`}>{status}</span>;
  };
  const getTypeBadge = (type: string) => {
    const map: Record<string, string> = { CONSULTATION: 'badge-blue', FOLLOW_UP: 'badge-purple', PROCEDURE: 'badge-orange', EMERGENCY: 'badge-red' };
    return <span className={`badge ${map[type] || 'badge-gray'}`}>{type}</span>;
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon blue">📅</div><div className="stat-content"><h3>Total Appointments Today</h3><p>{stats?.total_appointments_today ?? 0}</p></div></div>
        <div className="stat-card"><div className="stat-icon green">✓</div><div className="stat-content"><h3>Completed</h3><p>{stats?.completed_appointments_today ?? 0}</p></div></div>
        <div className="stat-card"><div className="stat-icon red">✗</div><div className="stat-content"><h3>Cancelled</h3><p>{stats?.cancelled_appointments_today ?? 0}</p></div></div>
        <div className="stat-card"><div className="stat-icon gray">👤</div><div className="stat-content"><h3>No Shows</h3><p>{stats?.no_show_today ?? 0}</p></div></div>
        <div className="stat-card"><div className="stat-icon purple">👥</div><div className="stat-content"><h3>Total Patients</h3><p>{stats?.total_patients ?? 0}</p></div></div>
        <div className="stat-card"><div className="stat-icon blue">👨‍⚕️</div><div className="stat-content"><h3>Active Providers</h3><p>{stats?.active_providers ?? 0} / {stats?.total_providers ?? 0}</p></div></div>
        <div className="stat-card"><div className="stat-icon green">📆</div><div className="stat-content"><h3>Upcoming Appointments</h3><p>{stats?.upcoming_appointments ?? 0}</p></div></div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>Today's Appointments</h2>
          <button className="link" onClick={() => navigate(`/appointments?start_date=${today}&end_date=${today}`)}>View All →</button>
        </div>
        {todaysAppts.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">📭</div><p>No appointments scheduled for today</p></div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead><tr><th>Time</th><th>Patient</th><th>Provider</th><th>Type</th><th>Status</th></tr></thead>
              <tbody>
                {todaysAppts.slice(0, 10).map(apt => (
                  <tr key={apt.id}>
                    <td>{apt.start_time} - {apt.end_time}</td>
                    <td>{apt.patient_name}</td>
                    <td>{apt.provider_name}</td>
                    <td>{getTypeBadge(apt.appointment_type)}</td>
                    <td>{getStatusBadge(apt.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}