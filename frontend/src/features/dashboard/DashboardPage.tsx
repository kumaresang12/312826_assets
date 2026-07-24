import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  ArrowRight,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { requestsApi } from "../../api-client";
import { useAuth } from "../../context/AuthContext";
import { RequestOut, RequestStatus } from "../../types";
import { StatusBadge, PriorityBadge, SkeletonLoader, EmptyState } from "../../components/shared";
import { ErrorBoundary } from "../../components/shared/ErrorBoundary";
import "./DashboardPage.css";

interface KpiData {
  totalRequests: number;
  openRequests: number;
  resolvedRequests: number;
  atRiskRequests: number;
}

interface StatusChartData {
  name: string;
  value: number;
  color: string;
}

const STATUS_COLORS: Record<RequestStatus, string> = {
  Open: "#3B6CF4",
  "In Progress": "#06B6D4",
  Pending: "#F59E0B",
  Resolved: "#22C55E",
  Closed: "#6B7280",
};

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [requests, setRequests] = useState<RequestOut[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const response = await requestsApi.list({ pageSize: 100 });
      setRequests(response.items);
    } catch (error) {
      console.error("Failed to load requests:", error);
    } finally {
      setLoading(false);
    }
  };

  // Compute KPIs
  const kpiData: KpiData = {
    totalRequests: requests.length,
    openRequests: requests.filter((r) => r.status === "Open").length,
    resolvedRequests: requests.filter((r) =>
      ["Resolved", "Closed"].includes(r.status)
    ).length,
    atRiskRequests: requests.filter((r) =>
      ["At Risk", "Breached"].includes(r.slaStatus)
    ).length,
  };

  // Status chart data
  const statusChartData: StatusChartData[] = (
    ["Open", "In Progress", "Pending", "Resolved", "Closed"] as RequestStatus[]
  )
    .map((status) => ({
      name: status,
      value: requests.filter((r) => r.status === status).length,
      color: STATUS_COLORS[status],
    }))
    .filter((d) => d.value > 0);

  // Trend data (last 30 days)
  const trendData = getTrendData(requests);

  // Recent requests
  const recentRequests = [...requests]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
        </div>
        <SkeletonLoader rows={8} />
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.name}</p>
        </div>
        <Link to="/requests/new" className="btn btn-primary">
          <Plus size={18} />
          New Request
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <KpiCard
          icon={<FileText size={24} />}
          label="Total Requests"
          value={kpiData.totalRequests}
          color="primary"
        />
        <KpiCard
          icon={<Clock size={24} />}
          label="Open Requests"
          value={kpiData.openRequests}
          color="info"
        />
        <KpiCard
          icon={<CheckCircle size={24} />}
          label="Resolved"
          value={kpiData.resolvedRequests}
          color="success"
        />
        <KpiCard
          icon={<AlertTriangle size={24} />}
          label="At Risk / Breached"
          value={kpiData.atRiskRequests}
          color="warning"
        />
      </div>

      {/* Charts */}
      <div className="charts-grid">
        <div className="card chart-card">
          <div className="card-header">
            <h3>Requests by Status</h3>
          </div>
          <div className="card-body chart-container">
            <ErrorBoundary fallback={<div className="chart-error">Chart unavailable</div>}>
              {statusChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {statusChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState title="No data" description="No requests to display" />
              )}
            </ErrorBoundary>
          </div>
        </div>

        <div className="card chart-card">
          <div className="card-header">
            <h3>Request Trend (30 Days)</h3>
          </div>
          <div className="card-body chart-container">
            <ErrorBoundary fallback={<div className="chart-error">Chart unavailable</div>}>
              {trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#3B6CF4"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState title="No data" description="No trend data available" />
              )}
            </ErrorBoundary>
          </div>
        </div>
      </div>

      {/* Recent Requests */}
      <div className="card">
        <div className="card-header flex justify-between items-center">
          <h3>Recent Requests</h3>
          {(user?.role === "Agent" || user?.role === "Admin") && (
            <Link to="/requests" className="btn btn-ghost btn-sm">
              View All <ArrowRight size={16} />
            </Link>
          )}
        </div>
        <div className="table-container">
          {recentRequests.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map((request) => (
                  <tr
                    key={request.id}
                    onClick={() => navigate(`/requests/${request.id}`)}
                    style={{ cursor: "pointer" }}
                  >
                    <td className="ticket-number">{request.ticketNumber}</td>
                    <td className="truncate" style={{ maxWidth: 300 }}>
                      {request.title}
                    </td>
                    <td>
                      <StatusBadge status={request.status} />
                    </td>
                    <td>
                      <PriorityBadge priority={request.priority} />
                    </td>
                    <td className="text-muted">
                      {formatDate(request.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              title="No requests yet"
              description="Create your first service request to get started"
              action={
                <Link to="/requests/new" className="btn btn-primary">
                  <Plus size={18} />
                  New Request
                </Link>
              }
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: "primary" | "info" | "success" | "warning";
}

function KpiCard({ icon, label, value, color }: KpiCardProps) {
  return (
    <div className={`kpi-card kpi-card-${color}`}>
      <div className="kpi-icon">{icon}</div>
      <div className="kpi-content">
        <span className="kpi-value">{value}</span>
        <span className="kpi-label">{label}</span>
      </div>
    </div>
  );
}

function getTrendData(requests: RequestOut[]) {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  const dailyCounts: Record<string, number> = {};
  
  // Initialize all days
  for (let i = 0; i < 30; i++) {
    const date = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
    const key = date.toISOString().split("T")[0];
    dailyCounts[key] = 0;
  }
  
  // Count requests per day
  requests.forEach((r) => {
    const date = new Date(r.createdAt).toISOString().split("T")[0];
    if (dailyCounts[date] !== undefined) {
      dailyCounts[date]++;
    }
  });
  
  return Object.entries(dailyCounts).map(([date, count]) => ({
    date: date.slice(5), // MM-DD
    count,
  }));
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
