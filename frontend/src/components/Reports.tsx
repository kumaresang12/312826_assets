/**
 * Reports Screen Component
 * Shows analytics and reports for admins
 */

import { useState, useEffect } from 'react';
import {
  Download,
  Calendar,
  TrendingUp,
  Users,
  BarChart3,
  PieChart,
  FileText,
  Clock,
  CheckCircle,
  Star,
} from 'lucide-react';
import type { ReportData, RequestTrend } from '../types';
import { getFullReport, getRequestTrends } from '../api-client';

const statusColors: Record<string, string> = {
  'New': '#3b82f6',
  'In Progress': '#f59e0b',
  'Pending': '#eab308',
  'Resolved': '#22c55e',
  'Closed': '#6b7280',
};

const categoryColors: string[] = [
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#f59e0b',
  '#22c55e',
];

export default function Reports() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [trends, setTrends] = useState<RequestTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d');

  useEffect(() => {
    loadReportData();
  }, [dateRange]);

  const loadReportData = async () => {
    setLoading(true);
    try {
      const days = dateRange === '7d' ? 7 : dateRange === '30d' ? 30 : 90;
      const [reportData, trendData] = await Promise.all([
        getFullReport(),
        getRequestTrends(days),
      ]);
      setReport(reportData);
      setTrends(trendData);
    } catch (error) {
      console.error('Failed to load report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatResolutionTime = (hours: number) => {
    if (hours < 24) return `${hours.toFixed(1)} hours`;
    return `${(hours / 24).toFixed(1)} days`;
  };

  if (loading || !report) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
        <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  const totalStatus = report.status_distribution.reduce((sum, s) => sum + s.count, 0);
  let cumulativePercent = 0;
  const statusSegments = report.status_distribution.map(s => {
    const start = cumulativePercent;
    cumulativePercent += s.percentage;
    return { ...s, start, end: cumulativePercent };
  });

  const conicGradient = statusSegments.length > 0
    ? `conic-gradient(${statusSegments.map(s => 
        `${statusColors[s.status] || '#ccc'} ${s.start}% ${s.end}%`
      ).join(', ')})`
    : 'conic-gradient(#e5e7eb 0% 100%)';

  const maxCategoryCount = Math.max(...report.category_distribution.map(c => c.count), 1);

  const maxTrend = Math.max(...trends.flatMap(t => [t.new_requests, t.resolved_requests]), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Monitor performance and track metrics</p>
        </div>
        <div className="page-actions">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginRight: 'var(--space-4)' }}>
            <Calendar size={18} style={{ color: 'var(--color-text-muted)' }} />
            <select
              className="filter-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '7d' | '30d' | '90d')}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>
          </div>
          <button className="btn btn-outline">
            <Download size={18} />
            Export Report
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <FileText size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total Requests</div>
            <div className="kpi-value">{report.kpis.total_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon orange">
            <Clock size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Open Requests</div>
            <div className="kpi-value">{report.kpis.open_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <CheckCircle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value">{report.kpis.resolved_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon purple">
            <TrendingUp size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">SLA Compliance</div>
            <div className="kpi-value">{report.kpis.sla_compliance_rate.toFixed(1)}%</div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        {/* Request Volume Chart */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <BarChart3 size={20} />
              Request Volume
            </h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-1)', height: '200px', paddingBottom: 'var(--space-6)' }}>
              {trends.map((t, idx) => (
                <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '160px' }}>
                    <div 
                      style={{ 
                        width: '12px', 
                        height: `${(t.new_requests / maxTrend) * 100}%`, 
                        background: 'var(--color-primary-500)',
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                        minHeight: '4px',
                      }} 
                      title={`New: ${t.new_requests}`}
                    />
                    <div 
                      style={{ 
                        width: '12px', 
                        height: `${(t.resolved_requests / maxTrend) * 100}%`, 
                        background: 'var(--color-success-500)',
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                        minHeight: '4px',
                      }} 
                      title={`Resolved: ${t.resolved_requests}`}
                    />
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', transform: 'rotate(-45deg)', whiteSpace: 'nowrap' }}>
                    {new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>
              ))}
            </div>
            <div className="chart-legend" style={{ justifyContent: 'center' }}>
              <div className="chart-legend-item">
                <div className="chart-legend-dot" style={{ background: 'var(--color-primary-500)' }} />
                New Requests
              </div>
              <div className="chart-legend-item">
                <div className="chart-legend-dot" style={{ background: 'var(--color-success-500)' }} />
                Resolved
              </div>
            </div>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
              <PieChart size={20} />
              Status Distribution
            </h2>
          </div>
          <div className="card-body">
            <div className="donut-chart">
              <div className="donut-visual" style={{ 
                background: conicGradient,
                borderRadius: '50%',
                position: 'relative',
                width: '180px',
                height: '180px',
              }}>
                <div style={{
                  position: 'absolute',
                  inset: '30%',
                  background: 'white',
                  borderRadius: '50%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <span className="donut-center-value">{totalStatus}</span>
                  <span className="donut-center-label">Total</span>
                </div>
              </div>
              <div className="chart-legend" style={{ flexDirection: 'column', gap: 'var(--space-2)' }}>
                {report.status_distribution.map(s => (
                  <div key={s.status} className="chart-legend-item">
                    <div 
                      className="chart-legend-dot" 
                      style={{ background: statusColors[s.status] || '#ccc' }} 
                    />
                    <span>{s.status}</span>
                    <span style={{ marginLeft: 'auto', fontWeight: 500 }}>{s.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        {/* Category Distribution */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Requests by Category</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {report.category_distribution.map((cat, idx) => (
                <div key={cat.category}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                    <span style={{ fontSize: 'var(--font-size-sm)' }}>{cat.category}</span>
                    <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500 }}>{cat.count} ({cat.percentage}%)</span>
                  </div>
                  <div className="progress-bar" style={{ height: '8px' }}>
                    <div 
                      className="progress-bar-fill" 
                      style={{ 
                        width: `${(cat.count / maxCategoryCount) * 100}%`,
                        background: categoryColors[idx % categoryColors.length],
                      }} 
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Resolution Time */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Resolution Time</h2>
          </div>
          <div className="card-body">
            <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
              <div style={{ 
                fontSize: 'var(--font-size-4xl)', 
                fontWeight: 700, 
                color: 'var(--color-primary-600)',
                marginBottom: 'var(--space-2)',
              }}>
                {formatResolutionTime(report.kpis.avg_resolution_time_hours)}
              </div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                Average Resolution Time
              </div>
            </div>
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: 'var(--space-4)',
              paddingTop: 'var(--space-4)',
              borderTop: '1px solid var(--color-border)',
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, color: 'var(--color-success-600)' }}>
                  4h
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                  First Response
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, color: 'var(--color-primary-600)' }}>
                  {report.kpis.sla_compliance_rate.toFixed(0)}%
                </div>
                <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                  SLA Compliance
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Agent Performance */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Users size={20} />
            Agent Performance
          </h2>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>Assigned</th>
                <th>Resolved</th>
                <th>Avg. Resolution Time</th>
                <th>Satisfaction Score</th>
              </tr>
            </thead>
            <tbody>
              {report.agent_performance.map(agent => (
                <tr key={agent.agent_id}>
                  <td style={{ fontWeight: 500 }}>{agent.agent_name}</td>
                  <td>{agent.assigned_count}</td>
                  <td>{agent.resolved_count}</td>
                  <td>{formatResolutionTime(agent.avg_resolution_hours)}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <Star size={14} style={{ color: '#f59e0b', fill: '#f59e0b' }} />
                      {agent.satisfaction_score.toFixed(1)}
                    </div>
                  </td>
                </tr>
              ))}
              {report.agent_performance.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--color-text-muted)' }}>
                    No agent data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
