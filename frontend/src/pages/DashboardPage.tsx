import { useState, useEffect } from 'react';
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
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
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
        <div className="stat-card" onClick={() => navigate('/doctors?status=active')}>
          <div className="stat-label">Active Doctors</div>
          <div className="stat-value">{stats.active_doctors}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats.appointments_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=scheduled')}>
          <div className="stat-label">Scheduled Appointments</div>
          <div className="stat-value">{stats.appointments_scheduled}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?status=completed&date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">{stats.appointments_completed_today}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Recent Records</div>
          <div className="stat-value">{stats.recent_records}</div>
        </div>
      </div>
    </div>
  );
}