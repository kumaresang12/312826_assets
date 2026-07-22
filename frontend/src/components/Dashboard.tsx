/**
 * Dashboard Screen Component
 * Shows KPIs, charts, and recent requests for agents/admins
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle,
  TrendingUp,
  Plus,
  List,
  Download,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import type { KPIMetrics, StatusDistribution, RequestTrend, ServiceRequestSummary } from '../types';
import { getKPIs, getStatusDistribution, getRequestTrends, getRequests } from '../api-client';

// Status colors for chart
const statusColors: Record<string, string> = {
  'New': '#3b82f6',
  'In Progress': '#f59e0b',
  'Pending': '#eab308',
  'Resolved': '#22c55e',
  'Closed': '#6b7280',
};

// Priority badge classes
const priorityBadgeClass: Record<string, string> = {
  'Low': 'badge-low',
  'Medium': 'badge-medium',
  'High': 'badge-high',
  'Critical': 'badge-critical',
};

// Status badge classes
const statusBadgeClass: Record<string, string> = {
  'New': 'badge-new',
  'In Progress': 'badge-in-progress',
  'Pending': 'badge-pending',
  'Resolved': 'badge-resolved',
  'Closed': 'badge-closed',
};

export default function Dashboard() {
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);
  const [statusDist, setStatusDist] = useState<StatusDistribution[]>([]);
  const [trends, setTrends] = useState<RequestTrend[]>([]);
  const [recentRequests, setRecentRequests] = useState<ServiceRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [kpiData, statusData, trendData, requestData] = await Promise.all([
        getKPIs(),
        getStatusDistribution(),
        getRequestTrends(7),
        getRequests({ page_size: 5, sort_by: 'created_at', sort_order: 'desc' }),
      ]);
      setKpis(kpiData);
      setStatusDist(statusData);
      setTrends(trendData);
      setRecentRequests(requestData);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    return `${diffDays} days ago`;
  };

  const formatResolutionTime = (hours: number) => {
    if (hours < 24) return `${hours.toFixed(1)} hours`;
    return `${(hours / 24).toFixed(1)} days`;
  };

  // Calculate donut chart
  const total = statusDist.reduce((sum, s) => sum + s.count, 0);
  let cumulativePercentage = 0;
  const segments = statusDist.map(s => {
    const start = cumulativePercentage;
    cumulativePercentage += s.percentage;
    return { ...s, start, end: cumulativePercentage };
  });

  // Create conic gradient for donut
  const conicGradient = segments.length > 0
    ? `conic-gradient(${segments.map(s => 
        `${statusColors[s.status] || '#ccc'} ${s.start}% ${s.end}%`
      ).join(', ')})`
    : 'conic-gradient(#e5e7eb 0% 100%)';

  // Calculate max for trend chart
  const maxTrend = Math.max(...trends.flatMap(t => [t.new_requests, t.resolved_requests]), 1);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
        <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your service desk performance</p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <FileText size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total Requests</div>
            <div className="kpi-value">{kpis?.total_requests || 0}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon orange">
            <Clock size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Open Requests</div>
            <div className="kpi-value">{kpis?.open_requests || 0}</div>
            <div className="kpi-trend up">
              <ArrowUpRight size={14} />
              Active
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <CheckCircle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value">{kpis?.resolved_requests || 0}</div>
            <div className="kpi-trend up">
              <ArrowUpRight size={14} />
              Completed
            </div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon purple">
            <TrendingUp size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Avg. Resolution Time</div>
            <div className="kpi-value">{formatResolutionTime(kpis?.avg_resolution_time_hours || 0)}</div>
            <div className="kpi-trend down">
              <ArrowDownRight size={14} />
              -12% from last week
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        {/* Status Distribution Donut Chart */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Status Distribution</h2>
          </div>
          <div className="card-body">
            <div className="donut-chart">
              <div className="donut-visual" style={{ 
                background: conicGradient,
                borderRadius: '50%',
                position: 'relative',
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
                  <span className="donut-center-value">{total}</span>
                  <span className="donut-center-label">Total</span>
                </div>
              </div>
              <div className="chart-legend" style={{ flexDirection: 'column', gap: 'var(--space-3)' }}>
                {statusDist.map(s => (
                  <div key={s.status} className="chart-legend-item">
                    <div 
                      className="chart-legend-dot" 
                      style={{ background: statusColors[s.status] || '#ccc' }} 
                    />
                    <span>{s.status}</span>
                    <span style={{ marginLeft: 'auto', fontWeight: 500 }}>{s.count} ({s.percentage}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Request Trends Bar Chart */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Request Trends (Last 7 Days)</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 'var(--space-2)', height: '200px' }}>
              {trends.map((t, idx) => (
                <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-1)' }}>
                  <div style={{ display: 'flex', gap: '2px', alignItems: 'flex-end', height: '160px' }}>
                    <div 
                      style={{ 
                        width: '16px', 
                        height: `${(t.new_requests / maxTrend) * 100}%`, 
                        background: 'var(--color-primary-500)',
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                        minHeight: '4px',
                      }} 
                      title={`New: ${t.new_requests}`}
                    />
                    <div 
                      style={{ 
                        width: '16px', 
                        height: `${(t.resolved_requests / maxTrend) * 100}%`, 
                        background: 'var(--color-success-500)',
                        borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0',
                        minHeight: '4px',
                      }} 
                      title={`Resolved: ${t.resolved_requests}`}
                    />
                  </div>
                  <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                    {new Date(t.date).toLocaleDateString('en-US', { weekday: 'short' })}
                  </span>
                </div>
              ))}
            </div>
            <div className="chart-legend" style={{ marginTop: 'var(--space-4)', justifyContent: 'center' }}>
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
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
        <Link to="/requests/new" className="btn btn-primary">
          <Plus size={18} />
          New Request
        </Link>
        <Link to="/requests" className="btn btn-secondary">
          <List size={18} />
          View All
        </Link>
        <button className="btn btn-outline">
          <Download size={18} />
          Export Report
        </button>
      </div>

      {/* Recent Requests Table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Requests</h2>
          <Link to="/requests" className="btn btn-sm btn-outline">View All</Link>
        </div>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Title</th>
                <th>Requester</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map(request => (
                <tr key={request.id}>
                  <td>
                    <Link to={`/requests/${request.id}`} className="table-link">
                      {request.id}
                    </Link>
                  </td>
                  <td style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {request.title}
                  </td>
                  <td>{request.requester_name}</td>
                  <td>
                    <span className={`badge ${statusBadgeClass[request.status]}`}>
                      {request.status}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${priorityBadgeClass[request.priority]}`}>
                      {request.priority}
                    </span>
                  </td>
                  <td style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                    {formatTimeAgo(request.created_at)}
                  </td>
                </tr>
              ))}
              {recentRequests.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--color-text-muted)' }}>
                    No requests found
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
