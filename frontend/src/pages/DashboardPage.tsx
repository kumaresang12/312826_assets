import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, list_services } from '../api-client';
import type { DashboardSummary, ServiceResponse } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentServices, setRecentServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [summaryData, servicesData] = await Promise.all([
          get_dashboard_summary(),
          list_services({ page_size: 5, sort_by: 'created_at', order: 'desc' })
        ]);
        setSummary(summaryData);
        setRecentServices(servicesData.items);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return null;
  const statCards = [
    { label: 'Total Services', value: summary.total_services, onClick: () => navigate('/services') },
    { label: 'In Progress', value: summary.services_in_progress, onClick: () => navigate('/services?status=in_progress') },
    { label: 'Completed', value: summary.services_completed, onClick: () => navigate('/services?status=completed') },
    { label: 'Parallel Run', value: summary.services_in_parallel_run, onClick: () => navigate('/services?status=parallel_run') },
    { label: 'Not Started', value: summary.services_not_started, onClick: () => navigate('/services?status=not_started') },
    { label: 'Team Members', value: summary.total_team_members, onClick: () => navigate('/team') },
    { label: 'Team Onboarded', value: summary.team_onboarded, onClick: () => navigate('/team?onboarding_status=completed') },
    { label: 'Incidents This Week', value: summary.incidents_this_week, onClick: () => navigate('/events?event_type=incident') }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        {statCards.map(card => (
          <div key={card.label} className="stat-card" onClick={card.onClick}>
            <div className="stat-value">{card.value}</div>
            <div className="stat-label">{card.label}</div>
          </div>
        ))}
      </div>
      <div className="stats-grid">
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-value">{summary.average_parity_score !== null ? `${summary.average_parity_score.toFixed(1)}%` : 'N/A'}</div>
          <div className="stat-label">Avg Parity Score</div>
        </div>
        <div className="stat-card" style={{ cursor: 'default' }}>
          <div className="stat-value">{summary.average_test_coverage !== null ? `${summary.average_test_coverage.toFixed(1)}%` : 'N/A'}</div>
          <div className="stat-label">Avg Test Coverage</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Recent Services</span>
          <span className="link" onClick={() => navigate('/services')}>View All Services →</span>
        </div>
        <div className="card-body">
          {recentServices.length === 0 ? (
            <div className="empty-state">No services yet.</div>
          ) : (
            <ul className="recent-list">
              {recentServices.map(service => (
                <li key={service.id} className="recent-item" onClick={() => navigate(`/services/${service.id}`)}>
                  <span>{service.name}</span>
                  <span className={`pill ${getStatusPillClass(service.status)}`}>{formatStatus(service.status)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
function getStatusPillClass(status: string): string {
  switch (status) {
    case 'not_started': return 'pill-gray';
    case 'in_progress': return 'pill-blue';
    case 'parallel_run': return 'pill-yellow';
    case 'completed': return 'pill-green';
    case 'rollback': return 'pill-red';
    default: return 'pill-gray';
  }
}
function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}