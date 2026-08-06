import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'week' | 'month' | 'quarter' | 'year'>('month');
  const navigate = useNavigate();

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_stats(period);
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [period]);

  const formatCurrency = (amount: number) => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatDate = (dateStr: string) => new Date(dateStr).toLocaleDateString('en-US');

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error">Error loading dashboard: {error}</div>;
  }

  if (!stats) {
    return <div className="error">No dashboard data available</div>;
  }

  return (
    <div>
      <div className="section-header">
        <h3 className="section-title">Overview</h3>
        <div className="filters">
          <select 
            value={period} 
            onChange={(e) => setPeriod(e.target.value as any)}
            className="form-select"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
            <option value="year">This Year</option>
          </select>
          <button onClick={loadStats} className="btn btn-secondary">
            ↻ Refresh
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div 
          className="stat-card"
          onClick={() => navigate('/requests?status=pending')}
        >
          <div className="stat-value">{stats.pending_requests}</div>
          <div className="stat-label">Pending Requests</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/approvals?status=pending')}
        >
          <div className="stat-value">{stats.pending_approvals}</div>
          <div className="stat-label">Pending Approvals</div>
        </div>
        
        <div 
          className="stat-card"
          onClick={() => navigate('/bookings?status=confirmed')}
        >
          <div className="stat-value">{stats.active_bookings}</div>
          <div className="stat-label">Active Bookings</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats.total_spend)}</div>
          <div className="stat-label">Total Spend</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{stats.compliance_rate.toFixed(1)}%</div>
          <div className="stat-label">Compliance Rate</div>
        </div>
      </div>

      {stats.recent_activity && stats.recent_activity.length > 0 && (
        <div className="card">
          <h3 className="section-title">Recent Activity</h3>
          <div>
            {stats.recent_activity.map((activity, index) => (
              <div key={index} className="activity-item">
                <div className="activity-message">{activity.message}</div>
                <div className="activity-time">{formatDate(activity.timestamp)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default DashboardPage;