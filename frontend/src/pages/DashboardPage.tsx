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
  if (error) return <div className="error-message">{error}</div>;
  if (!stats) return null;

  const statCards = [
    { label: 'Total Modules', value: stats.total_modules, onClick: () => navigate('/modules') },
    { label: 'Pending', value: stats.modules_pending, onClick: () => navigate('/modules?status=pending') },
    { label: 'In Progress', value: stats.modules_in_progress, onClick: () => navigate('/modules?status=in_progress') },
    { label: 'Completed', value: stats.modules_completed, onClick: () => navigate('/modules?status=completed') },
    { label: 'Validated', value: stats.modules_validated, onClick: () => navigate('/modules?status=validated') },
    { label: 'AI Enabled', value: stats.ai_enabled_modules, onClick: () => navigate('/modules?has_ai_features=true') },
    { label: 'Total Validations', value: stats.total_validations, onClick: () => navigate('/validations') },
    { label: 'Validations Passed', value: stats.validations_passed, onClick: () => navigate('/validations?status=passed') },
    { label: 'Validations Failed', value: stats.validations_failed, onClick: () => navigate('/validations?status=failed') },
    { label: 'Avg Progress', value: `${stats.average_progress_percent.toFixed(1)}%`, onClick: () => navigate('/modules') }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Migration Dashboard</h1>
      </div>
      <div className="stat-grid">
        {statCards.map(card => (
          <div key={card.label} className="stat-card" onClick={card.onClick}>
            <div className="stat-label">{card.label}</div>
            <div className="stat-value">{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}