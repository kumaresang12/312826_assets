import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Download, FileText, Clock, CheckCircle, AlertTriangle, TrendingUp } from "lucide-react";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { reportsApi } from "../../api-client";
import { useToast } from "../../context/ToastContext";
import {
  ReportSummary,
  VolumeRow,
  CategoryVolumeRow,
  ResolutionTrendRow,
  AgentPerformanceRow,
} from "../../types";
import { SkeletonLoader, ErrorBoundary } from "../../components/shared";
import "./ReportsPage.css";

const COLORS = ["#3B6CF4", "#06B6D4", "#22C55E", "#F59E0B", "#EF4444", "#6C47FF"];

export function ReportsPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 3);
    return date.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split("T")[0]);

  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [volumeData, setVolumeData] = useState<VolumeRow[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryVolumeRow[]>([]);
  const [trendData, setTrendData] = useState<ResolutionTrendRow[]>([]);
  const [agentData, setAgentData] = useState<AgentPerformanceRow[]>([]);

  useEffect(() => {
    loadReports();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const params = { startDate, endDate };
      const [sum, vol, cat, trend, agents] = await Promise.all([
        reportsApi.summary(params),
        reportsApi.volume(params),
        reportsApi.byCategory(params),
        reportsApi.resolutionTrend(params),
        reportsApi.agentPerformance(params),
      ]);
      setSummary(sum);
      setVolumeData(vol);
      setCategoryData(cat);
      setTrendData(trend);
      setAgentData(agents);
    } catch {
      addToast("error", "Failed to load reports");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    if (new Date(startDate) > new Date(endDate)) {
      addToast("error", "Start date must be before end date");
      return;
    }
    loadReports();
  };

  const handleExportCsv = () => {
    const rows = [
      ["Agent", "Assigned", "Resolved", "Avg Resolution (hrs)", "SLA Breaches"],
      ...agentData.map((a) => [
        a.agentName,
        a.assignedTickets.toString(),
        a.resolvedTickets.toString(),
        a.avgResolutionTimeHours?.toFixed(1) || "N/A",
        a.slaBreachCount.toString(),
      ]),
    ];

    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `srt-report-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    addToast("success", "Report exported");
  };

  if (loading) {
    return (
      <div className="reports-page">
        <div className="page-header">
          <h1 className="page-title">Reports & Analytics</h1>
        </div>
        <SkeletonLoader rows={10} />
      </div>
    );
  }

  return (
    <div className="reports-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Track performance and trends</p>
        </div>
        <button className="btn btn-secondary" onClick={handleExportCsv}>
          <Download size={18} />
          Export CSV
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="card date-filter-card">
        <div className="date-filter">
          <Calendar size={18} className="filter-icon" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span>to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <button className="btn btn-primary btn-sm" onClick={handleApplyFilter}>
            Apply
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="kpi-grid">
          <KpiCard
            icon={<FileText size={24} />}
            label="Total Requests"
            value={summary.totalRequests}
            color="primary"
          />
          <KpiCard
            icon={<CheckCircle size={24} />}
            label="Resolved"
            value={summary.resolvedRequests}
            color="success"
          />
          <KpiCard
            icon={<Clock size={24} />}
            label="Avg Resolution"
            value={summary.avgResolutionTimeHours ? `${summary.avgResolutionTimeHours.toFixed(1)}h` : "N/A"}
            color="info"
          />
          <KpiCard
            icon={<AlertTriangle size={24} />}
            label="SLA Breach Rate"
            value={`${summary.slaBreachRate.toFixed(1)}%`}
            color="warning"
          />
        </div>
      )}

      {/* Charts Grid */}
      <div className="charts-grid">
        {/* Volume Bar Chart */}
        <div className="card chart-card">
          <div className="card-header">
            <h3>Request Volume by Week</h3>
          </div>
          <div className="card-body chart-container">
            <ErrorBoundary fallback={<div className="chart-error">Chart unavailable</div>}>
              {volumeData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={volumeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3B6CF4" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-empty">No data available</div>
              )}
            </ErrorBoundary>
          </div>
        </div>

        {/* Category Pie Chart */}
        <div className="card chart-card">
          <div className="card-header">
            <h3>Requests by Category</h3>
          </div>
          <div className="card-body chart-container">
            <ErrorBoundary fallback={<div className="chart-error">Chart unavailable</div>}>
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="count"
                      nameKey="categoryName"
                      label={({ categoryName, percent }) =>
                        `${categoryName}: ${(percent * 100).toFixed(0)}%`
                      }
                    >
                      {categoryData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-empty">No data available</div>
              )}
            </ErrorBoundary>
          </div>
        </div>

        {/* Resolution Trend Line Chart */}
        <div className="card chart-card chart-full-width">
          <div className="card-header">
            <h3><TrendingUp size={18} /> Resolution Time Trend</h3>
          </div>
          <div className="card-body chart-container">
            <ErrorBoundary fallback={<div className="chart-error">Chart unavailable</div>}>
              {trendData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="week" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} unit="h" />
                    <Tooltip formatter={(value: number) => [`${value?.toFixed(1) || 'N/A'} hours`, "Avg Resolution"]} />
                    <Line
                      type="monotone"
                      dataKey="avgResolutionTimeHours"
                      stroke="#22C55E"
                      strokeWidth={2}
                      dot={{ fill: "#22C55E" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-empty">No data available</div>
              )}
            </ErrorBoundary>
          </div>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3>Agent Performance</h3>
        </div>
        <div className="table-container">
          {agentData.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Assigned</th>
                  <th>Resolved</th>
                  <th>Resolution Rate</th>
                  <th>Avg Resolution Time</th>
                  <th>SLA Breaches</th>
                </tr>
              </thead>
              <tbody>
                {agentData.map((agent) => {
                  const resolutionRate = agent.assignedTickets > 0
                    ? ((agent.resolvedTickets / agent.assignedTickets) * 100).toFixed(0)
                    : 0;
                  return (
                    <tr
                      key={agent.agentId}
                      onClick={() => navigate(`/requests?assigneeId=${agent.agentId}`)}
                      style={{ cursor: "pointer" }}
                    >
                      <td className="agent-name">{agent.agentName}</td>
                      <td>{agent.assignedTickets}</td>
                      <td>{agent.resolvedTickets}</td>
                      <td>
                        <span className={`rate-badge ${Number(resolutionRate) >= 70 ? "good" : "low"}`}>
                          {resolutionRate}%
                        </span>
                      </td>
                      <td>
                        {agent.avgResolutionTimeHours
                          ? `${agent.avgResolutionTimeHours.toFixed(1)} hours`
                          : "N/A"}
                      </td>
                      <td>
                        <span className={`breach-count ${agent.slaBreachCount > 0 ? "has-breaches" : ""}`}>
                          {agent.slaBreachCount}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="card-body">
              <div className="chart-empty">No agent data available</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface KpiCardProps {
  icon: React.ReactNode;
  label: string;
  value: number | string;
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
