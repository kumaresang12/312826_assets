import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats, get_migration_progress } from '../api-client';
import type { DashboardStatsResponse, CategoryProgress } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [progress, setProgress] = useState<CategoryProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, p] = await Promise.all([get_dashboard_stats(), get_migration_progress()]);
      setStats(s);
      setProgress(p.categories);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="empty-state"><div className="empty-title">Error</div><div className="empty-text">{error}</div></div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Migration Dashboard</h1>
          <p className="page-subtitle">Track your Playwright to Selenium migration progress</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/playwright-tests')}>
          <div className="stat-icon blue">🎭</div>
          <div className="stat-value">{stats.total_playwright_tests}</div>
          <div className="stat-label">Playwright Tests</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/selenium-tests')}>
          <div className="stat-icon green">🔬</div>
          <div className="stat-value">{stats.total_selenium_tests}</div>
          <div className="stat-label">Selenium Tests</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/playwright-tests?migration_status=pending')}>
          <div className="stat-icon yellow">⏳</div>
          <div className="stat-value">{stats.tests_pending}</div>
          <div className="stat-label">Tests Pending</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-icon red">🐛</div>
          <div className="stat-value">{stats.open_defects_count}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/parity')}>
          <div className="stat-icon purple">⚖️</div>
          <div className="stat-value">{stats.latest_parity_percentage?.toFixed(1) ?? 'N/A'}%</div>
          <div className="stat-label">Parity Rate</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/page-objects')}>
          <div className="stat-icon blue">📦</div>
          <div className="stat-value">{stats.page_objects_count}</div>
          <div className="stat-label">Page Objects</div>
        </div>
      </div>
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <div className="stat-card">
          <div className="stat-value">{stats.migration_percentage.toFixed(1)}%</div>
          <div className="stat-label">Migration Progress</div>
          <div className="progress-bar" style={{ marginTop: 12 }}>
            <div className="progress-fill" style={{ width: `${stats.migration_percentage}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.tests_validated}</div>
          <div className="stat-label">Validated Tests</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?priority=P0')}>
          <div className="stat-value" style={{ color: 'var(--accent-red)' }}>{stats.p0_defects_count}</div>
          <div className="stat-label">P0 Defects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-value">{stats.team_members_trained}/{stats.team_members_total}</div>
          <div className="stat-label">Team Trained</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Migration Progress by Category</h3>
        </div>
        {progress.map(cat => (
          <div key={cat.category} className="category-progress-item" onClick={() => navigate(`/playwright-tests?category=${cat.category}`)}>
            <div className="category-name">{cat.category.replace('_', ' ')}</div>
            <div className="category-bar">
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${cat.progress_percentage}%` }} />
              </div>
            </div>
            <div className="category-stats">{cat.migrated_tests}/{cat.total_tests} ({cat.progress_percentage.toFixed(0)}%)</div>
          </div>
        ))}
      </div>
    </div>
  );
}