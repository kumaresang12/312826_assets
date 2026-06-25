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

  if (loading) {
    return <div className="loading"><span className="spinner"></span>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  if (!stats) return null;

  const progressPercent = stats.total_components > 0 
    ? Math.round(((stats.migrated_components + stats.verified_components) / stats.total_components) * 100)
    : 0;

  const getCoverageClass = (val: number) => val >= 80 ? 'green' : val >= 50 ? 'yellow' : 'red';

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card primary" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{stats.total_components}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-label">Migrated</div>
          <div className="stat-value">{stats.migrated_components}</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-label">Verified</div>
          <div className="stat-value">{stats.verified_components}</div>
        </div>
        <div className="stat-card warning" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value">{stats.in_progress_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value">{stats.pending_components}</div>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">Overall Progress</div>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <div className="progress-bar" style={{ flex: 1, height: '12px' }}>
              <div 
                className={`progress-fill ${getCoverageClass(progressPercent)}`}
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
            <span style={{ fontWeight: 600 }}>{progressPercent}%</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
            <div>
              <div className="stat-label">Average Test Coverage</div>
              <div className="coverage-display">
                <div className="coverage-bar">
                  <div className="progress-bar">
                    <div 
                      className={`progress-fill ${getCoverageClass(stats.average_coverage)}`}
                      style={{ width: `${stats.average_coverage}%` }}
                    ></div>
                  </div>
                </div>
                <span className="coverage-text">{stats.average_coverage.toFixed(1)}%</span>
              </div>
            </div>
            <div>
              <div className="stat-label">Average Visual Parity</div>
              <div className="coverage-display">
                <div className="coverage-bar">
                  <div className="progress-bar">
                    <div 
                      className={`progress-fill ${stats.average_visual_parity >= 98 ? 'green' : 'red'}`}
                      style={{ width: `${stats.average_visual_parity}%` }}
                    ></div>
                  </div>
                </div>
                <span className="coverage-text">{stats.average_visual_parity.toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card waves-table">
        <div className="card-header">Wave Progress</div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Wave</th>
              <th>Name</th>
              <th>Status</th>
              <th>Progress</th>
              <th>Migrated / Total</th>
            </tr>
          </thead>
          <tbody>
            {stats.waves_summary.map(wave => (
              <tr 
                key={wave.wave_number} 
                className="wave-row"
                onClick={() => navigate(`/components?wave=${wave.wave_number}`)}
              >
                <td>Wave {wave.wave_number}</td>
                <td>{wave.name}</td>
                <td><span className={`pill pill-${wave.status}`}>{wave.status}</span></td>
                <td>
                  <div className="coverage-display">
                    <div className="coverage-bar">
                      <div className="progress-bar">
                        <div 
                          className={`progress-fill ${getCoverageClass(wave.progress_percent)}`}
                          style={{ width: `${wave.progress_percent}%` }}
                        ></div>
                      </div>
                    </div>
                    <span className="coverage-text">{wave.progress_percent.toFixed(0)}%</span>
                  </div>
                </td>
                <td>{wave.migrated} / {wave.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}