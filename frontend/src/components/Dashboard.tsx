import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket,
  CheckCircle,
  Clock,
  BarChart3,
  Plus,
  List,
  FileText,
  ChevronRight,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { getDashboard } from '../api-client';
import type { DashboardData, User, ServiceRequest, RequestStatus } from '../types';

interface DashboardProps {
  user: User;
}

const STATUS_COLORS: Record<RequestStatus, string> = {
  open: '#3b82f6',
  in_progress: '#f59e0b',
  pending: '#f97316',
  resolved: '#22c55e',
  closed: '#6b7280',
};

const STATUS_LABELS: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function Dashboard({ user }: DashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboardData = await getDashboard(user.id, user.role);
        setData(dashboardData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user.id, user.role]);

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="empty-state">
        <p className="text-error">{error || 'Failed to load dashboard'}</p>
      </div>
    );
  }

  const pieData = data.status_distribution
    .filter((s) => s.count > 0)
    .map((s) => ({
      name: STATUS_LABELS[s.status],
      value: s.count,
      color: STATUS_COLORS[s.status],
    }));

  const trendData = data.trends.slice(-14).map((t) => ({
    date: new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Created: t.created,
    Resolved: t.resolved,
  }));

  return (
    <div>
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <Ticket size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total Requests</div>
            <div className="kpi-value">{data.kpis.total_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon yellow">
            <Clock size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Open Requests</div>
            <div className="kpi-value">{data.kpis.open_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <CheckCircle size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value">{data.kpis.resolved_requests}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon gray">
            <BarChart3 size={24} />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Avg. Resolution Time</div>
            <div className="kpi-value">{data.kpis.avg_resolution_hours}h</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card mb-6">
        <div className="card-body" style={{ padding: 'var(--spacing-4)' }}>
          <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
            <Link to="/requests/new" className="btn btn-primary">
              <Plus size={16} />
              New Request
            </Link>
            {(user.role === 'agent' || user.role === 'admin') && (
              <Link to="/requests" className="btn btn-secondary">
                <List size={16} />
                View All Requests
              </Link>
            )}
            <Link to="/my-requests" className="btn btn-secondary">
              <FileText size={16} />
              My Requests
            </Link>
            {user.role === 'admin' && (
              <Link to="/reports" className="btn btn-secondary">
                <BarChart3 size={16} />
                Reports
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Status Distribution */}
        <div className="chart-container">
          <h3 className="chart-title">Status Distribution</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
              <p className="text-muted">No data available</p>
            </div>
          )}
        </div>

        {/* Request Trends */}
        <div className="chart-container">
          <h3 className="chart-title">Request Trends (Last 14 Days)</h3>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="Created"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="Resolved"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
              <p className="text-muted">No trend data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Requests */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Requests</h3>
          <Link to="/requests" className="btn btn-ghost btn-sm">
            View All
            <ChevronRight size={16} />
          </Link>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Title</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Created</th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_requests.length > 0 ? (
                data.recent_requests.map((request) => (
                  <RequestRow key={request.id} request={request} />
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center text-muted" style={{ padding: 'var(--spacing-8)' }}>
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

function RequestRow({ request }: { request: ServiceRequest }) {
  return (
    <tr className="clickable">
      <td>
        <Link to={`/requests/${request.id}`} style={{ fontWeight: 500 }}>
          {request.ticket_id}
        </Link>
      </td>
      <td className="truncate" style={{ maxWidth: 250 }}>
        {request.title}
      </td>
      <td>
        <span className={`badge badge-${request.status.replace('_', '-')}`}>
          {STATUS_LABELS[request.status]}
        </span>
      </td>
      <td>
        <span className={`badge badge-priority-${request.priority}`}>
          {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
        </span>
      </td>
      <td className="text-muted">
        {new Date(request.created_at).toLocaleDateString()}
      </td>
      <td>
        {request.assignee ? (
          `${request.assignee.first_name} ${request.assignee.last_name}`
        ) : (
          <span className="text-muted">Unassigned</span>
        )}
      </td>
    </tr>
  );
}
