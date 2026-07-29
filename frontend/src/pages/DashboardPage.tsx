import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { get_dashboard_metrics } from '../api-client'
import type { DashboardMetricsResponse, DashboardMetricsParams } from '../types'
import { TIME_RANGE_OPTIONS, SAP_DOMAIN_OPTIONS } from '../types'

export default function DashboardPage() {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<DashboardMetricsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardMetricsParams>({
    time_range: '1h',
    sap_domain: []
  });
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    filters: true,
    metrics: true,
    systems: false,
    recent: false
  });

  const loadMetrics = async (params: DashboardMetricsParams) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_dashboard_metrics(params);
      setMetrics(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics(filters);
  }, [filters]);

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleTimeRangeChange = (timeRange: string) => {
    setFilters(prev => ({ ...prev, time_range: timeRange as '1h' | '4h' | '24h' | '7d' }));
  };

  const handleDomainChange = (domain: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      sap_domain: checked
        ? [...(prev.sap_domain || []), domain as 'Dialog' | 'Batch' | 'Database' | 'RFC']
        : (prev.sap_domain || []).filter(d => d !== domain)
    }));
  };

  const formatMinutes = (minutes: number) => {
    if (minutes < 60) return `${minutes.toFixed(0)}m`;
    const hours = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  const formatPercentage = (value: number) => `${(value * 100).toFixed(1)}%`;

  if (loading && !metrics) {
    return (
      <div className="loading">
        Loading dashboard metrics...
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="card">
        <div style={{ color: 'var(--error-color)' }}>
          Error loading dashboard: {error}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Real-time system monitoring and incident overview</p>
      </div>

      <div className="filters-section">
        <div className="filters-header" onClick={() => toggleSection('filters')}>
          <span className={`chevron ${openSections.filters ? 'open' : ''}`}>▶</span>
          <h3 className="filters-title">Filters</h3>
        </div>
        {openSections.filters && (
          <div className="filters-content">
            <div className="form-group">
              <label className="form-label">Time Range</label>
              <select
                className="form-select"
                value={filters.time_range || '1h'}
                onChange={(e) => handleTimeRangeChange(e.target.value)}
              >
                {TIME_RANGE_OPTIONS.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">SAP Domains</label>
              {SAP_DOMAIN_OPTIONS.slice(0, 4).map(domain => (
                <label key={domain} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                  <input
                    type="checkbox"
                    checked={filters.sap_domain?.includes(domain as 'Dialog' | 'Batch' | 'Database' | 'RFC') || false}
                    onChange={(e) => handleDomainChange(domain, e.target.checked)}
                  />
                  {domain}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {metrics && (
        <>
          <div className="collapsible-header" onClick={() => toggleSection('metrics')}>
            <span className={`chevron ${openSections.metrics ? 'open' : ''}`}>▶</span>
            <h2>Key Metrics</h2>
          </div>
          {openSections.metrics && (
            <div className="metrics-grid">
              <div className="metric-card" onClick={() => navigate('/incidents')}>
                <div className="metric-value">{metrics.total_incidents}</div>
                <div className="metric-label">Total Incidents</div>
              </div>
              <div className="metric-card" onClick={() => navigate('/incidents?status=open&status=in_progress')}>
                <div className="metric-value">{metrics.active_incidents}</div>
                <div className="metric-label">Active Incidents</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{formatMinutes(metrics.mttr_minutes)}</div>
                <div className="metric-label">Mean Time to Resolution</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{formatPercentage(metrics.auto_remediation_rate)}</div>
                <div className="metric-label">Auto Remediation Rate</div>
              </div>
              {metrics.sla_compliance && (
                <div className="metric-card">
                  <div className="metric-value">{formatPercentage(metrics.sla_compliance)}</div>
                  <div className="metric-label">SLA Compliance</div>
                </div>
              )}
            </div>
          )}

          <div className="card">
            <div className="collapsible-header" onClick={() => toggleSection('systems')}>
              <span className={`chevron ${openSections.systems ? 'open' : ''}`}>▶</span>
              <h2>System Health</h2>
            </div>
            {openSections.systems && (
              <div className="health-grid">
                {Object.entries(metrics.system_health).map(([domain, status]) => (
                  <div key={domain} className="health-item">
                    <span className="health-label">{domain}</span>
                    <span className={`status-pill health-${status}`}>{status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Quick Actions</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => loadMetrics(filters)}>
                Refresh
              </button>
            </div>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => navigate('/incidents')}>
                View All Incidents
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/systems')}>
                Manage Systems
              </button>
              <button className="btn btn-secondary" onClick={() => navigate('/remediation')}>
                View Remediation Actions
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}