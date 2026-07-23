import { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  Download,
  Target,
  Timer,
} from 'lucide-react';
import { getReports } from '../api-client';
import type { User, ReportData } from '../types';

interface ReportsProps {
  user: User;
}

type DatePreset = '7d' | '30d' | '90d' | 'year' | 'custom';

export default function Reports({ user }: ReportsProps) {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [datePreset, setDatePreset] = useState<DatePreset>('30d');

  useEffect(() => {
    loadReports();
  }, [datePreset]);

  const getDateRange = () => {
    const now = new Date();
    let from = new Date();

    switch (datePreset) {
      case '7d':
        from.setDate(now.getDate() - 7);
        break;
      case '30d':
        from.setDate(now.getDate() - 30);
        break;
      case '90d':
        from.setDate(now.getDate() - 90);
        break;
      case 'year':
        from.setFullYear(now.getFullYear() - 1);
        break;
      default:
        from.setDate(now.getDate() - 30);
    }

    return {
      from: from.toISOString(),
      to: now.toISOString(),
    };
  };

  const loadReports = async () => {
    try {
      setIsLoading(true);
      const { from, to } = getDateRange();
      const agentId = user.role === 'Agent' ? user.id : undefined;
      const data = await getReports(from, to, agentId);
      setReportData(data);
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderChangeIndicator = (change: number, inverse = false) => {
    const isPositive = inverse ? change < 0 : change > 0;
    const isNegative = inverse ? change > 0 : change < 0;

    if (change === 0) {
      return (
        <span className="kpi-card-change neutral">
          <Minus size={14} />
          No change
        </span>
      );
    }

    return (
      <span className={`kpi-card-change ${isPositive ? 'positive' : isNegative ? 'negative' : 'neutral'}`}>
        {change > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {Math.abs(change).toFixed(1)}%
      </span>
    );
  };

  const formatHours = (hours: number) => {
    if (hours < 24) {
      return `${hours.toFixed(1)}h`;
    }
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    if (remainingHours === 0) {
      return `${days}d`;
    }
    return `${days}d ${remainingHours.toFixed(0)}h`;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'Open': 'var(--color-primary-500)',
      'In Progress': 'var(--color-warning-500)',
      'Pending': 'var(--color-slate-400)',
      'Resolved': 'var(--color-success-500)',
      'Closed': 'var(--color-slate-500)',
      'Cancelled': 'var(--color-danger-500)',
    };
    return colors[status] || 'var(--color-slate-400)';
  };

  if (isLoading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!reportData) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">Failed to load reports</p>
        <button className="btn btn-primary" onClick={loadReports}>
          Try Again
        </button>
      </div>
    );
  }

  const { kpi_summary, status_distribution, volume_by_week, category_distribution, agent_performance } = reportData;

  // Calculate max values for charts
  const maxVolumeCount = Math.max(...volume_by_week.map((w) => Math.max(w.created_count, w.resolved_count)), 1);
  const maxCategoryCount = Math.max(...category_distribution.map((c) => c.count), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">
            Analyze service request performance and team metrics.
          </p>
        </div>
        {user.role === 'Admin' && (
          <div className="page-actions">
            <button className="btn btn-secondary">
              <Download size={18} />
              Export Report
            </button>
          </div>
        )}
      </div>

      {/* Date Range Filter */}
      <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
        <div className="card-body" style={{ padding: 'var(--spacing-4) var(--spacing-6)' }}>
          <div className="date-range-presets">
            <button
              className={`date-preset-btn ${datePreset === '7d' ? 'active' : ''}`}
              onClick={() => setDatePreset('7d')}
            >
              Last 7 Days
            </button>
            <button
              className={`date-preset-btn ${datePreset === '30d' ? 'active' : ''}`}
              onClick={() => setDatePreset('30d')}
            >
              Last 30 Days
            </button>
            <button
              className={`date-preset-btn ${datePreset === '90d' ? 'active' : ''}`}
              onClick={() => setDatePreset('90d')}
            >
              Last 90 Days
            </button>
            <button
              className={`date-preset-btn ${datePreset === 'year' ? 'active' : ''}`}
              onClick={() => setDatePreset('year')}
            >
              This Year
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">Total Requests</span>
            <div className="kpi-card-icon primary">
              <FileText size={20} />
            </div>
          </div>
          <div className="kpi-card-value">{kpi_summary.total_requests}</div>
          {renderChangeIndicator(kpi_summary.total_requests_change)}
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">Resolution Rate</span>
            <div className="kpi-card-icon success">
              <CheckCircle size={20} />
            </div>
          </div>
          <div className="kpi-card-value">
            {kpi_summary.total_requests > 0
              ? ((kpi_summary.resolved_requests / kpi_summary.total_requests) * 100).toFixed(1)
              : 0}%
          </div>
          {renderChangeIndicator(kpi_summary.resolved_requests_change)}
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">Avg. Resolution Time</span>
            <div className="kpi-card-icon warning">
              <Clock size={20} />
            </div>
          </div>
          <div className="kpi-card-value">{formatHours(kpi_summary.avg_resolution_time_hours)}</div>
          {renderChangeIndicator(kpi_summary.avg_resolution_time_change, true)}
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">SLA Compliance</span>
            <div className="kpi-card-icon info">
              <Target size={20} />
            </div>
          </div>
          <div className="kpi-card-value">{kpi_summary.sla_compliance_rate.toFixed(1)}%</div>
          {renderChangeIndicator(kpi_summary.sla_compliance_change)}
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-card-label">First Response Time</span>
            <div className="kpi-card-icon primary">
              <Timer size={20} />
            </div>
          </div>
          <div className="kpi-card-value">{formatHours(kpi_summary.first_response_time_hours)}</div>
          {renderChangeIndicator(kpi_summary.first_response_time_change, true)}
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--spacing-6)', marginBottom: 'var(--spacing-6)' }}>
        {/* Volume by Week Chart */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Request Volume by Week</h2>
          </div>
          <div className="card-body">
            <div style={{ height: '250px', display: 'flex', alignItems: 'flex-end', gap: 'var(--spacing-4)', paddingBottom: '30px' }}>
              {volume_by_week.slice(-8).map((week, index) => (
                <div key={index} style={{ flex: 1, display: 'flex', gap: '4px', alignItems: 'flex-end', position: 'relative' }}>
                  <div
                    style={{
                      flex: 1,
                      background: 'var(--color-primary-500)',
                      borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                      height: `${(week.created_count / maxVolumeCount) * 200}px`,
                      minHeight: '4px',
                    }}
                    title={`Created: ${week.created_count}`}
                  />
                  <div
                    style={{
                      flex: 1,
                      background: 'var(--color-success-500)',
                      borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                      height: `${(week.resolved_count / maxVolumeCount) * 200}px`,
                      minHeight: '4px',
                    }}
                    title={`Resolved: ${week.resolved_count}`}
                  />
                  <span style={{
                    position: 'absolute',
                    bottom: '-24px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--color-slate-500)',
                    whiteSpace: 'nowrap',
                  }}>
                    {week.week_label}
                  </span>
                </div>
              ))}
            </div>
            <div className="chart-legend" style={{ marginTop: 'var(--spacing-6)' }}>
              <div className="chart-legend-item">
                <div className="chart-legend-color" style={{ background: 'var(--color-primary-500)' }} />
                Created
              </div>
              <div className="chart-legend-item">
                <div className="chart-legend-color" style={{ background: 'var(--color-success-500)' }} />
                Resolved
              </div>
            </div>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Status Distribution</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
              {status_distribution.filter((s) => s.count > 0).map((stat) => (
                <div key={stat.status}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-1)' }}>
                    <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-slate-700)' }}>
                      {stat.status}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                      {stat.count} ({stat.percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div style={{
                    height: '8px',
                    background: 'var(--color-slate-100)',
                    borderRadius: 'var(--radius-full)',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      height: '100%',
                      width: `${stat.percentage}%`,
                      background: getStatusColor(stat.status),
                      borderRadius: 'var(--radius-full)',
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
        <div className="card-header">
          <h2 className="card-title">Requests by Category</h2>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
            {category_distribution.slice(0, 6).map((cat, index) => (
              <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
                <span style={{ 
                  width: '120px', 
                  fontSize: 'var(--font-size-sm)', 
                  color: 'var(--color-slate-700)',
                  flexShrink: 0,
                }}>
                  {cat.category_name}
                </span>
                <div style={{
                  flex: 1,
                  height: '24px',
                  background: 'var(--color-slate-100)',
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%',
                    width: `${(cat.count / maxCategoryCount) * 100}%`,
                    background: 'var(--color-primary-500)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    paddingLeft: 'var(--spacing-2)',
                  }}>
                    {cat.count > 0 && (
                      <span style={{ 
                        fontSize: 'var(--font-size-xs)', 
                        fontWeight: 'var(--font-weight-medium)',
                        color: 'white',
                      }}>
                        {cat.count}
                      </span>
                    )}
                  </div>
                </div>
                <span style={{ 
                  width: '50px', 
                  fontSize: 'var(--font-size-sm)', 
                  color: 'var(--color-slate-500)',
                  textAlign: 'right',
                }}>
                  {cat.percentage.toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Agent Performance */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Agent Performance</h2>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Assigned</th>
                <th>Resolved</th>
                <th>Avg. Resolution Time</th>
                <th>SLA Compliance</th>
              </tr>
            </thead>
            <tbody>
              {agent_performance.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: 'var(--color-slate-500)', padding: 'var(--spacing-8)' }}>
                    No agent data available
                  </td>
                </tr>
              ) : (
                agent_performance.map((agent) => (
                  <tr key={agent.agent_id}>
                    <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{agent.agent_name}</td>
                    <td>{agent.requests_assigned}</td>
                    <td>{agent.requests_resolved}</td>
                    <td>{formatHours(agent.avg_resolution_time_hours)}</td>
                    <td>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 'var(--spacing-2)',
                        color: agent.sla_compliance_rate >= 90 ? 'var(--color-success-600)' :
                               agent.sla_compliance_rate >= 75 ? 'var(--color-warning-600)' :
                               'var(--color-danger-600)',
                      }}>
                        {agent.sla_compliance_rate >= 90 ? <CheckCircle size={14} /> : 
                         agent.sla_compliance_rate >= 75 ? <Clock size={14} /> : 
                         <Clock size={14} />}
                        {agent.sla_compliance_rate.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
