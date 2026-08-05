import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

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

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="empty-state">
        <div className="loading-spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <p>Error: {error}</p>
        <button className="btn btn-primary" onClick={loadStats}>
          Retry
        </button>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard Overview</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div 
          className="card stat-card"
          onClick={() => navigate('/inventory?status=low_stock')}
        >
          <div className="stat-label">Low Stock Items</div>
          <div className="stat-value">{stats.low_stock_items}</div>
        </div>

        <div 
          className="card stat-card"
          onClick={() => navigate('/purchase-requests?status=pending')}
        >
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{stats.pending_approvals}</div>
        </div>

        <div 
          className="card stat-card"
          onClick={() => navigate('/warehouse-receipts?status=pending')}
        >
          <div className="stat-label">Pending Receipts</div>
          <div className="stat-value">{stats.pending_receipts}</div>
        </div>

        <div 
          className="card stat-card"
          onClick={() => navigate('/purchase-requests?priority=critical')}
        >
          <div className="stat-label">Critical Alerts</div>
          <div className="stat-value">{stats.critical_alerts}</div>
        </div>

        <div className="card stat-card">
          <div className="stat-label">Total Purchase Value</div>
          <div className="stat-value">${stats.total_purchase_value.toLocaleString()}</div>
        </div>

        <div className="card stat-card">
          <div className="stat-label">Avg Approval Time (Hours)</div>
          <div className="stat-value">{stats.avg_approval_time_hours.toFixed(1)}</div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;