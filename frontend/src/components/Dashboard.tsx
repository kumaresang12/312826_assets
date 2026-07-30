import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  AlertCircle,
  CheckCircle,
  Clock,
  PlusCircle,
  List,
  FileBarChart,
  ExternalLink,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { DashboardStats, ServiceRequest } from '../types';
import { getDashboardStats, getRequests } from '../api-client';

const STATUS_COLORS: Record<string, string> = {
  new: '#3b82f6',
  assigned: '#8b5cf6',
  in_progress: '#f59e0b',
  pending: '#ef4444',
  resolved: '#10b981',
  closed: '#6b7280',
};

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentRequests, setRecentRequests] = useState<ServiceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsData, requestsData] = await Promise.all([
          getDashboardStats(),
          getRequests({ page: 1, per_page: 5, sort_by: 'created_at', sort_order: 'desc' }),
        ]);
        setStats(statsData);
        setRecentRequests(requestsData.items);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (!stats) {
    return <div>Failed to load dashboard data</div>;
  }

  // Prepare chart data
  const pieData = Object.entries(stats.status_distribution)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({
      name: STATUS_LABELS[key] || key,
      value,
      color: STATUS_COLORS[key] || '#6b7280',
    }));

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <FileText size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total Requests</div>
            <div className="kpi-value">{stats.total_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon orange">
            <AlertCircle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Open Requests</div>
            <div className="kpi-value">{stats.open_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <CheckCircle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value">{stats.resolved_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon purple">
            <Clock size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Avg. Resolution Time</div>
            <div className="kpi-value">{stats.avg_resolution_time} hrs</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Status Distribution */}
        <div className="chart-card">
          <h3 className="chart-card-title">Requests by Status</h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [`${value} requests`, name]}
                />
                <Legend
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  formatter={(value) => <span style={{ color: 'var(--color-gray-700)' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Requests Trend */}
        <div className="chart-card">
          <h3 className="chart-card-title">Requests Trend (Last 7 Days)</h3>
          <div style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.requests_by_day}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-gray-200)" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--color-gray-500)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--color-gray-200)' }}
                />
                <YAxis
                  tick={{ fill: 'var(--color-gray-500)', fontSize: 12 }}
                  axisLine={{ stroke: 'var(--color-gray-200)' }}
                />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="new"
                  name="New"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ fill: '#3b82f6', strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ fill: '#10b981', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Actions & Recent Requests */}
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 'var(--space-6)' }}>
        {/* Quick Actions */}
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 'var(--space-4)' }}>Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <Link to="/requests/new" className="btn btn-primary" style={{ justifyContent: 'flex-start' }}>
              <PlusCircle size={18} />
              New Request
            </Link>
            <Link to="/requests" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <List size={18} />
              View All Requests
            </Link>
            <Link to="/reports" className="btn btn-secondary" style={{ justifyContent: 'flex-start' }}>
              <FileBarChart size={18} />
              Generate Report
            </Link>
          </div>
        </div>

        {/* Recent Requests */}
        <div className="recent-requests">
          <div className="recent-requests-header">
            <h3 className="recent-requests-title">Recent Requests</h3>
            <Link to="/requests" className="btn btn-ghost btn-sm">
              View All
              <ExternalLink size={14} />
            </Link>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((request) => (
                <tr key={request.id}>
                  <td>
                    <Link to={`/requests/${request.id}`} style={{ fontWeight: 500 }}>
                      {request.id}
                    </Link>
                  </td>
                  <td style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {request.title}
                  </td>
                  <td>
                    <span className={`badge badge-status-${request.status}`}>
                      {STATUS_LABELS[request.status] || request.status}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-priority-${request.priority}`}>
                      {request.priority}
                    </span>
                  </td>
                  <td style={{ color: 'var(--color-gray-500)' }}>
                    {formatRelativeTime(request.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
