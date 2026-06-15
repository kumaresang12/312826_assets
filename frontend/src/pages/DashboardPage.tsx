import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_migration_velocity } from '../api-client';
import type { DashboardSummaryResponse, VelocityResponse } from '../types';

function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [velocity, setVelocity] = useState<VelocityResponse | null>(null);
  const [period, setPeriod] = useState<'week' | 'month' | 'quarter'>('month');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [s, v] = await Promise.all([get_dashboard_summary(), get_migration_velocity({ period })]);
        setSummary(s);
        setVelocity(v);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--color-error)' }}>Error: {error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Migration Dashboard</h1>
          <p className="page-subtitle">Track your Angular to React migration progress</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components?status=migrated')}>
          <div className="stat-icon blue">🧩</div>
          <div className="stat-value">{summary?.migrated_components ?? 0}/{summary?.total_components ?? 0}</div>
          <div className="stat-label">Components Migrated</div>
          <div className="progress-bar" style={{ marginTop: 12 }}>
            <div className="progress-bar-fill green" style={{ width: `${summary?.migration_progress_percent ?? 0}%` }} />
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-icon purple">🌊</div>
          <div className="stat-value">{summary?.current_wave || 'N/A'}</div>
          <div className="stat-label">Current Wave</div>
          <div className="stat-change positive">
            {summary?.days_until_wave_end ?? 0} days remaining
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/applications')}>
          <div className="stat-icon cyan">📱</div>
          <div className="stat-value">{summary?.total_applications ?? 0}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=blocked')}>
          <div className="stat-icon red">⚠️</div>
          <div className="stat-value">{summary?.blocking_issues ?? 0}</div>
          <div className="stat-label">Blocking Issues</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/testing')}>
          <div className="stat-icon green">🧪</div>
          <div className="stat-value">{summary?.test_coverage_percent?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Test Coverage</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/training')}>
          <div className="stat-icon yellow">📚</div>
          <div className="stat-value">{summary?.team_training_progress_percent?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Team Training Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/feature-flags')}>
          <div className="stat-icon purple">🚩</div>
          <div className="stat-value">{summary?.active_feature_flags ?? 0}</div>
          <div className="stat-label">Active Feature Flags</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">💻</div>
          <div className="stat-value">{((summary?.lines_of_code_migrated ?? 0) / 1000).toFixed(0)}k</div>
          <div className="stat-label">Lines of Code Migrated</div>
          <div className="stat-change positive">
            of {((summary?.total_lines_of_code ?? 0) / 1000).toFixed(0)}k total
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 32 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Migration Velocity</h3>
            <p className="card-subtitle">Components and code migrated over time</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {(['week', 'month', 'quarter'] as const).map((p) => (
              <button
                key={p}
                className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPeriod(p)}
              >
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          {velocity?.data_points?.map((dp, i) => (
            <div key={i} style={{ flex: 1, minWidth: 120, textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginBottom: 8 }}>{dp.date}</div>
              <div style={{ height: 100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 4 }}>
                <div
                  style={{
                    width: 24,
                    background: 'var(--color-accent)',
                    borderRadius: 4,
                    height: `${Math.min((dp.components_migrated ?? 0) * 10, 100)}%`,
                  }}
                  title={`${dp.components_migrated} components`}
                />
                <div
                  style={{
                    width: 24,
                    background: 'var(--color-purple)',
                    borderRadius: 4,
                    height: `${Math.min((dp.lines_of_code_migrated ?? 0) / 100, 100)}%`,
                  }}
                  title={`${dp.lines_of_code_migrated} LOC`}
                />
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 24, justifyContent: 'center', marginTop: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 12, height: 12, background: 'var(--color-accent)', borderRadius: 2 }} />
            <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Components</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 12, height: 12, background: 'var(--color-purple)', borderRadius: 2 }} />
            <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Lines of Code</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DashboardPage;