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
    try {
      const data = await get_dashboard_stats();
      setStats(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="refresh-btn" onClick={loadStats} title="Refresh">🔄</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value primary">{stats.total_components}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">Migration Progress</div>
          <div className="stat-value success">{stats.migration_progress_percent.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-suites')}>
          <div className="stat-label">Test Suites</div>
          <div className="stat-value">{stats.total_test_suites}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Coverage</div>
          <div className="stat-value">{stats.average_coverage.toFixed(1)}%</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-label">Open Defects</div>
          <div className="stat-value danger">{stats.open_defects}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?priority=p1')}>
          <div className="stat-label">P1/P2 Defects</div>
          <div className="stat-value warning">{stats.defects_by_priority.p1 + stats.defects_by_priority.p2}</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Components by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Pending</span><span className="pill pill-gray">{stats.components_by_status.pending}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>In Progress</span><span className="pill pill-blue">{stats.components_by_status.in_progress}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Migrated</span><span className="pill pill-amber">{stats.components_by_status.migrated}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Verified</span><span className="pill pill-green">{stats.components_by_status.verified}</span></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Components by Wave</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Wave 1</span><span className="badge badge-blue">{stats.components_by_wave.wave_1}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Wave 2</span><span className="badge badge-purple">{stats.components_by_wave.wave_2}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Wave 3</span><span className="badge badge-indigo">{stats.components_by_wave.wave_3}</span></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Tests by Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Pending</span><span className="pill pill-gray">{stats.tests_by_status.pending}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Passing</span><span className="pill pill-green">{stats.tests_by_status.passing}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Failing</span><span className="pill pill-red">{stats.tests_by_status.failing}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Skipped</span><span className="pill pill-amber">{stats.tests_by_status.skipped}</span></div>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 600 }}>Defects by Priority</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>P1 (Critical)</span><span className="pill pill-red">{stats.defects_by_priority.p1}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>P2 (High)</span><span className="pill pill-orange">{stats.defects_by_priority.p2}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>P3 (Medium)</span><span className="pill pill-amber">{stats.defects_by_priority.p3}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>P4 (Low)</span><span className="pill pill-gray">{stats.defects_by_priority.p4}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}