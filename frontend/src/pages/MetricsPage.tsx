import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_analytics_metrics, get_teams } from '../api-client';
import type { AnalyticsResponse, AnalyticsParams, TeamResponse } from '../types';

export default function MetricsPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<AnalyticsResponse | null>(null);
  const [teams, setTeams] = useState<TeamResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<AnalyticsParams>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    metrics: true
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [metricsData, teamsData] = await Promise.all([
        get_analytics_metrics(filters),
        get_teams()
      ]);
      setMetrics(metricsData);
      setTeams(teamsData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      const data = await get_analytics_metrics(filters);
      setMetrics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!loading) {
      loadData();
    }
  }, [filters]);

  const handleFilterChange = (key: keyof AnalyticsParams, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCategoryClick = (category: string) => {
    navigate(`/tickets?category=${category}`);
  };

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`;
  };

  const formatHours = (value: number) => {
    return `${value.toFixed(1)}h`;
  };

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  if (loading) return <div className="loading">Loading analytics...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Support Analytics Dashboard</h1>
        <p className="page-subtitle">Performance metrics and insights</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters-section">
        <div className="collapsible-header" onClick={() => toggleSection('filters')}>
          <h3>Date Range & Filters</h3>
          <span>{openSections.filters ? '−' : '+'}</span>
        </div>
        {openSections.filters && (
          <div className="collapsible-content">
            <div className="filters-grid">
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={filters.start_date || ''}
                  onChange={(e) => handleFilterChange('start_date', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={filters.end_date || ''}
                  onChange={(e) => handleFilterChange('end_date', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Team Filter</label>
                <select
                  className="form-select"
                  value={filters.team_id || ''}
                  onChange={(e) => handleFilterChange('team_id', e.target.value)}
                >
                  <option value="">All Teams</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>{team.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'end' }}>
                <button className="btn btn-primary" onClick={handleRefresh} disabled={refreshing}>
                  {refreshing ? 'Refreshing...' : 'Refresh Data'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {metrics && (
        <>
          <div className="card">
            <div className="collapsible-header" onClick={() => toggleSection('metrics')}>
              <h3 className="card-title">Key Metrics</h3>
              <span>{openSections.metrics ? '−' : '+'}</span>
            </div>
            {openSections.metrics && (
              <div className="collapsible-content">
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-label">SLA Compliance</div>
                    <div className="stat-value" style={{ color: metrics.sla_compliance >= 0.95 ? 'var(--success-color)' : 'var(--warning-color)' }}>
                      {formatPercentage(metrics.sla_compliance)}
                    </div>
                  </div>

                  <div className="stat-card" onClick={() => navigate('/tickets')}>
                    <div className="stat-label">Ticket Volume</div>
                    <div className="stat-value">{metrics.ticket_volume}</div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-label">Avg Resolution Time</div>
                    <div className="stat-value">{formatHours(metrics.avg_resolution_time)}</div>
                  </div>

                  <div className="stat-card">
                    <div className="stat-label">First Contact Resolution</div>
                    <div className="stat-value" style={{ color: metrics.first_contact_resolution >= 0.8 ? 'var(--success-color)' : 'var(--warning-color)' }}>
                      {formatPercentage(metrics.first_contact_resolution)}
                    </div>
                  </div>

                  {metrics.csat_score && (
                    <div className="stat-card">
                      <div className="stat-label">Customer Satisfaction</div>
                      <div className="stat-value" style={{ color: metrics.csat_score >= 4.0 ? 'var(--success-color)' : 'var(--warning-color)' }}>
                        {metrics.csat_score.toFixed(1)}/5.0
                      </div>
                    </div>
                  )}

                  {metrics.escalation_rate && (
                    <div className="stat-card">
                      <div className="stat-label">Escalation Rate</div>
                      <div className="stat-value" style={{ color: metrics.escalation_rate <= 0.1 ? 'var(--success-color)' : 'var(--warning-color)' }}>
                        {formatPercentage(metrics.escalation_rate)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {metrics.category_breakdown && Object.keys(metrics.category_breakdown).length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Tickets by Category</h3>
              </div>
              <div className="stats-grid">
                {Object.entries(metrics.category_breakdown).map(([category, count]) => (
                  <div key={category} className="stat-card" onClick={() => handleCategoryClick(category)}>
                    <div className="stat-label" style={{ textTransform: 'capitalize' }}>{category}</div>
                    <div className="stat-value">{count}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {metrics.team_performance && metrics.team_performance.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Team Performance</h3>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Team</th>
                      <th>Tickets Handled</th>
                      <th>Avg Resolution Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.team_performance.map((team, index) => (
                      <tr key={index}>
                        <td>{team.team_name || 'Unknown'}</td>
                        <td>{team.tickets_handled || 0}</td>
                        <td>{team.avg_resolution ? formatHours(team.avg_resolution) : 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}