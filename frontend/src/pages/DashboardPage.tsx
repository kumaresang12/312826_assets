import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary, QualityGateResponse } from '../types';
const GATE_TYPE_LABELS: Record<string, string> = {
  wave_readiness: 'Wave Readiness',
  dev_completion: 'Dev Completion',
  pre_cutover: 'Pre-Cutover',
  hypercare_closure: 'Hypercare Closure',
  handover: 'Handover',
};
const DECISION_PILL_CLASS: Record<string, string> = {
  go: 'pill-green',
  no_go: 'pill-red',
  pending: 'pill-gray',
};
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_summary();
      setSummary(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadSummary();
  }, []);
  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }
  if (error) {
    return <div className="card"><p style={{ color: 'var(--danger)' }}>Error: {error}</p></div>;
  }
  if (!summary) return null;
  const statusCards = [
    { key: 'not_started', label: 'Not Started', count: summary.applications_by_status.not_started, color: 'gray' },
    { key: 'in_progress', label: 'In Progress', count: summary.applications_by_status.in_progress, color: 'blue' },
    { key: 'dev_complete', label: 'Dev Complete', count: summary.applications_by_status.dev_complete, color: 'purple' },
    { key: 'cutover_ready', label: 'Cutover Ready', count: summary.applications_by_status.cutover_ready, color: 'orange' },
    { key: 'in_hypercare', label: 'In Hypercare', count: summary.applications_by_status.in_hypercare, color: 'yellow' },
    { key: 'completed', label: 'Completed', count: summary.applications_by_status.completed, color: 'green' },
  ];
  const waveCards = [
    { wave: 1, count: summary.applications_by_wave.wave_1 },
    { wave: 2, count: summary.applications_by_wave.wave_2 },
    { wave: 3, count: summary.applications_by_wave.wave_3 },
    { wave: 4, count: summary.applications_by_wave.wave_4 },
    { wave: 5, count: summary.applications_by_wave.wave_5 },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadSummary}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card accent">
          <div className="stat-value">{summary.total_applications}</div>
          <div className="stat-label">Total Applications</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{summary.benchmark_pass_rate?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Benchmark Pass Rate</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-value">{summary.avg_test_coverage?.toFixed(1) ?? 0}%</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Applications by Status</h2>
        <div className="stats-grid">
          {statusCards.map((s) => (
            <div
              key={s.key}
              className="stat-card"
              onClick={() => navigate(`/applications?status=${s.key}`)}
              style={{ borderLeft: `4px solid var(--${s.color === 'gray' ? 'text-muted' : s.color === 'blue' ? 'accent' : s.color === 'purple' ? 'purple' : s.color === 'orange' ? 'orange' : s.color === 'yellow' ? 'warning' : 'success'})` }}
            >
              <div className="stat-value">{s.count}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Applications by Wave</h2>
        <div className="stats-grid">
          {waveCards.map((w) => (
            <div
              key={w.wave}
              className="stat-card"
              onClick={() => navigate(`/applications?wave=${w.wave}`)}
            >
              <div className="stat-value">{w.count}</div>
              <div className="stat-label">Wave {w.wave}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="section">
        <h2 className="section-title">Recent Quality Gate Decisions</h2>
        <div className="card">
          {summary.recent_quality_gates.length === 0 ? (
            <div className="empty-state">No recent decisions</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Application</th>
                  <th>Gate Type</th>
                  <th>Decision</th>
                  <th>Decided At</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_quality_gates.slice(0, 5).map((qg: QualityGateResponse) => (
                  <tr
                    key={qg.id}
                    onClick={() => navigate(`/quality-gates?application_id=${qg.application_id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>{qg.application_name || qg.application_id}</td>
                    <td>{GATE_TYPE_LABELS[qg.gate_type] || qg.gate_type}</td>
                    <td><span className={`pill ${DECISION_PILL_CLASS[qg.decision]}`}>{qg.decision.replace('_', ' ')}</span></td>
                    <td>{new Date(qg.decided_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}