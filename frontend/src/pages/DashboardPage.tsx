import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner" /></div>;
  if (error) return <div className="card"><p style={{ color: 'var(--danger)' }}>{error}</p></div>;
  if (!summary) return null;
  const coverageColor = summary.average_test_coverage >= 80 ? 'green' : summary.average_test_coverage >= 60 ? 'yellow' : 'red';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="card-grid">
        <div className="card stat-card" onClick={() => navigate('/components')}>
          <div className="stat-label">Total Components</div>
          <div className="stat-value">{summary.total_components}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=verified')}>
          <div className="stat-label">Verified</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>{summary.components_by_status.verified}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/components?status=in_progress')}>
          <div className="stat-label">In Progress</div>
          <div className="stat-value" style={{ color: 'var(--info)' }}>{summary.components_by_status.in_progress}</div>
        </div>
        <div className="card stat-card" onClick={() => navigate('/feature-flags?is_enabled=true')}>
          <div className="stat-label">Active Flags</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>{summary.active_feature_flags}</div>
        </div>
      </div>
      <div className="card-grid">
        <div className="card">
          <div className="stat-label">Status Breakdown</div>
          <div style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-pending">Pending</span>
              <span>{summary.components_by_status.pending}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-in_progress">In Progress</span>
              <span>{summary.components_by_status.in_progress}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-migrated">Migrated</span>
              <span>{summary.components_by_status.migrated}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-verified">Verified</span>
              <span>{summary.components_by_status.verified}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-rolled_back">Rolled Back</span>
              <span>{summary.components_by_status.rolled_back}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Wave Distribution</div>
          <div style={{ marginTop: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="wave-badge wave-1">Wave 1</span>
              <span>{summary.components_by_wave.wave_1}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="wave-badge wave-2">Wave 2</span>
              <span>{summary.components_by_wave.wave_2}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="wave-badge wave-3">Wave 3</span>
              <span>{summary.components_by_wave.wave_3}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="wave-badge wave-4">Wave 4</span>
              <span>{summary.components_by_wave.wave_4}</span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="stat-label">Quality Metrics</div>
          <div style={{ marginTop: '1rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span>Test Coverage</span>
                <span>{summary.average_test_coverage.toFixed(1)}%</span>
              </div>
              <div className="progress-bar">
                <div className={`progress-fill progress-${coverageColor}`} style={{ width: `${summary.average_test_coverage}%` }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                <span>Quality Gate Pass</span>
                <span>{summary.quality_gate_pass_rate.toFixed(1)}%</span>
              </div>
              <div className="progress-bar">
                <div className={`progress-fill progress-${summary.quality_gate_pass_rate >= 80 ? 'green' : summary.quality_gate_pass_rate >= 60 ? 'yellow' : 'red'}`} style={{ width: `${summary.quality_gate_pass_rate}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}