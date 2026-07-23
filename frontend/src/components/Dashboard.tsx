import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  FileText,
  AlertCircle,
  Clock,
  CheckCircle,
  Activity,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { DashboardKPIs, DashboardCharts, RequestListItem } from '../types';
import { getDashboardKPIs, getDashboardCharts, getRecentRequests } from '../api-client';

interface ChartItem {
  label: string;
  value: number;
  color?: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [charts, setCharts] = useState<DashboardCharts | null>(null);
  const [recentRequests, setRecentRequests] = useState<RequestListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getDashboardKPIs(),
      getDashboardCharts(7),
      getRecentRequests(10),
    ])
      .then(([kpisData, chartsData, requestsData]) => {
        setKpis(kpisData);
        setCharts(chartsData);
        setRecentRequests(requestsData as unknown as RequestListItem[]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatStatusLabel = (status: string) => {
    return status.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  };

  if (loading) {
    return (
      <>
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Overview of service request activity</p>
          </div>
        </div>
        <div className="page-content">
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p className="loading-text">Loading dashboard...</p>
          </div>
        </div>
      </>
    );
  }

  const totalRequests = charts?.status_distribution.reduce((sum: number, item: ChartItem) => sum + item.value, 0) || 0;

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of service request activity</p>
        </div>
        <div className="page-actions">
          <Link to="/requests/new" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      <div className="page-content">
        {/* Quick Actions */}
        <div className="quick-actions">
          <Link to="/requests/new" className="quick-action-btn">
            <div className="quick-action-icon primary">
              <Plus />
            </div>
            <span className="quick-action-text">New Request</span>
          </Link>
          <Link to="/my-requests" className="quick-action-btn">
            <div className="quick-action-icon success">
              <FileText />
            </div>
            <span className="quick-action-text">My Requests</span>
          </Link>
          <Link to="/requests?assigned_to_id=unassigned" className="quick-action-btn">
            <div className="quick-action-icon warning">
              <Users />
            </div>
            <span className="quick-action-text">Unassigned</span>
          </Link>
          <Link to="/requests?sla_status=overdue" className="quick-action-btn">
            <div className="quick-action-icon danger">
              <AlertCircle />
            </div>
            <span className="quick-action-text">Overdue</span>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-card-header">
              <span className="kpi-label">Open Requests</span>
              <div className="kpi-icon primary">
                <FileText />
              </div>
            </div>
            <div className="kpi-value">{kpis?.open_requests || 0}</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-card-header">
              <span className="kpi-label">Pending</span>
              <div className="kpi-icon warning">
                <Clock />
              </div>
            </div>
            <div className="kpi-value">{kpis?.pending_requests || 0}</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-card-header">
              <span className="kpi-label">Resolved Today</span>
              <div className="kpi-icon success">
                <CheckCircle />
              </div>
            </div>
            <div className="kpi-value">{kpis?.resolved_today || 0}</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-card-header">
              <span className="kpi-label">Avg Resolution Time</span>
              <div className="kpi-icon primary">
                <Activity />
              </div>
            </div>
            <div className="kpi-value">{kpis?.avg_resolution_time_hours || 0}h</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-card-header">
              <span className="kpi-label">SLA Compliance</span>
              <div className="kpi-icon success">
                <TrendingUp />
              </div>
            </div>
            <div className="kpi-value">{kpis?.sla_compliance_rate || 0}%</div>
          </div>

          <div className="kpi-card">
            <div className="kpi-card-header">
              <span className="kpi-label">Overdue</span>
              <div className="kpi-icon danger">
                <AlertCircle />
              </div>
            </div>
            <div className="kpi-value">{kpis?.overdue_requests || 0}</div>
          </div>
        </div>

        {/* Charts Section */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-6)', marginBottom: 'var(--spacing-8)' }}>
          {/* Status Distribution */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Request by Status</h3>
            </div>
            <div className="chart-container">
              <div className="donut-chart">
                <svg viewBox="0 0 100 100">
                  {charts?.status_distribution.reduce((acc: { elements: React.ReactNode[]; prevPercentage: number }, item: ChartItem, index: number) => {
                    const percentage = totalRequests > 0 ? (item.value / totalRequests) * 100 : 0;
                    const prevPercentage = acc.prevPercentage;
                    const offset = 25 - prevPercentage;
                    
                    if (item.value > 0) {
                      acc.elements.push(
                        <circle
                          key={index}
                          cx="50"
                          cy="50"
                          r="40"
                          fill="transparent"
                          stroke={item.color || '#94a3b8'}
                          strokeWidth="20"
                          strokeDasharray={`${percentage} ${100 - percentage}`}
                          strokeDashoffset={offset}
                          transform="rotate(-90 50 50)"
                        />
                      );
                    }
                    acc.prevPercentage += percentage;
                    return acc;
                  }, { elements: [] as React.ReactNode[], prevPercentage: 0 }).elements}
                </svg>
                <div className="donut-chart-center">
                  <div className="donut-chart-value">{totalRequests}</div>
                  <div className="donut-chart-label">Total</div>
                </div>
              </div>
              <div className="chart-legend">
                {charts?.status_distribution.map((item: ChartItem, index: number) => (
                  <div key={index} className="chart-legend-item">
                    <div
                      className="chart-legend-dot"
                      style={{ backgroundColor: item.color || '#94a3b8' }}
                    ></div>
                    <span>{formatStatusLabel(item.label)}: {item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Trend Chart */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Request Volume (7 Days)</h3>
            </div>
            <div className="chart-container">
              <div className="bar-chart">
                {charts?.trend_data.map((item: ChartItem, index: number) => {
                  const maxValue = Math.max(...(charts?.trend_data.map((d: ChartItem) => d.value) || [1]));
                  const height = maxValue > 0 ? (item.value / maxValue) * 150 : 0;
                  const dayLabel = new Date(item.label).toLocaleDateString('en-US', { weekday: 'short' });
                  
                  return (
                    <div key={index} className="bar-chart-bar">
                      <div
                        className="bar-chart-fill"
                        style={{ height: `${height}px` }}
                        title={`${item.value} requests`}
                      ></div>
                      <div className="bar-chart-label">{dayLabel}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Requests Table */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Recent Requests</h3>
            <Link to="/requests" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Subject</th>
                  <th>Requester</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assigned To</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map((request: RequestListItem) => (
                  <tr
                    key={request.id}
                    className="clickable"
                    onClick={() => navigate(`/requests/${request.id}`)}
                  >
                    <td className="primary">{request.request_number}</td>
                    <td className="truncate" style={{ maxWidth: '250px' }}>{request.subject}</td>
                    <td>
                      {request.requester
                        ? `${request.requester.first_name} ${request.requester.last_name}`
                        : '-'}
                    </td>
                    <td>
                      <span className={`badge badge-${request.status}`}>
                        {formatStatusLabel(request.status)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${request.priority}`}>
                        {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                      </span>
                    </td>
                    <td>
                      {request.assigned_to
                        ? `${request.assigned_to.first_name} ${request.assigned_to.last_name}`
                        : <span style={{ color: 'var(--color-gray-400)' }}>Unassigned</span>}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(request.created_at)}</td>
                  </tr>
                ))}
                {recentRequests.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 'var(--spacing-8)' }}>
                      <div className="empty-state">
                        <div className="empty-state-icon">
                          <FileText />
                        </div>
                        <p className="empty-state-title">No requests yet</p>
                        <p className="empty-state-text">Create your first request to get started</p>
                        <Link to="/requests/new" className="btn btn-primary">
                          <Plus size={18} />
                          New Request
                        </Link>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
