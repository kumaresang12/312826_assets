import { useState, useEffect } from 'react';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  return (
    <>
      <div className="topbar"><h1 className="page-title">Dashboard</h1></div>
      <div className="content-area">
        {loading && <div className="card"><div className="loading-spinner"></div> Loading...</div>}
        {error && <div className="card" style={{ color: 'var(--color-danger)' }}>Error: {error}</div>}
        {stats && (
          <div className="stats-grid">
            <div className="stat-card primary">
              <div className="stat-label">Total Patients</div>
              <div className="stat-value">{stats.total_patients}</div>
            </div>
            <div className="stat-card success">
              <div className="stat-label">Registered Today</div>
              <div className="stat-value">{stats.patients_today}</div>
            </div>
            <div className="stat-card warning">
              <div className="stat-label">This Week</div>
              <div className="stat-value">{stats.patients_this_week}</div>
            </div>
            <div className="stat-card purple">
              <div className="stat-label">This Month</div>
              <div className="stat-value">{stats.patients_this_month}</div>
            </div>
            <div className="stat-card primary">
              <div className="stat-label">Total Users</div>
              <div className="stat-value">{stats.total_users}</div>
            </div>
            <div className="stat-card success">
              <div className="stat-label">Active Users</div>
              <div className="stat-value">{stats.active_users}</div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}