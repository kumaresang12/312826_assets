import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Clock,
  CheckCircle,
  Users,
  FileText,
} from 'lucide-react';
import type { ReportSummary, AgentPerformance, DashboardCharts } from '../types';
import { getReportSummary, getAgentPerformance, getVolumeReport } from '../api-client';

type DatePreset = 'today' | 'yesterday' | 'last7days' | 'last30days' | 'thisMonth' | 'lastMonth' | 'custom';

interface ChartItem {
  label: string;
  value: number;
  color?: string;
}

export default function Reports() {
  const [datePreset, setDatePreset] = useState<DatePreset>('last30days');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [agentPerformance, setAgentPerformance] = useState<AgentPerformance[]>([]);
  const [volumeData, setVolumeData] = useState<DashboardCharts | null>(null);
  const [loading, setLoading] = useState(true);

  const getDateRange = (preset: DatePreset): { start: string; end: string } => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (preset) {
      case 'today':
        return {
          start: today.toISOString(),
          end: new Date(today.getTime() + 86400000 - 1).toISOString(),
        };
      case 'yesterday': {
        const yesterday = new Date(today.getTime() - 86400000);
        return {
          start: yesterday.toISOString(),
          end: new Date(yesterday.getTime() + 86400000 - 1).toISOString(),
        };
      }
      case 'last7days':
        return {
          start: new Date(today.getTime() - 7 * 86400000).toISOString(),
          end: now.toISOString(),
        };
      case 'last30days':
        return {
          start: new Date(today.getTime() - 30 * 86400000).toISOString(),
          end: now.toISOString(),
        };
      case 'thisMonth':
        return {
          start: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
          end: now.toISOString(),
        };
      case 'lastMonth': {
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        return {
          start: lastMonthStart.toISOString(),
          end: lastMonthEnd.toISOString(),
        };
      }
      case 'custom':
        return { start: startDate, end: endDate };
      default:
        return { start: '', end: '' };
    }
  };

  useEffect(() => {
    const { start, end } = getDateRange(datePreset);
    if (!start || !end) return;

    setLoading(true);
    Promise.all([
      getReportSummary(start, end),
      getAgentPerformance(start, end),
      getVolumeReport(30),
    ])
      .then(([summaryData, agentData, volumeDataResult]) => {
        setSummary(summaryData);
        setAgentPerformance(agentData);
        setVolumeData(volumeDataResult);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [datePreset, startDate, endDate]);

  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  const formatHours = (hours: number) => {
    if (hours < 1) {
      return `${Math.round(hours * 60)} min`;
    }
    if (hours < 24) {
      return `${hours.toFixed(1)} hrs`;
    }
    return `${(hours / 24).toFixed(1)} days`;
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Analytics and performance metrics</p>
        </div>
        <div className="page-actions" style={{ display: 'flex', gap: 'var(--spacing-3)', alignItems: 'center' }}>
          <select
            className="form-select"
            value={datePreset}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setDatePreset(e.target.value as DatePreset)}
            style={{ minWidth: '160px' }}
          >
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="last7days">Last 7 Days</option>
            <option value="last30days">Last 30 Days</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
            <option value="custom">Custom Range</option>
          </select>

          {datePreset === 'custom' && (
            <>
              <input
                type="date"
                className="form-input"
                value={startDate.split('T')[0] || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStartDate(e.target.value ? new Date(e.target.value).toISOString() : '')}
                style={{ width: 'auto' }}
              />
              <span style={{ color: 'var(--color-gray-500)' }}>to</span>
              <input
                type="date"
                className="form-input"
                value={endDate.split('T')[0] || ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEndDate(e.target.value ? new Date(e.target.value).toISOString() : '')}
                style={{ width: 'auto' }}
              />
            </>
          )}
        </div>
      </div>

      <div className="page-content">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p className="loading-text">Loading reports...</p>
          </div>
        ) : (
          <>
            {/* KPI Summary Cards */}
            <div className="kpi-grid">
              <div className="kpi-card">
                <div className="kpi-card-header">
                  <span className="kpi-label">Total Requests</span>
                  <div className="kpi-icon primary">
                    <FileText />
                  </div>
                </div>
                <div className="kpi-value">{formatNumber(summary?.total_requests || 0)}</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card-header">
                  <span className="kpi-label">Resolved</span>
                  <div className="kpi-icon success">
                    <CheckCircle />
                  </div>
                </div>
                <div className="kpi-value">{formatNumber(summary?.resolved_requests || 0)}</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card-header">
                  <span className="kpi-label">Avg Resolution Time</span>
                  <div className="kpi-icon primary">
                    <Clock />
                  </div>
                </div>
                <div className="kpi-value">{formatHours(summary?.avg_resolution_time_hours || 0)}</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card-header">
                  <span className="kpi-label">Avg First Response</span>
                  <div className="kpi-icon warning">
                    <Clock />
                  </div>
                </div>
                <div className="kpi-value">{formatHours(summary?.avg_first_response_time_hours || 0)}</div>
              </div>

              <div className="kpi-card">
                <div className="kpi-card-header">
                  <span className="kpi-label">SLA Compliance</span>
                  <div className="kpi-icon success">
                    <TrendingUp />
                  </div>
                </div>
                <div className="kpi-value">{summary?.sla_compliance_rate || 0}%</div>
              </div>
            </div>

            {/* Charts Section */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-6)', marginBottom: 'var(--spacing-8)' }}>
              {/* Volume Over Time */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Request Volume</h3>
                </div>
                <div className="chart-container">
                  {volumeData && (
                    <div className="bar-chart" style={{ height: '200px' }}>
                      {volumeData.trend_data.slice(-14).map((item: ChartItem, index: number) => {
                        const maxValue = Math.max(...volumeData.trend_data.slice(-14).map((d: ChartItem) => d.value), 1);
                        const height = (item.value / maxValue) * 150;
                        const dayLabel = new Date(item.label).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                        
                        return (
                          <div key={index} className="bar-chart-bar">
                            <div
                              className="bar-chart-fill"
                              style={{ height: `${height}px` }}
                              title={`${item.value} requests`}
                            ></div>
                            <div className="bar-chart-label" style={{ fontSize: '10px' }}>{dayLabel}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Status Distribution */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Status Distribution</h3>
                </div>
                <div className="chart-container">
                  {volumeData && (
                    <>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                        {volumeData.status_distribution.map((item: ChartItem, index: number) => {
                          const total = volumeData.status_distribution.reduce((sum: number, i: ChartItem) => sum + i.value, 0);
                          const percentage = total > 0 ? (item.value / total) * 100 : 0;
                          
                          return (
                            <div key={index}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--spacing-1)' }}>
                                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-700)', textTransform: 'capitalize' }}>
                                  {item.label.replace('_', ' ')}
                                </span>
                                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)' }}>
                                  {item.value} ({percentage.toFixed(0)}%)
                                </span>
                              </div>
                              <div style={{ height: '8px', background: 'var(--color-gray-100)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                                <div
                                  style={{
                                    height: '100%',
                                    width: `${percentage}%`,
                                    background: item.color || 'var(--color-primary-500)',
                                    borderRadius: 'var(--radius-full)',
                                    transition: 'width 0.3s ease',
                                  }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Agent Performance Table */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Users size={20} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                  Agent Performance
                </h3>
              </div>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Agent</th>
                      <th style={{ textAlign: 'right' }}>Requests Handled</th>
                      <th style={{ textAlign: 'right' }}>Resolved</th>
                      <th style={{ textAlign: 'right' }}>Avg Resolution</th>
                      <th style={{ textAlign: 'right' }}>Avg First Response</th>
                      <th style={{ textAlign: 'right' }}>SLA Compliance</th>
                      <th style={{ textAlign: 'right' }}>Current Open</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agentPerformance.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
                          <p style={{ color: 'var(--color-gray-500)' }}>No agent data available for this period</p>
                        </td>
                      </tr>
                    ) : (
                      agentPerformance.map((agent: AgentPerformance) => (
                        <tr key={agent.agent.id}>
                          <td className="primary">
                            {agent.agent.first_name} {agent.agent.last_name}
                          </td>
                          <td style={{ textAlign: 'right' }}>{formatNumber(agent.requests_handled)}</td>
                          <td style={{ textAlign: 'right' }}>{formatNumber(agent.resolved)}</td>
                          <td style={{ textAlign: 'right' }}>{formatHours(agent.avg_resolution_time_hours)}</td>
                          <td style={{ textAlign: 'right' }}>{formatHours(agent.avg_first_response_time_hours)}</td>
                          <td style={{ textAlign: 'right' }}>
                            <span
                              className={`badge ${
                                agent.sla_compliance_rate >= 90
                                  ? 'badge-on_track'
                                  : agent.sla_compliance_rate >= 70
                                  ? 'badge-at_risk'
                                  : 'badge-overdue'
                              }`}
                            >
                              {agent.sla_compliance_rate}%
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {agent.current_open > 0 ? (
                              <span className="badge badge-open">{agent.current_open}</span>
                            ) : (
                              <span style={{ color: 'var(--color-gray-400)' }}>0</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
