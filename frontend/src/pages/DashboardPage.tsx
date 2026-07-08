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

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error loading dashboard: {error}</div>;
  if (!stats) return null;

  const packageCompletionRate = stats.total_packages > 0 
    ? Math.round((stats.completed_packages / stats.total_packages) * 100) 
    : 0;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadStats}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/packages')}>
          <span className="stat-number">{stats.total_packages}</span>
          <span className="stat-label">Total Packages</span>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/packages?status=completed')}>
          <span className="stat-number">{stats.completed_packages}</span>
          <span className="stat-label">Completed Packages</span>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/test-files')}>
          <span className="stat-number">{stats.total_test_files}</span>
          <span className="stat-label">Total Test Files</span>
        </div>
        
        <div className="stat-card" onClick={() => navigate('/test-files?status=ts')}>
          <span className="stat-number">{stats.migrated_files}</span>
          <span className="stat-label">Migrated Files</span>
        </div>
        
        <div className="stat-card">
          <span className="stat-number">{Math.round(stats.success_rate)}%</span>
          <span className="stat-label">Success Rate</span>
        </div>
        
        <div className="stat-card">
          <span className="stat-number">{packageCompletionRate}%</span>
          <span className="stat-label">Package Completion</span>
        </div>
      </div>

      {stats.by_status && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Package Status Breakdown</h2>
          </div>
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/packages?status=pending')}>
              <span className="stat-number">{stats.by_status.pending || 0}</span>
              <span className="stat-label">Pending</span>
            </div>
            
            <div className="stat-card" onClick={() => navigate('/packages?status=in_progress')}>
              <span className="stat-number">{stats.by_status.in_progress || 0}</span>
              <span className="stat-label">In Progress</span>
            </div>
            
            <div className="stat-card" onClick={() => navigate('/packages?status=completed')}>
              <span className="stat-number">{stats.by_status.completed || 0}</span>
              <span className="stat-label">Completed</span>
            </div>
            
            <div className="stat-card" onClick={() => navigate('/packages?status=failed')}>
              <span className="stat-number">{stats.by_status.failed || 0}</span>
              <span className="stat-label">Failed</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}