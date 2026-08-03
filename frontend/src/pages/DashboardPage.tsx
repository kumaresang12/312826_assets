import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_phases } from '../api-client';
import type { DashboardSummary, PhaseResponse } from '../types';
function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getPhaseStatusPill(status: string) {
  const map: Record<string, string> = { not_started: 'pill-gray', in_progress: 'pill-blue', completed: 'pill-green', blocked: 'pill-red' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [phases, setPhases] = useState<PhaseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [summaryData, phasesData] = await Promise.all([get_dashboard_summary(), list_phases({ sort_by: 'phase_number', order: 'asc' })]);
        setSummary(summaryData);
        setPhases(phasesData.slice(0, 5));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;
  const progressColor = summary.overall_progress_percent < 50 ? 'red' : summary.overall_progress_percent < 80 ? 'yellow' : 'green';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Overall Progress</div>
          <div className="stat-value primary">{summary.overall_progress_percent.toFixed(1)}%</div>
          <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
            <div className={`progress-fill ${progressColor}`} style={{ width: `${summary.overall_progress_percent}%` }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Phases</div>
          <div className="stat-value">{summary.completed_phases} / {summary.total_phases}</div>
          <div className="stat-label" style={{ marginTop: '0.25rem' }}>{summary.in_progress_phases} in progress</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Modules</div>
          <div className="stat-value">{summary.completed_modules} / {summary.total_modules}</div>
          <div className="stat-label" style={{ marginTop: '0.25rem' }}>{summary.migrating_modules} migrating</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Test Coverage</div>
          <div className={`stat-value ${summary.average_test_coverage >= 80 ? 'success' : summary.average_test_coverage >= 50 ? 'warning' : ''}`}>
            {summary.average_test_coverage.toFixed(1)}%
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Test Runs</div>
          <div className="stat-value">{summary.total_test_runs}</div>
          <div className="stat-label" style={{ marginTop: '0.25rem' }}>
            <span style={{ color: 'var(--success)' }}>{summary.passed_test_runs} passed</span> · <span style={{ color: 'var(--danger)' }}>{summary.failed_test_runs} failed</span>
          </div>
        </div>
      </div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 className="card-title" style={{ margin: 0 }}>Recent Phases</h2>
          <button className="btn btn-secondary" onClick={() => navigate('/phases')}>View All Phases</button>
        </div>
        {phases.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">No phases yet</div>
            <p>Create your first migration phase to get started.</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Modules</th>
                </tr>
              </thead>
              <tbody>
                {phases.map((phase) => (
                  <tr key={phase.id} className="clickable" onClick={() => navigate(`/phases/${phase.id}`)}>
                    <td>{phase.phase_number}</td>
                    <td>{phase.name}</td>
                    <td>{getPhaseStatusPill(phase.status)}</td>
                    <td>{formatDate(phase.planned_start_date)}</td>
                    <td>{formatDate(phase.planned_end_date)}</td>
                    <td>{phase.module_count}</td>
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