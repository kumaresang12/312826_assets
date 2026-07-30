import { useState, useEffect } from "react";
import {
  Calendar,
  Download,
  TrendingUp,
  TrendingDown,
  Users,
  Clock,
  CheckCircle,
  AlertTriangle,
  FileText,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { getReportData, type ReportDataResponse } from "../api-client";
import type { User } from "../types";

interface ReportsProps {
  user: User;
}

type DatePreset = "today" | "7days" | "30days" | "thisMonth" | "lastMonth" | "thisQuarter" | "custom";

const presetLabels: Record<DatePreset, string> = {
  today: "Today",
  "7days": "Last 7 Days",
  "30days": "Last 30 Days",
  thisMonth: "This Month",
  lastMonth: "Last Month",
  thisQuarter: "This Quarter",
  custom: "Custom Range",
};

const categoryColors = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
];

export default function Reports(_props: ReportsProps) {
  const [datePreset, setDatePreset] = useState<DatePreset>("30days");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [reportData, setReportData] = useState<ReportDataResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const getDateRange = (): { start: Date; end: Date } => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    switch (datePreset) {
      case "today": {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
        return { start, end };
      }
      case "7days": {
        const start = new Date(end);
        start.setDate(start.getDate() - 7);
        return { start, end };
      }
      case "30days": {
        const start = new Date(end);
        start.setDate(start.getDate() - 30);
        return { start, end };
      }
      case "thisMonth": {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        return { start, end };
      }
      case "lastMonth": {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        return { start, end: lastMonthEnd };
      }
      case "thisQuarter": {
        const quarter = Math.floor(now.getMonth() / 3);
        const start = new Date(now.getFullYear(), quarter * 3, 1);
        return { start, end };
      }
      case "custom": {
        if (customStart && customEnd) {
          return { start: new Date(customStart), end: new Date(customEnd) };
        }
        const start = new Date(end);
        start.setDate(start.getDate() - 30);
        return { start, end };
      }
      default:
        return { start: new Date(), end: new Date() };
    }
  };

  useEffect(() => {
    const fetchReport = async () => {
      setIsLoading(true);
      try {
        const { start, end } = getDateRange();
        const data = await getReportData(start.toISOString(), end.toISOString());
        setReportData(data);
      } catch (error) {
        console.error("Failed to fetch report data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReport();
  }, [datePreset, customStart, customEnd]);

  const handleExport = (format: "pdf" | "xlsx" | "csv") => {
    // Mock export - in production this would call an API
    const filename = `report-${new Date().toISOString().split("T")[0]}.${format}`;
    alert(`Exporting report as ${filename}`);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num);
  };

  const formatHours = (hours: number) => {
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    if (hours < 24) return `${hours.toFixed(1)}h`;
    return `${(hours / 24).toFixed(1)}d`;
  };

  if (isLoading) {
    return (
      <div>
        <div className="skeleton" style={{ height: 48, marginBottom: "var(--spacing-6)" }} />
        <div className="kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 120 }} />
          ))}
        </div>
      </div>
    );
  }

  const kpi = reportData?.kpi_summary;

  return (
    <div>
      {/* Date Range Selector */}
      <div className="card mb-6">
        <div className="card-body" style={{ padding: "var(--spacing-4)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "var(--spacing-4)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
              <Calendar size={20} style={{ color: "var(--text-tertiary)" }} />
              <select
                className="form-select"
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value as DatePreset)}
                style={{ width: "auto" }}
              >
                {Object.entries(presetLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              {datePreset === "custom" && (
                <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                  <input
                    type="date"
                    className="form-input"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    style={{ width: "auto" }}
                  />
                  <span style={{ color: "var(--text-tertiary)" }}>to</span>
                  <input
                    type="date"
                    className="form-input"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    style={{ width: "auto" }}
                  />
                </div>
              )}
            </div>

            <div className="dropdown">
              <button className="btn btn-secondary">
                <Download size={18} />
                Export
              </button>
              <div className="dropdown-menu" style={{ display: "none" }}>
                <div className="dropdown-item" onClick={() => handleExport("pdf")}>
                  <FileText size={16} />
                  Export as PDF
                </div>
                <div className="dropdown-item" onClick={() => handleExport("xlsx")}>
                  <FileText size={16} />
                  Export as Excel
                </div>
                <div className="dropdown-item" onClick={() => handleExport("csv")}>
                  <FileText size={16} />
                  Export as CSV
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      {kpi && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-icon blue">
              <FileText />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Total Requests</div>
              <div className="kpi-value">{formatNumber(kpi.total_requests)}</div>
              <div className={`kpi-change ${kpi.total_change_pct >= 0 ? "positive" : "negative"}`}>
                {kpi.total_change_pct >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                {Math.abs(kpi.total_change_pct).toFixed(1)}% from previous period
              </div>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon green">
              <CheckCircle />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Resolved Requests</div>
              <div className="kpi-value">{formatNumber(kpi.resolved_count)}</div>
              <div className={`kpi-change ${kpi.resolved_change_pct >= 0 ? "positive" : "negative"}`}>
                {kpi.resolved_change_pct >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                {Math.abs(kpi.resolved_change_pct).toFixed(1)}% from previous period
              </div>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon amber">
              <Clock />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">Avg. Resolution Time</div>
              <div className="kpi-value">{formatHours(kpi.avg_resolution_hours)}</div>
              <div className="kpi-change" style={{ color: "var(--text-tertiary)" }}>
                First response: {formatHours(kpi.avg_first_response_hours)}
              </div>
            </div>
          </div>

          <div className="kpi-card">
            <div className="kpi-icon purple">
              <AlertTriangle />
            </div>
            <div className="kpi-content">
              <div className="kpi-label">SLA Compliance</div>
              <div className="kpi-value">{kpi.sla_compliance_rate.toFixed(1)}%</div>
              <div
                className="kpi-change"
                style={{
                  color:
                    kpi.sla_compliance_rate >= 95
                      ? "var(--color-success-600)"
                      : kpi.sla_compliance_rate >= 80
                      ? "var(--color-warning-600)"
                      : "var(--color-error-600)",
                }}
              >
                {kpi.sla_compliance_rate >= 95
                  ? "Excellent"
                  : kpi.sla_compliance_rate >= 80
                  ? "Good"
                  : "Needs Improvement"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "var(--spacing-6)", marginBottom: "var(--spacing-6)" }}>
        {/* Request Volume Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Request Volume</h3>
          </div>
          <div className="chart-container">
            {reportData?.request_trends && reportData.request_trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData.request_trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={{ stroke: "#e5e7eb" }}
                    tickFormatter={(value) => {
                      const date = new Date(value);
                      return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                    }}
                  />
                  <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    labelFormatter={(value) => {
                      const date = new Date(value);
                      return date.toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      });
                    }}
                  />
                  <Bar dataKey="created" fill="#3b82f6" name="Created" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" fill="#10b981" name="Resolved" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ height: "100%" }}>
                <p className="empty-state-text">No trend data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Requests by Category */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Requests by Category</h3>
          </div>
          <div className="chart-container" style={{ height: 240 }}>
            {reportData?.requests_by_category && reportData.requests_by_category.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={reportData.requests_by_category}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    dataKey="count"
                    nameKey="category_name"
                    paddingAngle={2}
                  >
                    {reportData.requests_by_category.map((_, idx) => (
                      <Cell key={`cell-${idx}`} fill={categoryColors[idx % categoryColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-state" style={{ height: "100%" }}>
                <p className="empty-state-text">No category data available</p>
              </div>
            )}
          </div>
          {/* Legend */}
          {reportData?.requests_by_category && (
            <div style={{ padding: "var(--spacing-3)", display: "flex", flexWrap: "wrap", gap: "var(--spacing-2)" }}>
              {reportData.requests_by_category.map((cat, index) => (
                <div
                  key={cat.category_id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--spacing-1)",
                    fontSize: "var(--font-size-xs)",
                  }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      background: categoryColors[index % categoryColors.length],
                    }}
                  />
                  <span style={{ color: "var(--text-secondary)" }}>
                    {cat.category_name}: {cat.count} ({cat.percentage.toFixed(0)}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Resolution Time Trend */}
      <div className="chart-card mb-6">
        <div className="chart-header">
          <h3 className="chart-title">Resolution Time Trend</h3>
        </div>
        <div className="chart-container">
          {reportData?.request_trends && reportData.request_trends.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={reportData.request_trends.map((t) => ({
                  ...t,
                  avgResolution: Math.random() * 20 + 5, // Mock data for resolution time
                  slaTarget: 24, // 24 hour SLA target line
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={{ stroke: "#e5e7eb" }}
                  tickFormatter={(value) => {
                    const date = new Date(value);
                    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  }}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: "Hours", angle: -90, position: "insideLeft", fontSize: 12 }}
                />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="avgResolution"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                  name="Avg Resolution"
                />
                <Line
                  type="monotone"
                  dataKey="slaTarget"
                  stroke="#ef4444"
                  strokeWidth={1}
                  strokeDasharray="5 5"
                  dot={false}
                  name="SLA Target"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ height: "100%" }}>
              <p className="empty-state-text">No resolution time data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Users size={20} style={{ marginRight: "var(--spacing-2)" }} />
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
                <th style={{ textAlign: "right" }}>Avg Resolution</th>
                <th style={{ textAlign: "right" }}>SLA Compliance</th>
              </tr>
            </thead>
            <tbody>
              {reportData?.agent_performance && reportData.agent_performance.length > 0 ? (
                reportData.agent_performance.map((agent) => (
                  <tr key={agent.agent_id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                        <div
                          className="user-avatar"
                          style={{
                            width: 32,
                            height: 32,
                            fontSize: "var(--font-size-xs)",
                          }}
                        >
                          {agent.agent_name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                        {agent.agent_name}
                      </div>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 500 }}>
                      {agent.assigned_count}
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 500 }}>
                      {agent.resolved_count}
                    </td>
                    <td style={{ textAlign: "right" }}>{formatHours(agent.avg_resolution_hours)}</td>
                    <td style={{ textAlign: "right" }}>
                      <span
                        style={{
                          fontWeight: 500,
                          color:
                            agent.sla_compliance_rate >= 95
                              ? "var(--color-success-600)"
                              : agent.sla_compliance_rate >= 80
                              ? "var(--color-warning-600)"
                              : "var(--color-error-600)",
                        }}
                      >
                        {agent.sla_compliance_rate.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>
                    <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                      <Users size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                      <p className="empty-state-text">No agent performance data available</p>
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
