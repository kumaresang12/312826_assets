import { useState, useEffect } from "react";
import {
  FileText,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  AlertTriangle,
  Users,
  Download,
  Calendar,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  getDashboardKPIs,
  getStatusDistribution,
  getRequestTrend,
  getCategoryBreakdown,
  getAgentPerformance,
} from "../api-client";
import {
  DashboardKPIs,
  StatusDistribution,
  RequestTrend,
  CategoryBreakdown,
  AgentPerformance,
  User,
} from "../types";

interface ReportsProps {
  user: User;
}

const DATE_PRESETS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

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

const CATEGORY_COLORS = [
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#F97316",
];

export default function Reports(_props: ReportsProps) {
  const [dateRange, setDateRange] = useState("30");
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [statusDistribution, setStatusDistribution] = useState<StatusDistribution[]>([]);
  const [requestTrend, setRequestTrend] = useState<RequestTrend[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategoryBreakdown[]>([]);
  const [agentPerformance, setAgentPerformance] = useState<AgentPerformance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadReportData();
  }, [dateRange]);

  const loadReportData = async () => {
    setIsLoading(true);
    try {
      const [kpisData, statusData, trendData, categoryData, agentData] = await Promise.all([
        getDashboardKPIs(),
        getStatusDistribution(),
        getRequestTrend(parseInt(dateRange)),
        getCategoryBreakdown(),
        getAgentPerformance(),
      ]);

      setKpis(kpisData);
      setStatusDistribution(statusData);
      setRequestTrend(trendData);
      setCategoryBreakdown(categoryData);
      setAgentPerformance(agentData);
    } catch (error) {
      console.error("Failed to load report data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportCSV = () => {
    // Generate CSV from agent performance data
    const headers = ["Agent", "Assigned", "Resolved", "Avg Resolution (hrs)", "SLA Compliance (%)"];
    const rows = agentPerformance.map((agent) => [
      agent.agent_name,
      agent.assigned_count,
      agent.resolved_count,
      agent.avg_resolution_hours.toFixed(1),
      agent.sla_compliance_rate.toFixed(1),
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `agent-performance-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 400,
        }}
      >
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      {/* Date Range Selector */}
      <div
        className="card"
        style={{
          marginBottom: "var(--spacing-6)",
          padding: "var(--spacing-4) var(--spacing-6)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)" }}>
            <Calendar size={20} style={{ color: "var(--color-gray-500)" }} />
            <span style={{ fontWeight: "var(--font-weight-medium)" }}>Date Range:</span>
            <div className="tabs" style={{ marginBottom: 0, borderBottom: "none" }}>
              {DATE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  className={`tab ${dateRange === preset.value ? "active" : ""}`}
                  onClick={() => setDateRange(preset.value)}
                  style={{ margin: 0 }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
          <button className="btn btn-secondary" onClick={exportCSV}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon blue">
            <FileText />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">Total Requests</div>
            <div className="kpi-value">{kpis?.total_requests || 0}</div>
            {kpis && kpis.total_requests_change !== 0 && (
              <div className={`kpi-change ${kpis.total_requests_change > 0 ? "positive" : "negative"}`}>
                {kpis.total_requests_change > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                <span>{Math.abs(kpis.total_requests_change)}% vs previous period</span>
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
              <div className={`kpi-change ${kpis.resolved_requests_change > 0 ? "positive" : "negative"}`}>
                {kpis.resolved_requests_change > 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                <span>{Math.abs(kpis.resolved_requests_change)}% vs previous period</span>
              </div>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon yellow">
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
            {kpis && kpis.avg_resolution_change !== 0 && (
              <div className={`kpi-change ${kpis.avg_resolution_change < 0 ? "positive" : "negative"}`}>
                {kpis.avg_resolution_change < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                <span>{Math.abs(kpis.avg_resolution_change)}% vs previous period</span>
              </div>
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon green">
            <AlertTriangle />
          </div>
          <div className="kpi-content">
            <div className="kpi-label">SLA Compliance</div>
            <div className="kpi-value">{kpis?.sla_compliance_rate || 0}%</div>
            <div className="kpi-change positive">
              <span>Target: 95%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 1 */}
      <div className="charts-grid">
        {/* Request Volume Trend */}
        <div className="chart-container">
          <div className="chart-title">Request Volume Trend</div>
          <ResponsiveContainer width="100%" height={300}>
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
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution */}
        <div className="chart-container">
          <div className="chart-title">Request Status Distribution</div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusDistribution}
                dataKey="count"
                nameKey="status"
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
              >
                {statusDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status] || "#9CA3AF"} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, name: string) => [
                  `${value} (${statusDistribution.find((s) => s.status === name)?.percentage || 0}%)`,
                  STATUS_LABELS[name] || name,
                ]}
              />
              <Legend formatter={(value) => STATUS_LABELS[value] || value} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="charts-grid">
        {/* Category Breakdown */}
        <div className="chart-container">
          <div className="chart-title">Requests by Category</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryBreakdown} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis type="number" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis
                type="category"
                dataKey="category_name"
                tick={{ fontSize: 12 }}
                stroke="#9CA3AF"
                width={120}
              />
              <Tooltip formatter={(value: number, name: string) => [`${value} requests`, name]} />
              <Bar dataKey="count" name="Requests" fill="#3B82F6" radius={[0, 4, 4, 0]}>
                {categoryBreakdown.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly Volume */}
        <div className="chart-container">
          <div className="chart-title">Weekly Request Volume</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={requestTrend.reduce((acc, item, idx) => {
                const weekIdx = Math.floor(idx / 7);
                if (!acc[weekIdx]) {
                  acc[weekIdx] = { week: `Week ${weekIdx + 1}`, created: 0, resolved: 0 };
                }
                acc[weekIdx].created += item.created;
                acc[weekIdx].resolved += item.resolved;
                return acc;
              }, [] as { week: string; created: number; resolved: number }[])}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
              <Tooltip />
              <Legend />
              <Bar dataKey="created" name="Created" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="resolved" name="Resolved" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Users size={20} style={{ marginRight: "var(--spacing-2)", verticalAlign: "middle" }} />
            Agent Performance
          </h3>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Agent</th>
                <th style={{ textAlign: "right" }}>Assigned</th>
                <th style={{ textAlign: "right" }}>Resolved</th>
                <th style={{ textAlign: "right" }}>Avg Resolution Time</th>
                <th style={{ textAlign: "right" }}>SLA Compliance</th>
                <th style={{ width: 150 }}>Performance</th>
              </tr>
            </thead>
            <tbody>
              {agentPerformance.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "var(--spacing-8)" }}>
                    No agent data available
                  </td>
                </tr>
              ) : (
                agentPerformance.map((agent) => (
                  <tr key={agent.agent_id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                        <div className="avatar avatar-sm">
                          {agent.agent_name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()}
                        </div>
                        <span>{agent.agent_name}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: "right" }}>{agent.assigned_count}</td>
                    <td style={{ textAlign: "right" }}>{agent.resolved_count}</td>
                    <td style={{ textAlign: "right" }}>
                      {agent.avg_resolution_hours < 24
                        ? `${agent.avg_resolution_hours.toFixed(1)}h`
                        : `${(agent.avg_resolution_hours / 24).toFixed(1)}d`}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <span
                        className={`badge ${
                          agent.sla_compliance_rate >= 95
                            ? "badge-success"
                            : agent.sla_compliance_rate >= 80
                            ? "badge-warning"
                            : "badge-danger"
                        }`}
                      >
                        {agent.sla_compliance_rate.toFixed(1)}%
                      </span>
                    </td>
                    <td>
                      <div
                        style={{
                          height: 8,
                          background: "var(--color-gray-200)",
                          borderRadius: "var(--radius-full)",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${agent.sla_compliance_rate}%`,
                            background:
                              agent.sla_compliance_rate >= 95
                                ? "var(--color-success-500)"
                                : agent.sla_compliance_rate >= 80
                                ? "var(--color-warning-500)"
                                : "var(--color-error-500)",
                            borderRadius: "var(--radius-full)",
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {agentPerformance.length > 0 && (
              <tfoot>
                <tr style={{ background: "var(--color-gray-50)", fontWeight: "var(--font-weight-semibold)" }}>
                  <td>Team Average</td>
                  <td style={{ textAlign: "right" }}>
                    {Math.round(
                      agentPerformance.reduce((sum, a) => sum + a.assigned_count, 0) / agentPerformance.length
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {Math.round(
                      agentPerformance.reduce((sum, a) => sum + a.resolved_count, 0) / agentPerformance.length
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {(() => {
                      const avgHours =
                        agentPerformance.reduce((sum, a) => sum + a.avg_resolution_hours, 0) /
                        agentPerformance.length;
                      return avgHours < 24 ? `${avgHours.toFixed(1)}h` : `${(avgHours / 24).toFixed(1)}d`;
                    })()}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    {(
                      agentPerformance.reduce((sum, a) => sum + a.sla_compliance_rate, 0) /
                      agentPerformance.length
                    ).toFixed(1)}
                    %
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
