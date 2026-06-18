import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;

  const stats = [
    { label: 'Total Waves', value: summary.total_waves, onClick: () => navigate('/waves') },
    { label: 'Waves In Progress', value: summary.waves_in_progress, onClick: () => navigate('/waves?status=in_progress') },
    { label: 'Waves Completed', value: summary.waves_completed, onClick: () => navigate('/waves?status=completed') },
    { label: 'Total Components', value: summary.total_components, onClick: () => navigate('/components') },
    { label: 'Components Completed', value: summary.components_completed, onClick: () => navigate('/components?status=completed') },
    { label: 'Components In Progress', value: summary.components_in_progress, onClick: () => navigate('/components?status=in_progress') },
    { label: 'Components Blocked', value: summary.components_blocked, onClick: () => navigate('/components?status=blocked') },
    { label: 'Quality Gates Passed', value: summary.quality_gates_passed, onClick: () => navigate('/quality?passed_gate=true') },
    { label: 'Quality Gates Failed', value: summary.quality_gates_failed, onClick: () => navigate('/quality?passed_gate=false') }
  ];

  const getCoverageClass = (val: number | null) => {
    if (val === null) return '';
    if (val > 85) return 'coverage-good';
    if (val >= 75) return 'coverage-warn';
    return 'coverage-bad';
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        {stats.map(stat => (
          <div key={stat.label} className="card stat-card" onClick={stat.onClick}>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-label">{stat.label}</div>
          </div>
        ))}
        <div className="card stat-card">
          <div className={`stat-value ${getCoverageClass(summary.average_test_coverage)}`}>
            {summary.average_test_coverage !== null ? `${summary.average_test_coverage.toFixed(1)}%` : 'N/A'}
          </div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
        <div className="card stat-card">
          <div className={`stat-value ${summary.average_lcp_ms !== null && summary.average_lcp_ms <= 2500 ? 'coverage-good' : 'coverage-bad'}`}>
            {summary.average_lcp_ms !== null ? `${summary.average_lcp_ms}ms` : 'N/A'}
          </div>
          <div className="stat-label">Avg LCP</div>
        </div>
      </div>
    </div>
  );
}