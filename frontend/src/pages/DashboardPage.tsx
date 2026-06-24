import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

function formatCurrency(val: number): string {
  return '$' + val.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US');
}
function formatDateTime(d: string): string {
  const dt = new Date(d);
  return dt.toLocaleDateString('en-US') + ' ' + dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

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

  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;

  const today = new Date().toISOString().split('T')[0];

  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-label">Active Patients</div>
          <div className="stat-value">{stats.active_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats.todays_appointments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments?status=scheduled')}>
          <div className="stat-label">Pending Appointments</div>
          <div className="stat-value">{stats.pending_appointments}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing')}>
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value currency">{formatCurrency(stats.total_revenue)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing?status=pending')}>
          <div className="stat-label">Outstanding Balance</div>
          <div className="stat-value danger">{formatCurrency(stats.outstanding_balance)}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing?status=overdue')}>
          <div className="stat-label">Overdue Invoices</div>
          <div className="stat-value danger">{stats.overdue_invoices}</div>
        </div>
      </div>
      <div className="lists-section">
        <div className="list-card">
          <div className="list-header">Recent Patients</div>
          <div className="list-content">
            {stats.recent_patients.length === 0 ? (
              <div className="empty-state">No recent patients</div>
            ) : (
              stats.recent_patients.map(p => (
                <div key={p.id} className="list-item" onClick={() => navigate(`/patients/${p.id}`)}>
                  <div className="list-item-main">{p.first_name} {p.last_name}</div>
                  <div className="list-item-sub">MRN: {p.mrn} • {formatDate(p.created_at)}</div>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="list-card">
          <div className="list-header">Upcoming Appointments</div>
          <div className="list-content">
            {stats.upcoming_appointments.length === 0 ? (
              <div className="empty-state">No upcoming appointments</div>
            ) : (
              stats.upcoming_appointments.map(a => (
                <div key={a.id} className="list-item" onClick={() => navigate(`/appointments/${a.id}`)}>
                  <div className="list-item-main">{a.patient_name}</div>
                  <div className="list-item-sub">{formatDateTime(a.scheduled_time)} • {a.appointment_type}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}