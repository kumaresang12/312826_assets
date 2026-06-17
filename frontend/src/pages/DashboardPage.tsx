import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_wave_progress } from '../api-client';
import type { DashboardSummary, WaveProgress } from '../types';
import { WAVE_LABELS } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [waveProgress, setWaveProgress] = useState<WaveProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, w] = await Promise.all([get_dashboard_summary(), get_wave_progress()]);
      setSummary(s);
      setWaveProgress(w);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          Refresh
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-value">{summary.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card success" onClick={() => navigate('/applications?status=completed')}>
          <div className="stat-value">{summary.completed_applications}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card info" onClick={() => navigate('/applications?status=in_progress')}>
          <div className="stat-value">{summary.in_progress_applications}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/applications?status=blocked')}>
          <div className="stat-value">{summary.blocked_applications}</div>
          <div className="stat-label">Blocked</div>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{summary.total_tasks}</div>
          <div className="stat-label">Total Tasks</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{summary.completed_tasks}</div>
          <div className="stat-label">Completed Tasks</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/tasks?status=pending')}>
          <div className="stat-value">{summary.overdue_tasks}</div>
          <div className="stat-label">Overdue Tasks</div>
        </div>
        <div className="stat-card info">
          <div className="stat-value">{summary.overall_progress_percentage.toFixed(1)}%</div>
          <div className="stat-label">Overall Progress</div>
        </div>
      </div>
      <div className="card wave-table">
        <h2 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>Wave Progress</h2>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Wave</th>
                <th>Applications</th>
                <th>Completed</th>
                <th>Progress</th>
              </tr>
            </thead>
            <tbody>
              {waveProgress.map(wp => (
                <tr key={wp.wave} className="wave-row" onClick={() => navigate(`/applications?wave=${wp.wave}`)}>
                  <td style={{ fontWeight: '500' }}>{WAVE_LABELS[wp.wave] || wp.wave_label}</td>
                  <td>{wp.total_applications}</td>
                  <td>{wp.completed_applications}</td>
                  <td style={{ width: '200px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div className="progress-bar" style={{ flex: 1 }}>
                        <div className="progress-fill" style={{ width: `${wp.progress_percentage}%` }}></div>
                      </div>
                      <span style={{ fontSize: '13px', color: 'var(--text-muted)', minWidth: '45px' }}>
                        {wp.progress_percentage.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}