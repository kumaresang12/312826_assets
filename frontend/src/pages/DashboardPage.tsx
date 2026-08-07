import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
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
  if (error) return <div className="empty-state" style={{ color: 'var(--color-error)' }}>{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="stat-grid">
        <div className="stat-card" onClick={() => navigate('/admin/profiles')}>
          <div className="stat-value">{stats.total_profiles ?? 0}</div>
          <div className="stat-label">Total Profiles</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/admin/profiles?status=PENDING_REVIEW')}>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{stats.pending_review ?? 0}</div>
          <div className="stat-label">Pending Review</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/admin/profiles?status=APPROVED')}>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{stats.approved_today ?? 0}</div>
          <div className="stat-label">Approved Today</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/admin/profiles?status=REJECTED')}>
          <div className="stat-value" style={{ color: 'var(--color-error)' }}>{stats.rejected_today ?? 0}</div>
          <div className="stat-label">Rejected Today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.avg_review_time_hours !== null ? `${stats.avg_review_time_hours?.toFixed(1)}h` : 'N/A'}</div>
          <div className="stat-label">Avg Review Time</div>
        </div>
      </div>
    </div>
  );
}