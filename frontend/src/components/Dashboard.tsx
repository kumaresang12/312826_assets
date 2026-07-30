import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';
import {
  Bell,
  Users,
  Clock,
  Tag,
  FileText,
  CheckCircle,
  AlertCircle,
  Loader,
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart
} from 'lucide-react';
import { getDashboardStats, getAgentStats, getRequests } from '../api-client';
import type { DashboardStats, AgentStats, ServiceRequest } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPie,
  Pie,
  Cell
} from 'recharts';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (!stats) {
    return <div>Failed to load dashboard data</div>;
  }

  // Prepare chart data
  const statusData = Object.entries(stats.requests_by_status).map(([name, value]) => ({
    name: name.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    value
  }));

  const categoryData = Object.entries(stats.requests_by_category).map(([name, value]) => ({
    name,
    value
  }));

  const priorityData = Object.entries(stats.requests_by_priority).map(([name, value]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value
  }));

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">Overview of your service request system</p>
          </div>
          <Link to="/requests/new" className="btn btn-primary">
            <FileText size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="shortcuts-grid">
        <Link to="/settings/notifications" className="shortcut-card">
          <div className="shortcut-icon primary">
            <Bell />
          </div>
          <div className="shortcut-content">
            <h3>Manage Notifications</h3>
            <p>Configure notification preferences</p>
          </div>
        </Link>
        <Link to="/settings/users" className="shortcut-card">
          <div className="shortcut-icon info">
            <Users />
          </div>
          <div className="shortcut-content">
            <h3>User Management</h3>
            <p>Manage users and roles</p>
          </div>
        </Link>
        <Link to="/settings/sla" className="shortcut-card">
          <div className="shortcut-icon warning">
            <Clock />
          </div>
          <div className="shortcut-content">
            <h3>SLA Configuration</h3>
            <p>Set up SLA rules</p>
          </div>
        </Link>
        <Link to="/settings/categories" className="shortcut-card">
          <div className="shortcut-icon success">
            <Tag />
          </div>
          <div className="shortcut-content">
            <h3>Categories</h3>
            <p>Manage request categories</p>
          </div>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon primary">
              <FileText />
            </div>
          </div>
          <div className="stat-value">{stats.total_requests}</div>
          <div className="stat-label">Total Requests</div>
          <div className="stat-trend up">
            <TrendingUp size={14} />
            <span>12% from last month</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon warning">
              <Loader />
            </div>
          </div>
          <div className="stat-value">{stats.open_requests + stats.in_progress_requests}</div>
          <div className="stat-label">Open Requests</div>
          <div className="stat-trend down">
            <TrendingDown size={14} />
            <span>8% from last week</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon success">
              <CheckCircle />
            </div>
          </div>
          <div className="stat-value">{stats.resolved_requests}</div>
          <div className="stat-label">Resolved</div>
          <div className="stat-trend up">
            <TrendingUp size={14} />
            <span>15% from last month</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon error">
              <AlertCircle />
            </div>
          </div>
          <div className="stat-value">{stats.sla_compliance_rate.toFixed(1)}%</div>
          <div className="stat-label">SLA Compliance</div>
          <div className="stat-trend up">
            <TrendingUp size={14} />
            <span>2% from last month</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="dashboard-row">
        <div className="card chart-card">
          <div className="card-header">
            <h3 className="card-title">
              <BarChart3 size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Requests by Priority
            </h3>
          </div>
          <div className="card-body" style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <h3 className="card-title">
              <PieChart size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Requests by Status
            </h3>
          </div>
          <div className="card-body" style={{ height: '280px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPie>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {statusData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPie>
            </ResponsiveContainer>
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
                </tr>
              </thead>
              <tbody>
                {categoryData.map((item, index) => (
                  <tr key={item.name}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: 12, height: 12, borderRadius: 4, background: COLORS[index % COLORS.length] }} />
                        {item.name}
                      </div>
                    </td>
                    <td>{item.value}</td>
                    <td>{((item.value / stats.total_requests) * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

function AgentDashboard() {
  const [stats, setStats] = useState<AgentStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await getAgentStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (!stats) {
    return <div>Failed to load dashboard data</div>;
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">Agent Dashboard</h1>
            <p className="page-subtitle">Your assigned requests and performance</p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon primary">
              <FileText />
            </div>
          </div>
          <div className="stat-value">{stats.assigned_count}</div>
          <div className="stat-label">Assigned to Me</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon success">
              <CheckCircle />
            </div>
          </div>
          <div className="stat-value">{stats.resolved_this_week}</div>
          <div className="stat-label">Resolved This Week</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon warning">
              <Clock />
            </div>
          </div>
          <div className="stat-value">{stats.avg_resolution_time_hours.toFixed(1)}h</div>
          <div className="stat-label">Avg Resolution Time</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon error">
              <AlertCircle />
            </div>
          </div>
          <div className="stat-value">{stats.sla_compliance_rate.toFixed(1)}%</div>
          <div className="stat-label">SLA Compliance</div>
        </div>
      </div>

      {/* Urgent and Due Today */}
      <div className="dashboard-row">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Urgent Requests</h3>
          </div>
          <div className="card-body">
            {stats.urgent_requests.length === 0 ? (
              <div className="empty-state">
                <CheckCircle />
                <p className="empty-state-title">No urgent requests</p>
                <p className="empty-state-description">Great work! You have no urgent requests at the moment.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Priority</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.urgent_requests.map((req: ServiceRequest) => (
                      <tr key={req.id}>
                        <td>
                          <Link to={`/requests/${req.id}`} className="request-title">{req.title}</Link>
                        </td>
                        <td><span className={`priority-badge ${req.priority}`}>{req.priority}</span></td>
                        <td><span className={`status-badge ${req.status}`}>{req.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Due Today</h3>
          </div>
          <div className="card-body">
            {stats.due_today.length === 0 ? (
              <div className="empty-state">
                <CheckCircle />
                <p className="empty-state-title">Nothing due today</p>
                <p className="empty-state-description">You're on track with your SLAs.</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>SLA Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.due_today.map((req: ServiceRequest) => (
                      <tr key={req.id}>
                        <td>
                          <Link to={`/requests/${req.id}`} className="request-title">{req.title}</Link>
                        </td>
                        <td>
                          <span className={`sla-badge ${req.sla?.resolution_status || 'on-track'}`}>
                            {req.sla?.resolution_status || 'On Track'}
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
    </>
  );
}

function EmployeeDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, [user]);

  async function loadRequests() {
    if (!user) return;
    try {
      const data = await getRequests({ requester_id: user.id, page_size: 10 });
      setRequests(data.items);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  const openCount = requests.filter(r => ['open', 'in-progress', 'pending-info'].includes(r.status)).length;
  const resolvedCount = requests.filter(r => ['resolved', 'closed'].includes(r.status)).length;

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1 className="page-title">My Dashboard</h1>
            <p className="page-subtitle">Track your service requests</p>
          </div>
          <Link to="/requests/new" className="btn btn-primary">
            <FileText size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon primary">
              <FileText />
            </div>
          </div>
          <div className="stat-value">{requests.length}</div>
          <div className="stat-label">Total Requests</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon warning">
              <Loader />
            </div>
          </div>
          <div className="stat-value">{openCount}</div>
          <div className="stat-label">Open</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon success">
              <CheckCircle />
            </div>
          </div>
          <div className="stat-value">{resolvedCount}</div>
          <div className="stat-label">Resolved</div>
        </div>
      </div>

      {/* Recent Requests */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">My Recent Requests</h3>
          <Link to="/requests" className="btn btn-secondary btn-sm">View All</Link>
        </div>
        <div className="card-body">
          {requests.length === 0 ? (
            <div className="empty-state">
              <FileText />
              <p className="empty-state-title">No requests yet</p>
              <p className="empty-state-description">Create your first service request to get help from our team.</p>
              <Link to="/requests/new" className="btn btn-primary">Create Request</Link>
            </div>
          ) : (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.slice(0, 5).map(req => (
                    <tr key={req.id} className="request-row">
                      <td>
                        <Link to={`/requests/${req.id}`} className="request-title">{req.title}</Link>
                      </td>
                      <td><span className={`status-badge ${req.status}`}>{req.status.replace(/-/g, ' ')}</span></td>
                      <td><span className={`priority-badge ${req.priority}`}>{req.priority}</span></td>
                      <td>{new Date(req.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  switch (user.role) {
    case 'admin':
      return <AdminDashboard />;
    case 'agent':
      return <AgentDashboard />;
    default:
      return <EmployeeDashboard />;
  }
}
