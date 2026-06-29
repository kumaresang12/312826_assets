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

  const formatCurrency = (val: number) => `$${val.toFixed(2)}`;
  const today = new Date().toISOString().split('T')[0];

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header"><h2>Dashboard</h2></div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{stats.total_patients}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/patients?status=active')}>
          <div className="stat-label">Active Patients</div>
          <div className="stat-value">{stats.active_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate(`/appointments?date_from=${today}&date_to=${today}`)}>
          <div className="stat-label">Today's Appointments</div>
          <div className="stat-value">{stats.todays_appointments}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/appointments?status=scheduled')}>
          <div className="stat-label">Pending Appointments</div>
          <div className="stat-value">{stats.pending_appointments}</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/invoices')}>
          <div className="stat-label">Total Invoices</div>
          <div className="stat-value">{stats.total_invoices}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/invoices?status=pending')}>
          <div className="stat-label">Pending Invoices</div>
          <div className="stat-value">{stats.pending_invoices}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/invoices?status=overdue')}>
          <div className="stat-label">Overdue Invoices</div>
          <div className="stat-value">{stats.overdue_invoices}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">{formatCurrency(stats.total_revenue)}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Outstanding Balance</div>
          <div className="stat-value">{formatCurrency(stats.outstanding_balance)}</div>
        </div>
      </div>
    </div>
  );
}