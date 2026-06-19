import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats();
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadStats();
  }, []);
  if (loading) {
    return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  }
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/workloads')}>
          <div className="stat-label">Total Workloads</div>
          <div className="stat-value">{stats.total_workloads}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/validations?status=passed')}>
          <div className="stat-label">Validations Passed</div>
          <div className="stat-value success">{stats.validations_passed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/validations?status=failed')}>
          <div className="stat-label">Validations Failed</div>
          <div className="stat-value danger">{stats.validations_failed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/configurations')}>
          <div className="stat-label">Configurations</div>
          <div className="stat-value">{stats.total_configurations}</div>
        </div>
      </div>
      <h2 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Workloads by Status</h2>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/workloads?status=pending')}>
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--gray)' }}>{stats.workloads_by_status.pending}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workloads?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value info">{stats.workloads_by_status.in_progress}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workloads?status=validating')}>
          <div className="stat-label">Validating</div>
          <div className="stat-value warning">{stats.workloads_by_status.validating}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workloads?status=completed')}>
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.workloads_by_status.completed}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workloads?status=failed')}>
          <div className="stat-label">Failed</div>
          <div className="stat-value danger">{stats.workloads_by_status.failed}</div>
        </div>
      </div>
      <h2 style={{ fontSize: '1.125rem', marginBottom: '1rem', marginTop: '1.5rem' }}>Workloads by Wave</h2>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/workloads?wave=wave_1')}>
          <div className="stat-label">Wave 1</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{stats.workloads_by_wave.wave_1}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workloads?wave=wave_2')}>
          <div className="stat-label">Wave 2</div>
          <div className="stat-value info">{stats.workloads_by_wave.wave_2}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workloads?wave=wave_3')}>
          <div className="stat-label">Wave 3</div>
          <div className="stat-value warning">{stats.workloads_by_wave.wave_3}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/workloads?wave=wave_4')}>
          <div className="stat-label">Wave 4</div>
          <div className="stat-value" style={{ color: 'var(--purple)' }}>{stats.workloads_by_wave.wave_4}</div>
        </div>
      </div>
    </div>
  );
}