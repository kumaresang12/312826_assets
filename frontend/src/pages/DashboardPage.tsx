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
      } catch (e) { setError((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, []);
  const getProgressColor = (p: number) => {
    if (p <= 25) return 'red';
    if (p <= 50) return 'orange';
    if (p <= 75) return 'yellow';
    return 'green';
  };
  const phaseLabels: Record<string, string> = {
    phase_1: 'Phase 1: Foundation',
    phase_2: 'Phase 2: Core Modules',
    phase_3: 'Phase 3: Advanced',
    phase_4: 'Phase 4: Stabilization',
  };
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/modules')}>
          <div className="stat-label">Total Modules</div>
          <div className="stat-value">{stats.total_modules}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/modules')}>
          <div className="stat-label">Modules Completed</div>
          <div className="stat-value">{stats.modules_completed}</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/modules')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.modules_in_progress}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-label">Open Issues</div>
          <div className="stat-value">{stats.open_issues}</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/issues?severity=critical')}>
          <div className="stat-label">Critical Issues</div>
          <div className="stat-value">{stats.critical_issues}</div>
        </div>
        <div className="stat-card primary" onClick={() => navigate('/team')}>
          <div className="stat-label">Team Size</div>
          <div className="stat-value">{stats.team_size}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 600 }}>Overall Progress: {stats.overall_progress}%</h2>
        <div className="progress-bar" style={{ height: '1rem', marginBottom: '2rem' }}>
          <div className={`progress-fill ${getProgressColor(stats.overall_progress)}`} style={{ width: `${stats.overall_progress}%` }}></div>
        </div>
        <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Phase Progress</h3>
        {(['phase_1', 'phase_2', 'phase_3', 'phase_4'] as const).map((phase) => {
          const key = `${phase}_progress` as keyof DashboardStats;
          const progress = stats[key] as number;
          return (
            <div key={phase} className="phase-section">
              <div className="phase-progress">
                <span style={{ minWidth: '180px', fontSize: '0.875rem' }}>{phaseLabels[phase]}</span>
                <div className="progress-bar"><div className={`progress-fill ${getProgressColor(progress)}`} style={{ width: `${progress}%` }}></div></div>
                <span>{progress}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}