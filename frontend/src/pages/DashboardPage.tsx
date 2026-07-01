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
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Migration Dashboard</h1></div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/subsystems')}>
          <div className="stat-value">{stats.total_subsystems}</div>
          <div className="stat-label">Total Subsystems</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/subsystems?status=completed')}>
          <div className="stat-value">{stats.completed_subsystems}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/subsystems?status=in_progress')}>
          <div className="stat-value">{stats.in_progress_subsystems}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/subsystems?status=blocked')}>
          <div className="stat-value">{stats.blocked_subsystems}</div>
          <div className="stat-label">Blocked</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.overall_progress_percent?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Overall Progress</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className="progress-fill" style={{ width: `${stats.overall_progress_percent ?? 0}%` }} />
          </div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/test-suites?status=passing')}>
          <div className="stat-value">{stats.passing_test_suites}</div>
          <div className="stat-label">Passing Tests</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/test-suites?status=failing')}>
          <div className="stat-value">{stats.failing_test_suites}</div>
          <div className="stat-label">Failing Tests</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.average_coverage_percent?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Avg Coverage</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total_test_suites}</div>
          <div className="stat-label">Total Test Suites</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.active_build_configs}</div>
          <div className="stat-label">Active Build Configs</div>
        </div>
      </div>
      {stats.layers_summary && stats.layers_summary.length > 0 && (
        <div className="card layer-table">
          <div className="card-body">
            <h3 style={{ marginBottom: '1rem' }}>Layer Summary</h3>
            <table>
              <thead><tr><th>Layer</th><th>Total</th><th>Completed</th><th>Progress</th></tr></thead>
              <tbody>
                {stats.layers_summary.map(layer => (
                  <tr key={layer.layer} className="layer-row" onClick={() => navigate(`/subsystems?layer=${layer.layer}`)}>
                    <td style={{ textTransform: 'uppercase' }}>{layer.layer}</td>
                    <td>{layer.total}</td>
                    <td>{layer.completed}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar" style={{ width: '100px' }}>
                          <div className="progress-fill success" style={{ width: `${layer.progress_percent ?? 0}%` }} />
                        </div>
                        <span>{(layer.progress_percent ?? 0).toFixed(1)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}