import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div>
        <div className="topbar">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="topbar">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="error">Error: {error}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/customers')}>
          <div className="stat-value">{stats?.total_customers || 0}</div>
          <div className="stat-label">Total Customers</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/applications?status=submitted')}>
          <div className="stat-value">{stats?.pending_applications || 0}</div>
          <div className="stat-label">Pending Applications</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/loans?status=active')}>
          <div className="stat-value">{stats?.active_loans || 0}</div>
          <div className="stat-label">Active Loans</div>
        </div>

        <div className="stat-card" onClick={() => navigate('/loans?status=overdue')}>
          <div className="stat-value">{formatCurrency(stats?.overdue_amount || 0)}</div>
          <div className="stat-label">Overdue Amount</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{formatCurrency(stats?.total_disbursed || 0)}</div>
          <div className="stat-label">Total Disbursed</div>
        </div>

        <div className="stat-card">
          <div className="stat-value">{(stats?.collection_rate || 0).toFixed(1)}%</div>
          <div className="stat-label">Collection Rate</div>
        </div>
      </div>
    </div>
  );
}