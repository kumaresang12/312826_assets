import { useState, useEffect } from 'react';
import { get_sla_metrics } from '../api-client';
import type { SLAMetricsResponse, TierMetrics } from '../types';
import { PERIOD_OPTIONS, SUPPORT_TIER_OPTIONS } from '../types';

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<SLAMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  const [tierFilter, setTierFilter] = useState<string>('all');

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const response = await get_sla_metrics(period, tierFilter === 'all' ? undefined : tierFilter);
      setMetrics(response);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, [period, tierFilter]);

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  };

  const formatHours = (hours: number) => {
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    return `${hours.toFixed(1)}h`;
  };

  const getSLAColor = (percentage: number) => {
    if (percentage >= 95) return 'var(--success)';
    if (percentage >= 85) return 'var(--warning)';
    return 'var(--error)';
  };

  if (loading) {
    return (
      <>
        <div className="page-header">
          <h1 className="page-title">SLA Metrics</h1>
        </div>
        <div className="page-content">
          <div className="loading">Loading SLA metrics...</div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">SLA Metrics</h1>
        <button className="btn btn-secondary" onClick={loadMetrics}>
          Refresh
        </button>
      </div>
      
      <div className="page-content">
        {error && <div className="error">{error}</div>}
        
        <div className="card" style={{ marginBottom: '2rem' }}>
          <div className="card-header">
            <h2 className="card-title">Filters</h2>
          </div>
          <div className="card-content">
            <div className="filters">
              <div className="filter-group">
                <label className="filter-label">Period</label>
                <select
                  className="select"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as any)}
                >
                  {PERIOD_OPTIONS.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              
              <div className="filter-group">
                <label className="filter-label">Tier</label>
                <select
                  className="select"
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                >
                  <option value="all">All Tiers</option>
                  {SUPPORT_TIER_OPTIONS.map(tier => (
                    <option key={tier} value={tier}>{tier}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {metrics && (
          <>
            <div className="grid grid-4" style={{ marginBottom: '2rem' }}>
              <div className="stat-card">
                <div className="stat-value">{metrics.total_tickets}</div>
                <div className="stat-label">Total Tickets</div>
              </div>
              
              <div className="stat-card">
                <div className="stat-value" style={{ color: getSLAColor(metrics.sla_met_percentage) }}>
                  {metrics.sla_met_percentage.toFixed(1)}%
                </div>
                <div className="stat-label">SLA Compliance</div>
              </div>
              
              <div className="stat-card">
                <div className="stat-value">{formatTime(metrics.avg_response_time_minutes)}</div>
                <div className="stat-label">Avg Response Time</div>
              </div>
              
              <div className="stat-card">
                <div className="stat-value">{formatHours(metrics.avg_resolution_time_hours)}</div>
                <div className="stat-label">Avg Resolution Time</div>
              </div>
            </div>

            <div className="grid grid-2" style={{ marginBottom: '2rem' }}>
              <div className="stat-card">
                <div className="stat-value" style={{ color: 'var(--error)' }}>
                  {metrics.breach_count}
                </div>
                <div className="stat-label">SLA Breaches</div>
              </div>
              
              <div className="stat-card">
                <div className="stat-value">
                  {metrics.total_tickets > 0 
                    ? ((metrics.total_tickets - metrics.breach_count) / metrics.total_tickets * 100).toFixed(1)
                    : '0'
                  }%
                </div>
                <div className="stat-label">On-Time Resolution</div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Metrics by Support Tier</h2>
              </div>
              <div className="card-content">
                <div className="grid grid-2">
                  {Object.entries(metrics.metrics_by_tier).map(([tier, tierMetrics]) => (
                    tierMetrics && (
                      <div key={tier} className="card">
                        <div className="card-header">
                          <h3 className="card-title" style={{ textTransform: 'capitalize' }}>
                            {tier} Tier
                          </h3>
                          <span className={`badge badge-${tier}`}>
                            {tierMetrics.ticket_count} tickets
                          </span>
                        </div>
                        <div className="card-content">
                          <div className="grid grid-2" style={{ gap: '1rem', fontSize: '0.875rem' }}>
                            <div>
                              <strong>SLA Compliance:</strong><br />
                              <span style={{ color: getSLAColor(tierMetrics.sla_met_percentage) }}>
                                {tierMetrics.sla_met_percentage.toFixed(1)}%
                              </span>
                            </div>
                            
                            <div>
                              <strong>Breaches:</strong><br />
                              <span style={{ color: tierMetrics.breach_count > 0 ? 'var(--error)' : 'var(--success)' }}>
                                {tierMetrics.breach_count}
                              </span>
                            </div>
                            
                            <div>
                              <strong>Avg Response:</strong><br />
                              {formatTime(tierMetrics.avg_response_time_minutes)}
                            </div>
                            
                            <div>
                              <strong>Avg Resolution:</strong><br />
                              {formatHours(tierMetrics.avg_resolution_time_hours)}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {!metrics && !loading && (
          <div className="empty-state">
            <h3>No metrics available</h3>
            <p>No SLA metrics data found for the selected period and tier.</p>
          </div>
        )}
      </div>
    </>
  );
}