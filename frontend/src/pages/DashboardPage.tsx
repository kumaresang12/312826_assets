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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state">Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/students')}>
          <div className="stat-label">Total Students</div>
          <div className="stat-value">{stats.total_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=active')}>
          <div className="stat-label">Active Students</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.active_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/students?status=pending')}>
          <div className="stat-label">Pending Students</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.pending_students}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents')}>
          <div className="stat-label">Total Documents</div>
          <div className="stat-value">{stats.total_documents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?verification_status=pending')}>
          <div className="stat-label">Pending Documents</div>
          <div className="stat-value" style={{ color: 'var(--warning)' }}>{stats.pending_documents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?verification_status=verified')}>
          <div className="stat-label">Verified Documents</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.verified_documents}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/documents?verification_status=rejected')}>
          <div className="stat-label">Rejected Documents</div>
          <div className="stat-value" style={{ color: 'var(--danger)' }}>{stats.rejected_documents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Profile Completion</div>
          <div className="stat-value">{stats.average_profile_completion.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.average_profile_completion}%` }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}