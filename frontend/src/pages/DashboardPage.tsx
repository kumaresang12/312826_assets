import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div>Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        <button onClick={loadStats} className="btn btn-primary" style={{ marginTop: '1rem' }}>
          Retry
        </button>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Customer registration and verification overview</p>
        <button onClick={loadStats} className="btn">
          Refresh
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-value">{stats.total_customers}</div>
          <div className="stat-label">Total Customers</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/customers?status=verified')}>
          <div className="stat-value">{stats.verified_customers}</div>
          <div className="stat-label">Verified Customers</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/customers?status=pending')}>
          <div className="stat-value">{stats.pending_customers}</div>
          <div className="stat-label">Pending Verification</div>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/customers?status=suspended')}>
          <div className="stat-value">{stats.suspended_customers}</div>
          <div className="stat-label">Suspended Accounts</div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.registrations_today}</div>
          <div className="stat-label">Registrations Today</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.registrations_this_week}</div>
          <div className="stat-label">Registrations This Week</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{Math.round(stats.verification_rate * 100)}%</div>
          <div className="stat-label">Verification Rate</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{Math.round(stats.avg_verification_time / 60)}m</div>
          <div className="stat-label">Avg. Verification Time</div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;