import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, AppointmentResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const today = new Date().toISOString().split('T')[0];

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-label">Active Patients</div>
          <div className="stat-value">{stats.active_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/doctors')}>
          <div className="stat-label">Total Doctors</div>
          <div className="stat-value">{stats.total_doctors}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/doctors?status=available')}>
          <div className="stat-label">Available Doctors</div>
          <div className="stat-value">{stats.available_doctors}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats.todays_appointments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=scheduled')}>
          <div className="stat-label">Pending Appointments</div>
          <div className="stat-value">{stats.pending_appointments}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed This Week</div>
          <div className="stat-value">{stats.completed_appointments_this_week}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Recent Appointments</h2>
        {stats.recent_appointments.length === 0 ? (
          <div className="empty-state"><p>No recent appointments</p></div>
        ) : (
          <div className="recent-list">
            {stats.recent_appointments.map((apt: AppointmentResponse) => (
              <div key={apt.id} className="recent-item" onClick={() => navigate(`/appointments/${apt.id}`)}>
                <div>
                  <strong>{apt.patient_name}</strong> with <strong>Dr. {apt.doctor_name}</strong>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    {apt.appointment_date} at {apt.appointment_time}
                  </div>
                </div>
                <span className={`pill pill-${apt.status}`}>{apt.status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}