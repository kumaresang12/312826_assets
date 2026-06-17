import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_todays_appointments } from '../api-client';
import type { DashboardStats, AppointmentResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [s, a] = await Promise.all([get_dashboard_stats(), get_todays_appointments(10)]);
      setStats(s);
      setAppointments(a.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  const formatTime = (dt: string) => new Date(dt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = {
      scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-indigo',
      in_progress: 'pill-yellow', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-orange'
    };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-icon" style={{ background: '#dbeafe' }}>👥</div>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats?.total_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-icon" style={{ background: '#dcfce7' }}>✓</div>
          <div className="stat-label">Active Patients</div>
          <div className="stat-value">{stats?.active_patients ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/providers?status=active')}>
          <div className="stat-icon" style={{ background: '#f3e8ff' }}>👨‍⚕️</div>
          <div className="stat-label">Active Providers</div>
          <div className="stat-value">{stats?.total_providers ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-icon" style={{ background: '#fef9c3' }}>📅</div>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats?.todays_appointments ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=scheduled')}>
          <div className="stat-icon" style={{ background: '#cffafe' }}>⏳</div>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats?.pending_appointments ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=completed')}>
          <div className="stat-icon" style={{ background: '#dcfce7' }}>✅</div>
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">{stats?.completed_today ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fee2e2' }}>❌</div>
          <div className="stat-label">No Shows Today</div>
          <div className="stat-value">{stats?.no_shows_today ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/medical-records')}>
          <div className="stat-icon" style={{ background: '#e0e7ff' }}>📋</div>
          <div className="stat-label">Records This Month</div>
          <div className="stat-value">{stats?.total_records_this_month ?? 0}</div>
        </div>
      </div>
      <div className="card today-appointments">
        <h3>Today's Appointments</h3>
        {appointments.length === 0 ? (
          <div className="empty-state"><p>No appointments scheduled for today</p></div>
        ) : (
          <div className="appointment-list">
            {appointments.map(apt => (
              <div key={apt.id} className="appointment-item" onClick={() => navigate(`/appointments/${apt.id}`)}>
                <div className="appointment-info">
                  <span className="appointment-time">{formatTime(apt.appointment_datetime)}</span>
                  <span className="appointment-patient">{apt.patient_name} • Dr. {apt.provider_name}</span>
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