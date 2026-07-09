import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_sla_dashboard } from '../api-client';
import type { SLADashboardResponse, TimeRange } from '../types';
import { TIME_RANGE_OPTIONS } from '../types';

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<SLADashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>('today');
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  const loadDashboard = async (range: TimeRange = timeRange) => {
    try {
      setError(null);
      const data = await get_sla_dashboard(range);
      setDashboard(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  useEffect(() => {
    loadDashboard();
  }, [timeRange]);

  const handleTotalTicketsClick = () => {
    navigate('/tickets');
  };

  const handleOpenTicketsClick = () => {
    navigate('/tickets?status=open');
  };

  const handleAtRiskClick = () => {
    navigate('/tickets');
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error">Error: {error}</div>;
  if (!dashboard) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">SLA Dashboard</h1>
        <p className="page-description">Real-time support metrics and SLA tracking</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Time Range</label>
          <select 
            className="filter-select" 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as TimeRange)}
          >
            {TIME_RANGE_OPTIONS.map(range => (
              <option key={range} value={range}>
                {range.charAt(0).toUpperCase() + range.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-secondary" onClick={handleRefresh} disabled={refreshing}>
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={handleTotalTicketsClick}>
          <div className="stat-label">Total Tickets</div>
          <div className="stat-value">{dashboard.total_tickets}</div>
        </div>
        <div className="stat-card" onClick={handleOpenTicketsClick}>
          <div className="stat-label">Open Tickets</div>
          <div className="stat-value">{dashboard.open_tickets}</div>
        </div>
        <div className="stat-card" onClick={handleAtRiskClick}>
          <div className="stat-label">At Risk</div>
          <div className="stat-value">{dashboard.at_risk_tickets}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Breached</div>
          <div className="stat-value">{dashboard.breached_tickets}</div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Response SLA Met</div>
          <div className="stat-value">{dashboard.response_sla_met_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Resolution SLA Met</div>
          <div className="stat-value">{dashboard.resolution_sla_met_percentage.toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Response Time</div>
          <div className="stat-value">{dashboard.average_response_time_minutes.toFixed(0)}</div>
          <div className="stat-subtitle">minutes</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Resolution Time</div>
          <div className="stat-value">{dashboard.average_resolution_time_hours.toFixed(1)}</div>
          <div className="stat-subtitle">hours</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Priority Distribution</h3>
          </div>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>P1 (Critical)</span>
              <span>{dashboard.priority_distribution.P1}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>P2 (High)</span>
              <span>{dashboard.priority_distribution.P2}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span>P3 (Medium)</span>
              <span>{dashboard.priority_distribution.P3}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>P4 (Low)</span>
              <span>{dashboard.priority_distribution.P4}</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Team Workload</h3>
          </div>
          <div>
            {dashboard.team_workload.map((team, index) => (
              <div key={index} className="workload-item">
                <div>
                  <div className="team-name">{team.team_name}</div>
                  <div className="team-stats">{team.open_tickets} open tickets</div>
                </div>
                <div className="team-stats">
                  {team.avg_age_hours.toFixed(1)}h avg
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}