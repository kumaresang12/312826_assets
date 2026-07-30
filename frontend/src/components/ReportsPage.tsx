import { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Clock,
  Users,
  Calendar,
  Download,
  RefreshCw,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import {
  getVolumeReport,
  getSLAReport,
  getAgentPerformanceReport,
} from '../api-client';
import type {
  User,
  VolumeReportItem,
  SLAReportItem,
  AgentPerformanceItem,
} from '../types';

interface ReportsPageProps {
  user: User;
}

type ReportTab = 'volume' | 'sla' | 'agents';

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function getDateRange(days: number): { start: string; end: string } {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - days);

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0],
  };
}

export default function ReportsPage({ user }: ReportsPageProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('volume');
  const [dateRange, setDateRange] = useState('30');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Report data
  const [volumeData, setVolumeData] = useState<VolumeReportItem[]>([]);
  const [slaData, setSLAData] = useState<SLAReportItem[]>([]);
  const [agentData, setAgentData] = useState<AgentPerformanceItem[]>([]);

  // Check if admin
  if (user.role !== 'admin') {
    return (
      <div className="page-content">
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div
                className="empty-state-icon"
                style={{ backgroundColor: 'var(--color-warning-50)', color: 'var(--color-warning-600)' }}
              >
                <AlertCircle size={32} />
              </div>
              <h3 className="empty-state-title">Access Restricted</h3>
              <p className="empty-state-description">
                Reports are only available to administrators.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const fetchData = async () => {
    setIsLoading(true);
    setError('');

    const { start, end } = getDateRange(parseInt(dateRange));

    try {
      const [volume, sla, agents] = await Promise.all([
        getVolumeReport({ start_date: start, end_date: end }),
        getSLAReport({ start_date: start, end_date: end }),
        getAgentPerformanceReport({ start_date: start, end_date: end }),
      ]);

      setVolumeData(volume);
      setSLAData(sla);
      setAgentData(agents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  const exportCSV = () => {
    let csv = '';
    let filename = '';

    if (activeTab === 'volume') {
      csv = 'Date,Category,Status,Count\n';
      volumeData.forEach((item) => {
        csv += `${item.date},${item.category},${item.status},${item.count}\n`;
      });
      filename = 'volume_report.csv';
    } else if (activeTab === 'sla') {
      csv = 'Category,Total,Met,Breached,Compliance Rate\n';
      slaData.forEach((item) => {
        csv += `${item.category},${item.total},${item.met},${item.breached},${formatPercent(item.compliance_rate)}\n`;
      });
      filename = 'sla_report.csv';
    } else {
      csv = 'Agent,Total Resolved,Avg Resolution (hours),Avg Rating,SLA Compliance\n';
      agentData.forEach((item) => {
        csv += `${item.agent_name},${item.total_resolved},${item.avg_resolution_hours.toFixed(1)},${item.avg_rating?.toFixed(1) || 'N/A'},${formatPercent(item.sla_compliance_rate)}\n`;
      });
      filename = 'agent_performance_report.csv';
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Aggregate volume data by status for chart
  const volumeByStatus = volumeData.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + item.count;
      return acc;
    },
    {} as Record<string, number>
  );

  // Aggregate volume data by category
  const volumeByCategory = volumeData.reduce(
    (acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + item.count;
      return acc;
    },
    {} as Record<string, number>
  );

  const totalVolume = Object.values(volumeByStatus).reduce((a, b) => a + b, 0);

  // SLA totals
  const slaTotals = slaData.reduce(
    (acc, item) => {
      acc.total += item.total;
      acc.met += item.met;
      acc.breached += item.breached;
      return acc;
    },
    { total: 0, met: 0, breached: 0 }
  );

  const overallSLACompliance = slaTotals.total > 0 ? slaTotals.met / slaTotals.total : 0;

  // Agent totals
  const agentTotals = {
    totalResolved: agentData.reduce((a, b) => a + b.total_resolved, 0),
    avgResolutionHours:
      agentData.length > 0
        ? agentData.reduce((a, b) => a + b.avg_resolution_hours, 0) / agentData.length
        : 0,
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">
            Analyze performance metrics and request trends
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
          <select
            className="form-select"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            style={{ width: 'auto' }}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
          <button className="btn btn-secondary" onClick={fetchData}>
            <RefreshCw size={16} />
            Refresh
          </button>
          <button className="btn btn-primary" onClick={exportCSV}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs" style={{ marginBottom: 'var(--spacing-6)' }}>
        <button
          className={`tab ${activeTab === 'volume' ? 'active' : ''}`}
          onClick={() => setActiveTab('volume')}
        >
          <BarChart3 size={16} />
          Request Volume
        </button>
        <button
          className={`tab ${activeTab === 'sla' ? 'active' : ''}`}
          onClick={() => setActiveTab('sla')}
        >
          <Clock size={16} />
          SLA Performance
        </button>
        <button
          className={`tab ${activeTab === 'agents' ? 'active' : ''}`}
          onClick={() => setActiveTab('agents')}
        >
          <Users size={16} />
          Agent Performance
        </button>
      </div>

      {error && (
        <div className="login-error" style={{ marginBottom: 'var(--spacing-4)' }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      ) : (
        <>
          {/* Volume Report */}
          {activeTab === 'volume' && (
            <div>
              {/* Summary Cards */}
              <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-primary-100)', color: 'var(--color-primary-600)' }}>
                    <BarChart3 size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Total Requests</span>
                    <span className="stat-value">{totalVolume}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-success-100)', color: 'var(--color-success-600)' }}>
                    <CheckCircle size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Resolved</span>
                    <span className="stat-value">{volumeByStatus['resolved'] || 0}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-warning-100)', color: 'var(--color-warning-600)' }}>
                    <TrendingUp size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">In Progress</span>
                    <span className="stat-value">{volumeByStatus['in_progress'] || 0}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-gray-100)', color: 'var(--color-gray-600)' }}>
                    <Calendar size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Open</span>
                    <span className="stat-value">{volumeByStatus['open'] || 0}</span>
                  </div>
                </div>
              </div>

              {/* Status Breakdown Chart */}
              <div className="card" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="card-header">
                  <h3 className="card-title">Requests by Status</h3>
                </div>
                <div className="card-body">
                  <div className="bar-chart">
                    {Object.entries(volumeByStatus).map(([status, count]) => (
                      <div key={status} className="bar-chart-item">
                        <span className="bar-chart-label">{status.replace('_', ' ')}</span>
                        <div className="bar-chart-bar-container">
                          <div
                            className={`bar-chart-bar bar-${status}`}
                            style={{
                              width: `${totalVolume > 0 ? (count / totalVolume) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <span className="bar-chart-value">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Requests by Category</h3>
                </div>
                <div className="card-body">
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Category</th>
                          <th>Count</th>
                          <th>Percentage</th>
                          <th>Distribution</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(volumeByCategory)
                          .sort((a, b) => b[1] - a[1])
                          .map(([category, count]) => (
                            <tr key={category}>
                              <td>{category}</td>
                              <td>{count}</td>
                              <td>{totalVolume > 0 ? formatPercent(count / totalVolume) : '0%'}</td>
                              <td>
                                <div className="progress-bar">
                                  <div
                                    className="progress-bar-fill"
                                    style={{
                                      width: `${totalVolume > 0 ? (count / totalVolume) * 100 : 0}%`,
                                    }}
                                  />
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLA Report */}
          {activeTab === 'sla' && (
            <div>
              {/* Summary Cards */}
              <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-primary-100)', color: 'var(--color-primary-600)' }}>
                    <Clock size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Total Evaluated</span>
                    <span className="stat-value">{slaTotals.total}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-success-100)', color: 'var(--color-success-600)' }}>
                    <CheckCircle size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">SLA Met</span>
                    <span className="stat-value">{slaTotals.met}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-danger-100)', color: 'var(--color-danger-600)' }}>
                    <AlertCircle size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">SLA Breached</span>
                    <span className="stat-value">{slaTotals.breached}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-warning-100)', color: 'var(--color-warning-600)' }}>
                    <TrendingUp size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Overall Compliance</span>
                    <span className="stat-value">{formatPercent(overallSLACompliance)}</span>
                  </div>
                </div>
              </div>

              {/* SLA by Category */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">SLA Compliance by Category</h3>
                </div>
                <div className="card-body">
                  {slaData.length === 0 ? (
                    <p className="text-muted" style={{ textAlign: 'center', padding: 'var(--spacing-4)' }}>
                      No SLA data available for the selected period.
                    </p>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Category</th>
                            <th>Total</th>
                            <th>Met</th>
                            <th>Breached</th>
                            <th>Compliance Rate</th>
                            <th>Performance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {slaData.map((item) => (
                            <tr key={item.category}>
                              <td>{item.category}</td>
                              <td>{item.total}</td>
                              <td style={{ color: 'var(--color-success-600)' }}>{item.met}</td>
                              <td style={{ color: 'var(--color-danger-600)' }}>{item.breached}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    item.compliance_rate >= 0.9
                                      ? 'badge-success'
                                      : item.compliance_rate >= 0.7
                                      ? 'badge-warning'
                                      : 'badge-danger'
                                  }`}
                                >
                                  {formatPercent(item.compliance_rate)}
                                </span>
                              </td>
                              <td>
                                <div className="progress-bar">
                                  <div
                                    className={`progress-bar-fill ${
                                      item.compliance_rate >= 0.9
                                        ? 'progress-success'
                                        : item.compliance_rate >= 0.7
                                        ? 'progress-warning'
                                        : 'progress-danger'
                                    }`}
                                    style={{ width: `${item.compliance_rate * 100}%` }}
                                  />
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Agent Performance Report */}
          {activeTab === 'agents' && (
            <div>
              {/* Summary Cards */}
              <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-primary-100)', color: 'var(--color-primary-600)' }}>
                    <Users size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Active Agents</span>
                    <span className="stat-value">{agentData.length}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-success-100)', color: 'var(--color-success-600)' }}>
                    <CheckCircle size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Total Resolved</span>
                    <span className="stat-value">{agentTotals.totalResolved}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon" style={{ backgroundColor: 'var(--color-warning-100)', color: 'var(--color-warning-600)' }}>
                    <Clock size={24} />
                  </div>
                  <div className="stat-content">
                    <span className="stat-label">Avg Resolution Time</span>
                    <span className="stat-value">{agentTotals.avgResolutionHours.toFixed(1)}h</span>
                  </div>
                </div>
              </div>

              {/* Agent Table */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Agent Performance</h3>
                </div>
                <div className="card-body">
                  {agentData.length === 0 ? (
                    <p className="text-muted" style={{ textAlign: 'center', padding: 'var(--spacing-4)' }}>
                      No agent performance data available for the selected period.
                    </p>
                  ) : (
                    <div className="table-container">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Agent</th>
                            <th>Resolved</th>
                            <th>Avg Resolution Time</th>
                            <th>Avg Rating</th>
                            <th>SLA Compliance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {agentData
                            .sort((a, b) => b.total_resolved - a.total_resolved)
                            .map((agent) => (
                              <tr key={agent.agent_id}>
                                <td>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                                    <div
                                      className="avatar"
                                      style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '50%',
                                        backgroundColor: 'var(--color-primary-100)',
                                        color: 'var(--color-primary-600)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: 'var(--font-size-sm)',
                                        fontWeight: 'var(--font-weight-medium)',
                                      }}
                                    >
                                      {agent.agent_name.charAt(0)}
                                    </div>
                                    {agent.agent_name}
                                  </div>
                                </td>
                                <td>{agent.total_resolved}</td>
                                <td>{agent.avg_resolution_hours.toFixed(1)} hours</td>
                                <td>
                                  {agent.avg_rating !== null ? (
                                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
                                      <span style={{ color: 'var(--color-warning-500)' }}>★</span>
                                      {agent.avg_rating.toFixed(1)}
                                    </span>
                                  ) : (
                                    <span className="text-muted">No ratings</span>
                                  )}
                                </td>
                                <td>
                                  <span
                                    className={`badge ${
                                      agent.sla_compliance_rate >= 0.9
                                        ? 'badge-success'
                                        : agent.sla_compliance_rate >= 0.7
                                        ? 'badge-warning'
                                        : 'badge-danger'
                                    }`}
                                  >
                                    {formatPercent(agent.sla_compliance_rate)}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
