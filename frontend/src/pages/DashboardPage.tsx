import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadStats(); }, []);
  const formatDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of student registrations</p>
        </div>
        <button className="btn btn-secondary" onClick={loadStats} disabled={loading}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh
        </button>
      </div>
      {error && <div className="toast error">{error}</div>}
      {loading ? (
        <div className="stat-grid">
          {[1, 2, 3, 4].map(i => <div key={i} className="skeleton skeleton-card" />)}
        </div>
      ) : stats && (
        <>
          <div className="stat-grid">
            <div className="stat-card" onClick={() => navigate('/students')}>
              <div className="stat-label">Total Students</div>
              <div className="stat-value">{stats.total_students}</div>
            </div>
            <div className="stat-card pending" onClick={() => navigate('/students?status=pending')}>
              <div className="stat-label">Pending</div>
              <div className="stat-value">{stats.pending_count}</div>
            </div>
            <div className="stat-card approved" onClick={() => navigate('/students?status=approved')}>
              <div className="stat-label">Approved</div>
              <div className="stat-value">{stats.approved_count}</div>
            </div>
            <div className="stat-card rejected" onClick={() => navigate('/students?status=rejected')}>
              <div className="stat-label">Rejected</div>
              <div className="stat-value">{stats.rejected_count}</div>
            </div>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: '1rem', fontWeight: 600 }}>Registration Activity</h3>
            <div className="stat-grid">
              <div className="stat-card" style={{ cursor: 'default' }}>
                <div className="stat-label">Today</div>
                <div className="stat-value" style={{ fontSize: '1.5rem' }}>{stats.registrations_today}</div>
              </div>
              <div className="stat-card" style={{ cursor: 'default' }}>
                <div className="stat-label">This Week</div>
                <div className="stat-value" style={{ fontSize: '1.5rem' }}>{stats.registrations_this_week}</div>
              </div>
              <div className="stat-card" style={{ cursor: 'default' }}>
                <div className="stat-label">This Month</div>
                <div className="stat-value" style={{ fontSize: '1.5rem' }}>{stats.registrations_this_month}</div>
              </div>
            </div>
          </div>
          <p className="page-subtitle" style={{ textAlign: 'right', marginTop: '1rem' }}>Last updated: {formatDate(new Date())}</p>
        </>
      )}
    </div>
  );
}