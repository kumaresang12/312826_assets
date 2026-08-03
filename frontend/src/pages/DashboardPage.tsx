import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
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
  const completionRate = summary.total_components > 0 ? Math.round((summary.components_by_status.completed / summary.total_components) * 100) : 0;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-card-icon blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
          </div>
          <div className="stat-card-value">{summary.total_components}</div>
          <div className="stat-card-label">Total Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-card-icon green">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22,4 12,14.01 9,11.01"/></svg>
          </div>
          <div className="stat-card-value">{completionRate}%</div>
          <div className="stat-card-label">Completion Rate</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?status=open')}>
          <div className="stat-card-icon yellow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          </div>
          <div className="stat-card-value">{summary.open_issues}</div>
          <div className="stat-card-label">Open Issues</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/issues?severity=p0')}>
          <div className="stat-card-icon red">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>
          <div className="stat-card-value">{summary.p0_p1_issues}</div>
          <div className="stat-card-label">P0/P1 Issues</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/components')}>
          <div className="stat-card-icon red">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
          </div>
          <div className="stat-card-value">{summary.overdue_components_count}</div>
          <div className="stat-card-label">Overdue Components</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/team')}>
          <div className="stat-card-icon blue">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          </div>
          <div className="stat-card-value">{summary.team_members_count}</div>
          <div className="stat-card-label">Team Members</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon green">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10,9 9,9 8,9"/></svg>
          </div>
          <div className="stat-card-value">{summary.average_test_coverage.toFixed(1)}%</div>
          <div className="stat-card-label">Avg Test Coverage</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon yellow">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
          </div>
          <div className="stat-card-value">{summary.total_actual_hours.toFixed(0)}h</div>
          <div className="stat-card-label">Hours Logged</div>
        </div>
      </div>
      <div className="card" style={{ padding: '1.5rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.125rem', fontWeight: 600 }}>Components by Status</h2>
        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-gray">Pending</span>
              <span style={{ fontWeight: 600 }}>{summary.components_by_status.pending}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-blue">In Progress</span>
              <span style={{ fontWeight: 600 }}>{summary.components_by_status.in_progress}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-yellow">Testing</span>
              <span style={{ fontWeight: 600 }}>{summary.components_by_status.testing}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span className="pill pill-green">Completed</span>
              <span style={{ fontWeight: 600 }}>{summary.components_by_status.completed}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="pill pill-red">Blocked</span>
              <span style={{ fontWeight: 600 }}>{summary.components_by_status.blocked}</span>
            </div>
          </div>
          <div style={{ flex: 1, minWidth: '150px' }}>
            <h3 style={{ marginBottom: '0.75rem', fontSize: '0.875rem', fontWeight: 500, color: 'var(--gray-500)' }}>By Phase</h3>
            {[0, 1, 2, 3, 4].map((phase) => {
              const count = summary.components_by_phase[`phase_${phase}` as keyof typeof summary.components_by_phase];
              const pct = summary.total_components > 0 ? (count / summary.total_components) * 100 : 0;
              return (
                <div key={phase} style={{ marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                    <span>Phase {phase}</span>
                    <span>{count}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;