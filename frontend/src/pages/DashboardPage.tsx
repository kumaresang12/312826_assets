import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_upcoming_appointments } from '../api-client';
import type { DashboardStats, AppointmentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [upcoming, setUpcoming] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [statsData, upcomingData] = await Promise.all([
          get_dashboard_stats(),
          get_upcoming_appointments(5),
        ]);
        setStats(statsData);
        setUpcoming(upcomingData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  };
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats?.total_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-label">Active Patients</div>
          <div className="stat-value">{stats?.active_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/providers?status=active')}>
          <div className="stat-label">Active Providers</div>
          <div className="stat-value">{stats?.active_providers ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats?.todays_appointments ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=scheduled')}>
          <div className="stat-label">Pending Appointments</div>
          <div className="stat-value">{stats?.pending_appointments ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed This Week</div>
          <div className="stat-value">{stats?.completed_appointments_this_week ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Cancelled This Week</div>
          <div className="stat-value">{stats?.cancelled_appointments_this_week ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/providers')}>
          <div className="stat-label">Total Providers</div>
          <div className="stat-value">{stats?.total_providers ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Upcoming Appointments</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/appointments')}>View All Appointments</button>
        </div>
        {upcoming.length === 0 ? (
          <div className="empty-state"><div className="empty-state-text">No upcoming appointments</div></div>
        ) : (
          <div className="upcoming-list">
            {upcoming.map((appt) => (
              <div key={appt.id} className="upcoming-item" onClick={() => navigate(`/appointments/${appt.id}`)}>
                <div className="upcoming-info">
                  <div className="upcoming-patient">{appt.patient_name}</div>
                  <div className="upcoming-provider">with {appt.provider_name}</div>
                </div>
                <div className="upcoming-time">
                  <div className="upcoming-date">{formatDateTime(appt.scheduled_at)}</div>
                  <div className="upcoming-type"><span className={`pill pill-${appt.appointment_type}`}>{appt.appointment_type}</span></div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}