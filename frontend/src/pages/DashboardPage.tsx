import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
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
  useEffect(() => { loadStats(); }, []);
  if (loading) {
    return (
      <div className="stats-grid">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="loading-skeleton" style={{ height: '140px', borderRadius: 'var(--radius-lg)' }} />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <div style={{ color: 'var(--error)', textAlign: 'center' }}>Error: {error}</div>
          <button className="btn btn-primary" onClick={loadStats} style={{ margin: '16px auto', display: 'block' }}>Retry</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Migration Dashboard</h1>
          <p className="page-subtitle">Track your Playwright to Selenium migration progress</p>
        </div>
        <button className="btn btn-secondary" onClick={loadStats}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/test-cases?migration_status=pending')}>
          <div className="stat-card-header">
            <div className="stat-icon blue">📝</div>
          </div>
          <div className="stat-value">{stats?.total_tests ?? 0}</div>
          <div className="stat-label">Total Tests</div>
          <div className="stat-change">{stats?.pending_tests ?? 0} pending migration</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-cases')}>
          <div className="stat-card-header">
            <div className="stat-icon green">✅</div>
          </div>
          <div className="stat-value">{stats?.migration_progress_percent?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Migration Progress</div>
          <div className="progress-bar" style={{ marginTop: '12px' }}>
            <div className="progress-fill" style={{ width: `${stats?.migration_progress_percent ?? 0}%` }} />
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/parity-validations')}>
          <div className="stat-card-header">
            <div className="stat-icon purple">⚖️</div>
          </div>
          <div className="stat-value">{stats?.parity_pass_rate?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Parity Pass Rate</div>
          <div className="stat-change">{stats?.validated_tests ?? 0} tests validated</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=p0&status=open')}>
          <div className="stat-card-header">
            <div className="stat-icon red">🔴</div>
          </div>
          <div className="stat-value">{stats?.open_defects_p0 ?? 0}</div>
          <div className="stat-label">P0 Defects</div>
          <div className="stat-change negative">Critical priority</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=p1&status=open')}>
          <div className="stat-card-header">
            <div className="stat-icon yellow">🟠</div>
          </div>
          <div className="stat-value">{stats?.open_defects_p1 ?? 0}</div>
          <div className="stat-label">P1 Defects</div>
          <div className="stat-change">High priority</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=p2&status=open')}>
          <div className="stat-card-header">
            <div className="stat-icon blue">🟡</div>
          </div>
          <div className="stat-value">{stats?.open_defects_p2 ?? 0}</div>
          <div className="stat-label">P2 Defects</div>
          <div className="stat-change">Medium priority</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/page-objects')}>
          <div className="stat-card-header">
            <div className="stat-icon purple">📦</div>
          </div>
          <div className="stat-value">{stats?.page_objects_implemented ?? 0}</div>
          <div className="stat-label">Page Objects</div>
          <div className="stat-change positive">{stats?.component_reuse_percent?.toFixed(1) ?? 0}% reuse rate</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-card-header">
            <div className="stat-icon green">👥</div>
          </div>
          <div className="stat-value">{stats?.team_intermediate_proficiency?.toFixed(0) ?? 0}%</div>
          <div className="stat-label">Team Proficiency</div>
          <div className="stat-change">{stats?.team_foundational_proficiency?.toFixed(0) ?? 0}% foundational</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Performance Metrics</h3>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-color)' }}>
              <span>Avg Execution Time Diff</span>
              <span style={{ fontWeight: 600 }}>{stats?.avg_execution_time_diff_percent?.toFixed(1) ?? 0}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-color)' }}>
              <span>Flakiness Rate</span>
              <span style={{ fontWeight: 600 }}>{stats?.flakiness_rate?.toFixed(1) ?? 0}%</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0' }}>
              <span>Migrated Tests</span>
              <span style={{ fontWeight: 600 }}>{stats?.migrated_tests ?? 0}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Quick Actions</h3>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button className="btn btn-primary" onClick={() => navigate('/test-cases')}>View Test Cases</button>
            <button className="btn btn-secondary" onClick={() => navigate('/defects')}>Review Defects</button>
            <button className="btn btn-secondary" onClick={() => navigate('/parity-validations')}>Check Parity</button>
          </div>
        </div>
      </div>
    </div>
  );
}