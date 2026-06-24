import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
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
  const getToday = () => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  };
  const getWeekRange = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    return {
      start: startOfWeek.toISOString().split('T')[0],
      end: endOfWeek.toISOString().split('T')[0],
    };
  };
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--color-danger)' }}>Error: {error}</div>;
  }
  if (!stats) return null;
  const weekRange = getWeekRange();
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/doctors')}>
          <div className="stat-card-icon blue">👨‍⚕️</div>
          <div className="stat-card-label">Total Doctors</div>
          <div className="stat-card-value">{stats.total_doctors}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-card-icon green">🏥</div>
          <div className="stat-card-label">Total Patients</div>
          <div className="stat-card-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${getToday()}&date_to=${getToday()}`)}>
          <div className="stat-card-icon orange">📅</div>
          <div className="stat-card-label">Today's Appointments</div>
          <div className="stat-card-value">{stats.total_appointments_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${weekRange.start}&date_to=${weekRange.end}`)}>
          <div className="stat-card-icon purple">📆</div>
          <div className="stat-card-label">This Week's Appointments</div>
          <div className="stat-card-value">{stats.total_appointments_week}</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Appointments by Status</h3>
        <div className="breakdown-grid">
          <div className="breakdown-item">
            <div className="breakdown-value">{stats.appointments_by_status.scheduled}</div>
            <div className="breakdown-label">Scheduled</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-value">{stats.appointments_by_status.confirmed}</div>
            <div className="breakdown-label">Confirmed</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-value">{stats.appointments_by_status.completed}</div>
            <div className="breakdown-label">Completed</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-value">{stats.appointments_by_status.cancelled}</div>
            <div className="breakdown-label">Cancelled</div>
          </div>
          <div className="breakdown-item">
            <div className="breakdown-value">{stats.appointments_by_status.no_show}</div>
            <div className="breakdown-label">No Show</div>
          </div>
        </div>
      </div>
    </div>
  );
}