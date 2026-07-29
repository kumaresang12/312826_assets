import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  Clock,
  CheckCircle,
  Timer,
  Plus,
  List,
  BarChart3,
  Settings,
} from "lucide-react";
import {
  getDashboardKPIs,
  getStatusChart,
  getTrendData,
  getRecentRequests,
} from "../api-client";
import type {
  User,
  KPIMetrics,
  StatusBreakdown,
  TrendDataPoint,
  RequestEnriched,
  RequestStatus,
} from "../types";

interface DashboardProps {
  user: User;
}

const STATUS_COLORS: Record<RequestStatus, string> = {
  new: "#3b82f6",
  in_progress: "#f59e0b",
  pending: "#8b5cf6",
  resolved: "#22c55e",
  closed: "#64748b",
  cancelled: "#ef4444",
};

const STATUS_LABELS: Record<RequestStatus, string> = {
  new: "New",
  in_progress: "In Progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
};

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default function Dashboard({ user }: DashboardProps) {
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);
  const [statusData, setStatusData] = useState<StatusBreakdown[]>([]);
  const [trendData, setTrendData] = useState<TrendDataPoint[]>([]);
  const [recentRequests, setRecentRequests] = useState<RequestEnriched[]>([]);
  const [trendDays, setTrendDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userId = user.role === "employee" ? user.id : undefined;
        const assigneeId = user.role === "agent" ? user.id : undefined;

        const [kpisData, statusChartData, trend, recent] = await Promise.all([
          getDashboardKPIs(userId, user.role),
          getStatusChart(userId, user.role),
          getTrendData(trendDays, userId, user.role),
          getRecentRequests(10, userId, user.role, assigneeId),
        ]);

        setKpis(kpisData);
        setStatusData(statusChartData);
        setTrendData(trend);
        setRecentRequests(recent);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, trendDays]);

  const canAccessReports = user.role === "agent" || user.role === "admin";
  const canAccessSettings = user.role === "admin";

  const maxTrendCount = Math.max(...trendData.map((d) => d.count), 1);

  if (loading) {
    return (
      <div className="loading-overlay" style={{ position: "relative", minHeight: 400 }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, {user.first_name}! Here's your overview.
          </p>
        </div>
        <div className="page-actions">
          <Link to="/new-request" className="btn btn-primary">
            <Plus size={18} />
            New Request
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <FileText />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total Requests</div>
            <div className="kpi-value">{kpis?.total_requests || 0}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon orange">
            <Clock />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Open Requests</div>
            <div className="kpi-value">{kpis?.open_requests || 0}</div>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <CheckCircle />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Resolved (This Month)</div>
            <div className="kpi-value">{kpis?.resolved_requests || 0}</div>
          </div>
        </div>

        {(user.role === "agent" || user.role === "admin") && (
          <div className="kpi-card">
            <div className="kpi-icon purple">
              <Timer />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Avg. Resolution Time</div>
              <div className="kpi-value">
                {kpis?.avg_resolution_time_hours
                  ? `${kpis.avg_resolution_time_hours.toFixed(1)}h`
                  : "N/A"}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <Link to="/new-request" className="quick-action">
          <div className="quick-action-icon">
            <Plus />
          </div>
          <span className="quick-action-text">New Request</span>
        </Link>

        <Link to="/requests" className="quick-action">
          <div className="quick-action-icon">
            <List />
          </div>
          <span className="quick-action-text">View All Requests</span>
        </Link>

        {canAccessReports && (
          <Link to="/reports" className="quick-action">
            <div className="quick-action-icon">
              <BarChart3 />
            </div>
            <span className="quick-action-text">Reports</span>
          </Link>
        )}

        {canAccessSettings && (
          <Link to="/settings" className="quick-action">
            <div className="quick-action-icon">
              <Settings />
            </div>
            <span className="quick-action-text">Settings</span>
          </Link>
        )}
      </div>

      {/* Charts Row */}
      <div className="grid-2 mb-6">
        {/* Status Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Requests by Status</h3>
          </div>
          <div className="card-body">
            <div style={{ display: "flex", gap: "32px", alignItems: "center" }}>
              {/* Donut Chart (simplified) */}
              <div style={{ position: "relative", width: 160, height: 160 }}>
                <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%" }}>
                  {statusData.reduce(
                    (acc, item, index) => {
                      const startAngle = acc.angle;
                      const angle = (item.percentage / 100) * 360;
                      const endAngle = startAngle + angle;

                      const largeArc = angle > 180 ? 1 : 0;
                      const startX = 18 + 15 * Math.cos((Math.PI * (startAngle - 90)) / 180);
                      const startY = 18 + 15 * Math.sin((Math.PI * (startAngle - 90)) / 180);
                      const endX = 18 + 15 * Math.cos((Math.PI * (endAngle - 90)) / 180);
                      const endY = 18 + 15 * Math.sin((Math.PI * (endAngle - 90)) / 180);

                      if (item.count > 0) {
                        acc.paths.push(
                          <path
                            key={index}
                            d={`M 18 18 L ${startX} ${startY} A 15 15 0 ${largeArc} 1 ${endX} ${endY} Z`}
                            fill={STATUS_COLORS[item.status]}
                          />
                        );
                      }

                      acc.angle = endAngle;
                      return acc;
                    },
                    { paths: [] as React.ReactNode[], angle: 0 }
                  ).paths}
                  <circle cx="18" cy="18" r="9" fill="white" />
                </svg>
              </div>

              {/* Legend */}
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {statusData
                  .filter((item) => item.count > 0)
                  .map((item) => (
                    <div key={item.status} className="legend-item">
                      <div
                        className="legend-color"
                        style={{ background: STATUS_COLORS[item.status] }}
                      />
                      <span>
                        {STATUS_LABELS[item.status]}: {item.count} ({item.percentage}%)
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>

        {/* Trend Chart */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Request Trend</h3>
            <div style={{ display: "flex", gap: 8 }}>
              {[7, 30, 90].map((days) => (
                <button
                  key={days}
                  className={`btn btn-sm ${trendDays === days ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setTrendDays(days)}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>
          <div className="card-body">
            <div className="bar-chart">
              {trendData.slice(-14).map((point, index) => (
                <div
                  key={index}
                  className="bar"
                  style={{
                    height: `${(point.count / maxTrendCount) * 100}%`,
                  }}
                  title={`${point.date}: ${point.count} requests`}
                />
              ))}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "var(--font-size-xs)",
                color: "var(--color-slate-400)",
                marginTop: 8,
              }}
            >
              <span>{trendData[0]?.date || ""}</span>
              <span>{trendData[trendData.length - 1]?.date || ""}</span>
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
                <th>Ticket ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state" style={{ padding: "40px" }}>
                      <FileText size={48} />
                      <p className="empty-state-title">No requests yet</p>
                      <p className="empty-state-text">
                        Create your first service request to get started.
                      </p>
                      <Link to="/new-request" className="btn btn-primary">
                        <Plus size={18} />
                        New Request
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                recentRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <Link to={`/requests/${request.id}`} className="table-link">
                        {request.ticket_id}
                      </Link>
                    </td>
                    <td className="truncate" style={{ maxWidth: 250 }}>
                      {request.title}
                    </td>
                    <td>{request.category?.name || "-"}</td>
                    <td>
                      <span className={`badge badge-priority-${request.priority}`}>
                        {request.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-status-${request.status}`}>
                        {STATUS_LABELS[request.status]}
                      </span>
                    </td>
                    <td className="text-muted text-sm">
                      {formatRelativeTime(request.created_at)}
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
