import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_today_appointments } from '../api-client';
import type { DashboardStatsResponse, AppointmentResponse } from '../types';
function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
function getStatusPill(status: string) {
  const colors: Record<string, string> = {
    scheduled: 'pill-blue', confirmed: 'pill-cyan', checked_in: 'pill-yellow',
    in_progress: 'pill-orange', completed: 'pill-green', cancelled: 'pill-red', no_show: 'pill-gray'
  };
  return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [todayAppts, setTodayAppts] = useState<AppointmentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [statsData, apptsData] = await Promise.all([get_dashboard_stats(), get_today_appointments(10)]);
      setStats(statsData);
      setTodayAppts(apptsData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading">Loading...</div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          Refresh
        </button>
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
        <div className="stat-card" onClick={() => navigate('/providers')}>
          <div className="stat-label">Total Providers</div>
          <div className="stat-value">{stats?.total_providers ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/providers?status=active')}>
          <div className="stat-label">Active Providers</div>
          <div className="stat-value">{stats?.active_providers ?? 0}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats?.today_appointments ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Appointments</div>
          <div className="stat-value">{stats?.pending_appointments ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">{stats?.completed_today ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">No Shows Today</div>
          <div className="stat-value">{stats?.no_shows_today ?? 0}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: '1rem' }}>Today's Appointments</h2>
        {todayAppts.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-text">No appointments scheduled for today</p>
            <button className="btn btn-primary" onClick={() => navigate('/appointments')}>Schedule Appointment</button>
          </div>
        ) : (
          <div className="today-list">
            {todayAppts.map(appt => (
              <div key={appt.id} className="today-item" onClick={() => navigate(`/appointments/${appt.id}`)}>
                <div className="today-item-info">
                  <div className="today-item-time">{formatTime(appt.scheduled_at)}</div>
                  <div className="today-item-patient">{appt.patient_name} with Dr. {appt.provider_name}</div>
                </div>
                {getStatusPill(appt.status)}
              </div>
            ))}
          </div>
        )}
      </div>
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}