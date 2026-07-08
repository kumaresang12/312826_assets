import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="card stat-card" onClick={() => navigate('/services')}>
          <div className="stat-value">{stats.total_services}</div>
          <div className="stat-label">Total Services</div>
        </div>
        
        <div className="card stat-card" onClick={() => navigate('/services?status=testing')}>
          <div className="stat-value">{stats.services_in_migration}</div>
          <div className="stat-label">Services in Migration</div>
        </div>
        
        <div className="card stat-card" onClick={() => navigate('/parallel-runs?status=running')}>
          <div className="stat-value">{stats.active_parallel_runs}</div>
          <div className="stat-label">Active Parallel Runs</div>
        </div>
        
        <div className="card stat-card" onClick={() => navigate('/compliance?status=pending')}>
          <div className="stat-value">{stats.pending_compliance_checks}</div>
          <div className="stat-label">Pending Compliance Checks</div>
        </div>
        
        <div className="card stat-card">
          <div className="stat-value">{(stats.migration_completion_rate * 100).toFixed(1)}%</div>
          <div className="stat-label">Migration Completion Rate</div>
        </div>
        
        <div className="card stat-card">
          <div className="stat-value">{(stats.avg_test_coverage * 100).toFixed(1)}%</div>
          <div className="stat-label">Average Test Coverage</div>
        </div>
      </div>
    </div>
  );
}