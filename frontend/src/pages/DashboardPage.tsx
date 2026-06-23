import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats();
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  if (!stats) return null;
  const statCards = [
    { label: 'Total Waves', value: stats.total_waves, onClick: () => navigate('/waves') },
    { label: 'Active Waves', value: stats.active_waves, onClick: () => navigate('/waves?status=in_progress') },
    { label: 'Total Components', value: stats.total_components, onClick: () => navigate('/components') },
    { label: 'Completed Components', value: stats.completed_components, onClick: () => navigate('/components?status=completed') },
    { label: 'In Progress', value: stats.in_progress_components, onClick: () => navigate('/components?status=in_progress') },
    { label: 'Blocked Components', value: stats.blocked_components, onClick: () => navigate('/components?status=blocked') },
    { label: 'Avg Test Coverage', value: `${stats.average_test_coverage.toFixed(1)}%`, onClick: () => navigate('/test-results') },
    { label: 'Total Tests Run', value: stats.total_tests_run, onClick: () => navigate('/test-results') },
    { label: 'Tests Passed', value: stats.tests_passed, onClick: () => navigate('/test-results?status=passed') },
    { label: 'Tests Failed', value: stats.tests_failed, onClick: () => navigate('/test-results?status=failed') },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map((card) => (
          <div key={card.label} className="card stat-card" onClick={card.onClick}>
            <div className="stat-value">{card.value}</div>
            <div className="stat-label">{card.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}