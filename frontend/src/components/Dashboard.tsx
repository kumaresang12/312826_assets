import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  FolderOpen,
  CheckCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  PlusCircle,
  List,
  AlertCircle,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import {
  getDashboardKPIs,
  getStatusDistribution,
  getRequestTrend,
  getRequests,
} from "../api-client";
import {
  DashboardKPIs,
  StatusDistribution,
  RequestTrend,
  Request,
  User,
} from "../types";

interface DashboardProps {
  user: User;
}

const STATUS_COLORS: Record<string, string> = {
  new: "#3B82F6",
  in_progress: "#F59E0B",
  pending: "#F97316",
  resolved: "#10B981",
  closed: "#6B7280",
  cancelled: "#EF4444",
};

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  in_progress: "In Progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
};

export default function Dashboard({ user }: DashboardProps) {
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [statusDistribution, setStatusDistribution] = useState<StatusDistribution[]>([]);
  const [requestTrend, setRequestTrend] = useState<RequestTrend[]>([]);
  const [recentRequests, setRecentRequests] = useState<Request[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [user.id, user.role]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const [kpisData, statusData, trendData, requestsData] = await Promise.all([
        getDashboardKPIs(user.id, user.role),
        getStatusDistribution(user.id, user.role),
        getRequestTrend(30),
        getRequests({
          page: 1,
          page_size: 5,
          sort_by: "created_at",
          sort_order: "desc",
          user_id: user.id,
          user_role: user.role,
        }),
      ]);

      setKpis(kpisData);
      setStatusDistribution(statusData);
      setRequestTrend(trendData);
      setRecentRequests(requestsData.items as Request[]);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 400,
        }}
      >
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      {/* Quick Actions */}
      <div className="quick-actions">
        <Link to="/new-request" className="btn btn-primary">
          <PlusCircle size={18} />
          New Request
        </Link>
        {user.role === "employee" ? (
          <Link to="/my-requests" className="btn btn-secondary">
            <FileText size={18} />
            My Open Requests
          </Link>
        ) : (
          <>
            <Link to="/requests?assignee=me" className="btn btn-secondary">
              <List size={18} />
              My Queue
            </Link>
            <Link to="/requests?assignee=unassigned" className="btn btn-secondary">
              <AlertCircle size={18} />
              Unassigned
            </Link>
          </>
        )}
        {user.role === "admin" && (
          <Link to="/reports" className="btn btn-secondary">
            Reports
          </Link>
        )}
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
            {kpis && kpis.total_requests_change !== 0 && (
              <div
                className={`kpi-change ${
                  kpis.total_requests_change > 0 ? "positive" : "negative"
                }`}
              >
                {kpis.total_requests_change > 0 ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )}
                <span>{Math.abs(kpis.total_requests_change)}% vs last week</span>
              </div>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon yellow">
            <FolderOpen />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Open Requests</div>
            <div className="kpi-value">{kpis?.open_requests || 0}</div>
            {kpis && kpis.open_requests > 50 && (
              <div className="kpi-change negative">
                <AlertCircle size={14} />
                <span>High volume</span>
              </div>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <CheckCircle />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Resolved</div>
            <div className="kpi-value">{kpis?.resolved_requests || 0}</div>
            {kpis && kpis.resolved_requests_change !== 0 && (
              <div
                className={`kpi-change ${
                  kpis.resolved_requests_change > 0 ? "positive" : "negative"
                }`}
              >
                {kpis.resolved_requests_change > 0 ? (
                  <TrendingUp size={14} />
                ) : (
                  <TrendingDown size={14} />
                )}
                <span>{Math.abs(kpis.resolved_requests_change)}% vs last week</span>
              </div>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon blue">
            <Clock />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Avg Resolution Time</div>
            <div className="kpi-value">
              {kpis?.avg_resolution_hours
                ? kpis.avg_resolution_hours < 24
                  ? `${kpis.avg_resolution_hours.toFixed(1)}h`
                  : `${(kpis.avg_resolution_hours / 24).toFixed(1)}d`
                : "N/A"}
            </div>
            {kpis && (
              <div className="kpi-change positive">
                <span>SLA: {kpis.sla_compliance_rate}%</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        {/* Status Distribution */}
        <div className="chart-container">
          <div className="chart-title">Request Status Distribution</div>
          {statusDistribution.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {statusDistribution.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={STATUS_COLORS[entry.status] || "#9CA3AF"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    value,
                    STATUS_LABELS[name] || name,
                  ]}
                />
                <Legend
                  formatter={(value) => STATUS_LABELS[value] || value}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div
              style={{
                height: 250,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--color-gray-500)",
              }}
            >
              No data available
            </div>
          )}
        </div>

        {/* Request Trend */}
        <div className="chart-container">
          <div className="chart-title">Request Trend (Last 30 Days)</div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={requestTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis
                dataKey="date"
                tickFormatter={(date) =>
                  new Date(date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })
                }
                tick={{ fontSize: 12 }}
                stroke="#9CA3AF"
              />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip
                labelFormatter={(date) =>
                  new Date(date).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="created"
                name="Created"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#10B981"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Requests Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Requests</h3>
          <Link
            to={user.role === "employee" ? "/my-requests" : "/requests"}
            className="btn btn-secondary btn-sm"
          >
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
              {recentRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "var(--spacing-8)" }}>
                    No requests found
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
                    <td style={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {request.title}
                    </td>
                    <td>
                      <span className={`badge badge-status-${request.status}`}>
                        {STATUS_LABELS[request.status] || request.status}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge-priority-${request.priority}`}>
                        {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                      </span>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>{formatTime(request.created_at)}</td>
                    <td>
                      {request.assignee_name ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                          <div className="avatar avatar-sm">
                            {request.assignee_name.split(" ").map((n) => n[0]).join("").toUpperCase()}
                          </div>
                          <span>{request.assignee_name}</span>
                        </div>
                      ) : (
                        <span style={{ color: "var(--color-gray-400)" }}>Unassigned</span>
                      )}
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
