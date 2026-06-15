import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_waves } from '../api-client';
import type { DashboardSummaryResponse, WaveResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryData, wavesData] = await Promise.all([get_dashboard_summary(), list_waves()]);
      setSummary(summaryData);
      setWaves(wavesData.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  const currentWave = waves.find(w => w.wave_number === summary?.current_wave);
  const getProgressColor = (pct: number) => pct >= 80 ? 'green' : pct >= 50 ? 'yellow' : 'red';
  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="stat-card">
              <div className="loading-skeleton" style={{ height: 120 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (error) return <div className="empty-state"><div className="empty-title">Error loading dashboard</div><p className="empty-text">{error}</p></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Migration Dashboard</h1>
          <p className="page-subtitle">Angular to React migration progress overview</p>
        </div>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/waves')}>
          <div className="stat-header">
            <div className="stat-icon blue">🌊</div>
            <span className="stat-trend up">Wave {summary?.current_wave || 1}/6</span>
          </div>
          <div className="stat-value">{summary?.migration_percent?.toFixed(1) || 0}%</div>
          <div className="stat-label">Overall Progress</div>
          <div className="stat-progress">
            <div className="progress-bar">
              <div className="progress-fill gradient" style={{ width: `${summary?.migration_percent || 0}%` }} />
            </div>
          </div>
        </div>
        <div className="stat-card" onClick={() => currentWave && navigate(`/waves`)}>
          <div className="stat-header">
            <div className="stat-icon purple">📦</div>
          </div>
          <div className="stat-value">{summary?.migrated_components || 0}/{summary?.total_components || 0}</div>
          <div className="stat-label">Components Migrated</div>
          <div className="stat-progress">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${summary?.current_wave_progress || 0}%`, background: 'var(--purple)' }} />
            </div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?status=open')}>
          <div className="stat-header">
            <div className="stat-icon yellow">🐛</div>
          </div>
          <div className="stat-value">{summary?.open_defects || 0}</div>
          <div className="stat-label">Open Defects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/defects?severity=critical')}>
          <div className="stat-header">
            <div className="stat-icon red">🔴</div>
          </div>
          <div className="stat-value">{summary?.critical_defects || 0}</div>
          <div className="stat-label">Critical Defects</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/escalations?status=open')}>
          <div className="stat-header">
            <div className="stat-icon red">🚨</div>
          </div>
          <div className="stat-value">{summary?.active_escalations || 0}</div>
          <div className="stat-label">Active Escalations</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/performance')}>
          <div className="stat-header">
            <div className="stat-icon green">📦</div>
          </div>
          <div className="stat-value">{summary?.bundle_size_kb?.toFixed(0) || 0}KB</div>
          <div className="stat-label">Bundle Size (Target: {summary?.bundle_size_target_kb?.toFixed(0) || 0}KB)</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/test-results')}>
          <div className="stat-header">
            <div className="stat-icon green">🧪</div>
          </div>
          <div className="stat-value">{summary?.test_pass_rate?.toFixed(1) || 0}%</div>
          <div className="stat-label">Test Pass Rate</div>
          <div className="stat-progress">
            <div className="progress-bar">
              <div className={`progress-fill ${getProgressColor(summary?.test_pass_rate || 0)}`} style={{ width: `${summary?.test_pass_rate || 0}%` }} />
            </div>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/budget')}>
          <div className="stat-header">
            <div className="stat-icon blue">💰</div>
          </div>
          <div className="stat-value">${((summary?.budget_utilized || 0) / 1000).toFixed(0)}K</div>
          <div className="stat-label">Budget Used of ${((summary?.budget_total || 0) / 1000).toFixed(0)}K</div>
          <div className="stat-progress">
            <div className="progress-bar">
              <div className={`progress-fill ${getProgressColor(100 - ((summary?.budget_utilized || 0) / (summary?.budget_total || 1)) * 100)}`} style={{ width: `${((summary?.budget_utilized || 0) / (summary?.budget_total || 1)) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginTop: 32 }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Wave Progress</h3>
            <button className="btn btn-sm btn-secondary" onClick={() => navigate('/waves')}>View All</button>
          </div>
          <div className="card-body">
            {waves.slice(0, 6).map(wave => (
              <div key={wave.id} style={{ marginBottom: 16, cursor: 'pointer' }} onClick={() => navigate('/waves')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 500 }}>Wave {wave.wave_number}: {wave.name}</span>
                  <span className={`pill ${wave.status === 'completed' ? 'green' : wave.status === 'in_progress' ? 'blue' : wave.status === 'blocked' ? 'red' : 'gray'}`}>{wave.status.replace('_', ' ')}</span>
                </div>
                <div className="progress-bar">
                  <div className={`progress-fill ${getProgressColor(wave.progress_percent)}`} style={{ width: `${wave.progress_percent}%` }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span>{wave.migrated_component_count}/{wave.target_component_count} components</span>
                  <span>{wave.progress_percent.toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Key Metrics</h3>
          </div>
          <div className="card-body">
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>FCP</span>
                <span style={{ fontWeight: 500 }}>{summary?.fcp_seconds?.toFixed(2) || 0}s / {summary?.fcp_target_seconds?.toFixed(2) || 0}s</span>
              </div>
              <div className="progress-bar"><div className={`progress-fill ${(summary?.fcp_seconds || 0) <= (summary?.fcp_target_seconds || 1) ? 'green' : 'red'}`} style={{ width: `${Math.min(((summary?.fcp_target_seconds || 1) / (summary?.fcp_seconds || 1)) * 100, 100)}%` }} /></div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>TTI</span>
                <span style={{ fontWeight: 500 }}>{summary?.tti_seconds?.toFixed(2) || 0}s / {summary?.tti_target_seconds?.toFixed(2) || 0}s</span>
              </div>
              <div className="progress-bar"><div className={`progress-fill ${(summary?.tti_seconds || 0) <= (summary?.tti_target_seconds || 1) ? 'green' : 'red'}`} style={{ width: `${Math.min(((summary?.tti_target_seconds || 1) / (summary?.tti_seconds || 1)) * 100, 100)}%` }} /></div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Team React Proficiency</span>
                <span style={{ fontWeight: 500 }}>{summary?.team_react_proficiency?.toFixed(1) || 0}/5</span>
              </div>
              <div className="progress-bar"><div className="progress-fill blue" style={{ width: `${((summary?.team_react_proficiency || 0) / 5) * 100}%` }} /></div>
            </div>
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Technical Debt Score</span>
                <span style={{ fontWeight: 500 }}>{summary?.technical_debt_score?.toFixed(0) || 0}</span>
              </div>
            </div>
            <div style={{ padding: 16, background: 'var(--bg-tertiary)', borderRadius: 8, textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: (summary?.days_remaining || 0) < 30 ? 'var(--error)' : 'var(--success)' }}>{summary?.days_remaining || 0}</div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Days Remaining</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}