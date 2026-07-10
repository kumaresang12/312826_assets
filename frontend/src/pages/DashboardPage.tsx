import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse, DashboardParams } from '../types';
import { PERIOD_OPTIONS } from '../types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardParams>({ period: 'today' });
  const navigate = useNavigate();

  const loadStats = async (params: DashboardParams) => {
    setLoading(true);
    setError(null);
    try {
      const data = await get_dashboard_stats(params);
      setStats(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats(filters);
  }, [filters]);

  const handlePeriodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const period = e.target.value as DashboardParams['period'];
    setFilters({ ...filters, period });
  };

  const handleRefresh = () => {
    loadStats(filters);
  };

  const handleTotalTicketsClick = () => {
    navigate('/tickets');
  };

  const handleOpenTicketsClick = () => {
    navigate('/tickets?status=Created&status=Assigned&status=In%20Progress');
  };

  if (loading && !stats) {
    return (
      <div className="loading">
        <div>Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-content">
          <div style={{ color: 'var(--danger)' }}>Error: {error}</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="page-actions">
          <div className="form-group">
            <select
              className="form-select"
              value={filters.period || 'today'}
              onChange={handlePeriodChange}
            >
              {PERIOD_OPTIONS.map(period => (
                <option key={period} value={period}>
                  {period.charAt(0).toUpperCase() + period.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <button className="button secondary" onClick={handleRefresh}>
            Refresh
          </button>
        </div>
      </div>

      {stats && (
        <>
          <div className="stats-grid">
            <div className="card stat-card" onClick={handleTotalTicketsClick}>
              <div className="card-content">
                <div className="stat-value">{stats.total_tickets}</div>
                <div className="stat-label">Total Tickets</div>
              </div>
            </div>
            <div className="card stat-card" onClick={handleOpenTicketsClick}>
              <div className="card-content">
                <div className="stat-value">{stats.open_tickets}</div>
                <div className="stat-label">Open Tickets</div>
              </div>
            </div>
            <div className="card stat-card">
              <div className="card-content">
                <div className="stat-value">{stats.resolved_tickets}</div>
                <div className="stat-label">Resolved Tickets</div>
              </div>
            </div>
            <div className="card stat-card">
              <div className="card-content">
                <div className="stat-value">{stats.sla_compliance.toFixed(1)}%</div>
                <div className="stat-label">SLA Compliance</div>
              </div>
            </div>
            <div className="card stat-card">
              <div className="card-content">
                <div className="stat-value">{stats.avg_csat?.toFixed(1) || 'N/A'}</div>
                <div className="stat-label">Avg CSAT Score</div>
              </div>
            </div>
            <div className="card stat-card">
              <div className="card-content">
                <div className="stat-value">{stats.agents_available}</div>
                <div className="stat-label">Available Agents</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Tickets by Category</h3>
              </div>
              <div className="card-content">
                {Object.entries(stats.tickets_by_category).map(([category, count]) => (
                  <div key={category} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span>{category}</span>
                    <span style={{ fontWeight: '600' }}>{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Tickets by Priority</h3>
              </div>
              <div className="card-content">
                {Object.entries(stats.tickets_by_priority).map(([priority, count]) => (
                  <div key={priority} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span>{priority}</span>
                    <span style={{ fontWeight: '600' }}>{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}