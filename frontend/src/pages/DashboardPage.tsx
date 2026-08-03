import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_waves } from '../api-client';
import type { DashboardSummary, WaveResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryData, wavesData] = await Promise.all([get_dashboard_summary(), list_waves()]);
      setSummary(summaryData);
      setWaves(wavesData);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getStatusPillClass = (status: string) => {
    switch (status) {
      case 'planned': return 'pill pill-gray';
      case 'in_progress': return 'pill pill-blue';
      case 'completed': return 'pill pill-green';
      case 'blocked': return 'pill pill-red';
      default: return 'pill pill-gray';
    }
  };

  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ padding: '2rem', color: 'var(--color-danger)' }}>Error: {error}</div>;
  if (!summary) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stat-grid">
        <div className="card stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Total Waves</div>
          <div className="stat-value">{summary.total_waves}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">Completed Waves</div>
          <div className="stat-value" style={{ color: 'var(--color-success)' }}>{summary.completed_waves}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--color-primary)' }}>{summary.in_progress_waves}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{summary.open_defects}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/defects?severity=P0')}>
          <div className="stat-label">P0 Defects</div>
          <div className="stat-value" style={{ color: 'var(--color-danger)' }}>{summary.p0_defects}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/defects?severity=P1')}>
          <div className="stat-label">P1 Defects</div>
          <div className="stat-value" style={{ color: 'var(--color-warning)' }}>{summary.p1_defects}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Unit Coverage</div>
          <div className="stat-value">{summary.current_unit_coverage?.toFixed(1) ?? 0}%</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">E2E Coverage</div>
          <div className="stat-value">{summary.current_e2e_coverage?.toFixed(1) ?? 0}%</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600 }}>Overall Progress</h2>
          <span style={{ fontWeight: 600 }}>{summary.overall_progress?.toFixed(1) ?? 0}%</span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${summary.overall_progress ?? 0}%` }}></div>
        </div>
      </div>
      <h2 className="section-title">Wave Progress</h2>
      <div className="card">
        {waves.length === 0 ? (
          <div className="empty-state">No waves found.</div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Wave</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Progress</th>
                  <th>Defects</th>
                </tr>
              </thead>
              <tbody>
                {waves.map((wave) => (
                  <tr key={wave.id} onClick={() => navigate(`/waves/${wave.id}`)} style={{ cursor: 'pointer' }}>
                    <td>#{wave.wave_number}</td>
                    <td>{wave.name}</td>
                    <td><span className={getStatusPillClass(wave.status)}>{wave.status.replace('_', ' ')}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div className="progress-bar" style={{ width: '80px' }}>
                          <div className="progress-fill" style={{ width: `${wave.progress_percentage}%` }}></div>
                        </div>
                        <span style={{ fontSize: '0.75rem' }}>{wave.progress_percentage}%</span>
                      </div>
                    </td>
                    <td>{wave.defect_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}