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
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const today = new Date().toISOString().split('T')[0];
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;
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
        <div className="stat-card" onClick={() => navigate('/providers')}>
          <div className="stat-label">Total Providers</div>
          <div className="stat-value">{stats.total_providers}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Appointments Today</div>
          <div className="stat-value">{stats.appointments_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/appointments')}>
          <div className="stat-label">Appointments This Week</div>
          <div className="stat-value">{stats.appointments_this_week}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing?status=pending')}>
          <div className="stat-label">Pending Invoices</div>
          <div className="stat-value">{stats.pending_invoices}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/billing?status=overdue')}>
          <div className="stat-label">Overdue Invoices</div>
          <div className="stat-value">{stats.overdue_invoices}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Revenue This Month</div>
          <div className="stat-value currency">${stats.total_revenue_this_month.toFixed(2)}</div>
        </div>
      </div>
    </div>
  );
}