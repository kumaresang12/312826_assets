import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ClipboardList,
  CheckCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  Plus,
  User as UserIcon,
  AlertCircle,
  BarChart3,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  getDashboardMetrics,
  getStatusDistribution,
  getRecentRequests,
} from "../api-client";
import type {
  User,
  KPISummary,
  ServiceRequest,
} from "../types";

interface DashboardProps {
  user: User;
}

export default function Dashboard({ user }: DashboardProps) {
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState<KPISummary | null>(null);
  const [statusData, setStatusData] = useState<Record<string, number>>({});
  const [recentRequests, setRecentRequests] = useState<ServiceRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [metricsData, statusDist, recent] = await Promise.all([
          getDashboardMetrics(user.id, user.role),
          getStatusDistribution(user.id, user.role),
          getRecentRequests(user.id, user.role, 5),
        ]);

        setMetrics(metricsData);
        setStatusData(statusDist);
        setRecentRequests(recent);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user.id, user.role]);

  const kpiCards = metrics
    ? [
        {
          label: "Total Requests",
          value: metrics.total_requests,
          change: metrics.total_change_pct,
          icon: <ClipboardList />,
          color: "blue",
        },
        {
          label: "Open Requests",
          value: metrics.open_count,
          change: metrics.open_change_pct,
          icon: <AlertCircle />,
          color: "amber",
        },
        {
          label: "Resolved",
          value: metrics.resolved_count,
          change: metrics.resolved_change_pct,
          icon: <CheckCircle />,
          color: "green",
        },
        {
          label: "Avg. Resolution Time",
          value: `${metrics.avg_resolution_hours.toFixed(1)}h`,
          change: metrics.resolution_time_change_pct,
          icon: <Clock />,
          color: "purple",
          invertChange: true,
        },
      ]
    : [];

  const statusLabels: Record<string, string> = {
    new: "New",
    open: "Open",
    in_progress: "In Progress",
    pending: "Pending",
    resolved: "Resolved",
    closed: "Closed",
    cancelled: "Cancelled",
  };

  const statusColors: Record<string, string> = {
    new: "#3b82f6",
    open: "#8b5cf6",
    in_progress: "#f59e0b",
    pending: "#6b7280",
    resolved: "#10b981",
    closed: "#6b7280",
    cancelled: "#ef4444",
  };

  const priorityLabels: Record<string, string> = {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  };

  const pieData = Object.entries(statusData)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({
      name: statusLabels[key] || key,
      value,
      color: statusColors[key] || "#6b7280",
    }));

  // Mock trend data - last 14 days
  const trendData = Array.from({ length: 14 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - i));
    return {
      date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      created: Math.floor(Math.random() * 10) + 1,
      resolved: Math.floor(Math.random() * 8) + 1,
    };
  });

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  if (isLoading) {
    return (
      <div className="kpi-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="kpi-card">
            <div className="skeleton" style={{ width: 48, height: 48 }} />
            <div className="kpi-content">
              <div className="skeleton skeleton-text short" />
              <div className="skeleton skeleton-text medium" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Quick Actions */}
      <div className="quick-actions">
        <Link to="/new-request" className="quick-action-btn">
          <Plus />
          New Request
        </Link>
        {(user.role === "agent" || user.role === "admin") && (
          <Link
            to={`/requests?assignee=${user.id}`}
            className="quick-action-btn"
          >
            <UserIcon />
            My Assigned
          </Link>
        )}
        {user.role === "admin" && (
          <>
            <Link to="/requests?status=pending" className="quick-action-btn">
              <AlertCircle />
              Pending Approval
            </Link>
            <Link to="/reports" className="quick-action-btn">
              <BarChart3 />
              View Reports
            </Link>
          </>
        )}
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        {kpiCards.map((card, index) => (
          <div key={index} className="kpi-card">
            <div className={`kpi-icon ${card.color}`}>{card.icon}</div>
            <div className="kpi-content">
              <div className="kpi-label">{card.label}</div>
              <div className="kpi-value">{card.value}</div>
              <div
                className={`kpi-change ${
                  card.invertChange
                    ? card.change <= 0
                      ? "positive"
                      : "negative"
                    : card.change >= 0
                    ? "positive"
                    : "negative"
                }`}
              >
                {card.invertChange ? (
                  card.change <= 0 ? (
                    <TrendingDown size={16} />
                  ) : (
                    <TrendingUp size={16} />
                  )
                ) : card.change >= 0 ? (
                  <TrendingUp size={16} />
                ) : (
                  <TrendingDown size={16} />
                )}
                {Math.abs(card.change).toFixed(1)}% from last period
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 2fr",
          gap: "var(--spacing-6)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        {/* Status Distribution */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Requests by Status</h3>
          </div>
          <div className="chart-container" style={{ height: 260 }}>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    dataKey="value"
                    paddingAngle={2}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ padding: "var(--spacing-4)" }}>
                <p className="empty-state-text">No data available</p>
              </div>
            )}
          </div>
          {/* Legend */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "var(--spacing-3)",
              padding: "var(--spacing-3)",
            }}
          >
            {pieData.map((item, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-2)",
                  fontSize: "var(--font-size-sm)",
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 4,
                    background: item.color,
                  }}
                />
                <span style={{ color: "var(--text-secondary)" }}>
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Trend Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Request Trends (Last 14 Days)</h3>
          </div>
          <div className="chart-container" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#e5e7eb" }}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="created"
                  stroke="#3b82f6"
                  fill="url(#colorCreated)"
                  name="Created"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  stroke="#10b981"
                  fill="url(#colorResolved)"
                  name="Resolved"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Requests Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Requests</h3>
          <Link to="/requests" className="btn btn-ghost btn-sm">
            View All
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
              {recentRequests.length > 0 ? (
                recentRequests.map((request) => (
                  <tr
                    key={request.id}
                    className="clickable"
                    onClick={() => navigate(`/requests/${request.id}`)}
                  >
                    <td>
                      <span style={{ color: "var(--color-primary-600)", fontWeight: 500 }}>
                        {request.ticket_id}
                      </span>
                    </td>
                    <td>
                      <span className="text-truncate" style={{ maxWidth: 250, display: "block" }}>
                        {request.title}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-${request.status.replace("_", "-")}`}>
                        {statusLabels[request.status]}
                      </span>
                    </td>
                    <td>
                      <div className="priority-indicator">
                        <span className={`priority-dot ${request.priority}`} />
                        {priorityLabels[request.priority]}
                      </div>
                    </td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {formatRelativeTime(request.created_at)}
                    </td>
                    <td>
                      {request.assignee_name || (
                        <span style={{ color: "var(--text-tertiary)" }}>Unassigned</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                      <ClipboardList size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                      <p className="empty-state-text">No requests found</p>
                    </div>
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
