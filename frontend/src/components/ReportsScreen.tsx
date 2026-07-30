import { useState, useEffect } from "react";
import {
  Calendar,
  Download,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  Target,
  Users,
  ChevronDown,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import { getReportData } from "../api-client";
import type {
  User,
  KPISummary,
  AgentPerformance,
  RequestsByCategory,
  RequestTrend,
} from "../types";

interface ReportsScreenProps {
  user: User;
}

const DATE_PRESETS = [
  { value: "today", label: "Today", days: 0 },
  { value: "7days", label: "Last 7 Days", days: 7 },
  { value: "30days", label: "Last 30 Days", days: 30 },
  { value: "thisMonth", label: "This Month", days: -1 },
  { value: "lastMonth", label: "Last Month", days: -2 },
  { value: "thisQuarter", label: "This Quarter", days: -3 },
  { value: "custom", label: "Custom Range", days: -4 },
];

const CATEGORY_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#84cc16",
];

export default function ReportsScreen({ user }: ReportsScreenProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [kpiData, setKpiData] = useState<KPISummary | null>(null);
  const [agentPerformance, setAgentPerformance] = useState<AgentPerformance[]>([]);
  const [categoryData, setCategoryData] = useState<RequestsByCategory[]>([]);
  const [trendData, setTrendData] = useState<RequestTrend[]>([]);

  const [datePreset, setDatePreset] = useState("30days");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Sort state for agent performance
  const [sortColumn, setSortColumn] = useState<string>("resolved_count");
  const [sortAsc, setSortAsc] = useState(false);

  // Export dropdown
  const [showExportMenu, setShowExportMenu] = useState(false);

  const getDateRange = () => {
    const now = new Date();
    let startDate = new Date();
    let endDate = new Date();

    switch (datePreset) {
      case "today":
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        break;
      case "7days":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30days":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "thisMonth":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        break;
      case "lastMonth":
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        break;
      case "thisQuarter":
        const quarter = Math.floor(now.getMonth() / 3);
        startDate = new Date(now.getFullYear(), quarter * 3, 1);
        endDate = new Date(now.getFullYear(), quarter * 3 + 3, 0, 23, 59, 59);
        break;
      case "custom":
        if (customStartDate && customEndDate) {
          startDate = new Date(customStartDate);
          endDate = new Date(customEndDate);
          endDate.setHours(23, 59, 59);
        }
        break;
    }

    return {
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
    };
  };

  const fetchReportData = async () => {
    setIsLoading(true);
    try {
      const { startDate, endDate } = getDateRange();
      const data = await getReportData(startDate, endDate);

      setKpiData(data.kpi_summary);
      setAgentPerformance(data.agent_performance);
      setCategoryData(data.requests_by_category);
      setTrendData(data.request_trends);
    } catch (error) {
      console.error("Failed to fetch report data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [datePreset, customStartDate, customEndDate]);

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortAsc(!sortAsc);
    } else {
      setSortColumn(column);
      setSortAsc(false);
    }
  };

  const sortedAgents = [...agentPerformance].sort((a, b) => {
    const aValue = a[sortColumn as keyof AgentPerformance];
    const bValue = b[sortColumn as keyof AgentPerformance];

    if (typeof aValue === "number" && typeof bValue === "number") {
      return sortAsc ? aValue - bValue : bValue - aValue;
    }
    if (typeof aValue === "string" && typeof bValue === "string") {
      return sortAsc ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue);
    }
    return 0;
  });

  const handleExport = (format: string) => {
    // Mock export - in real app would trigger download
    alert(`Exporting report as ${format.toUpperCase()}...`);
    setShowExportMenu(false);
  };

  const formatPercent = (value: number) => `${value.toFixed(1)}%`;
  const formatHours = (value: number) => {
    if (value < 1) return `${Math.round(value * 60)}m`;
    if (value < 24) return `${value.toFixed(1)}h`;
    return `${(value / 24).toFixed(1)}d`;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const kpiCards = kpiData
    ? [
        {
          label: "Total Requests",
          value: kpiData.total_requests,
          change: kpiData.total_change_pct,
          icon: <Target />,
          color: "blue",
        },
        {
          label: "Created vs Resolved",
          value: `${kpiData.created_count} / ${kpiData.resolved_count}`,
          change: null,
          icon: <CheckCircle />,
          color: "green",
          subtitle: "Created / Resolved",
        },
        {
          label: "Avg Resolution Time",
          value: formatHours(kpiData.avg_resolution_hours),
          change: kpiData.resolution_time_change_pct,
          icon: <Clock />,
          color: "purple",
          invertChange: true,
        },
        {
          label: "SLA Compliance",
          value: formatPercent(kpiData.sla_compliance_rate),
          change: null,
          icon: <CheckCircle />,
          color: "green",
        },
        {
          label: "First Response Time",
          value: formatHours(kpiData.avg_first_response_hours),
          change: null,
          icon: <Clock />,
          color: "amber",
        },
        {
          label: "Open Requests",
          value: kpiData.open_count,
          change: kpiData.open_change_pct,
          icon: <Users />,
          color: "amber",
        },
      ]
    : [];

  return (
    <div>
      {/* Date Range Selector */}
      <div className="card" style={{ marginBottom: "var(--spacing-4)" }}>
        <div
          style={{
            padding: "var(--spacing-4) var(--spacing-6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "var(--spacing-3)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)", flexWrap: "wrap" }}>
            <Calendar size={18} style={{ color: "var(--text-tertiary)" }} />

            {/* Date Preset Buttons */}
            <div style={{ display: "flex", gap: "var(--spacing-1)" }}>
              {DATE_PRESETS.filter((p) => p.value !== "custom").map((preset) => (
                <button
                  key={preset.value}
                  className={`btn btn-sm ${datePreset === preset.value ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => {
                    setDatePreset(preset.value);
                    setShowDatePicker(false);
                  }}
                >
                  {preset.label}
                </button>
              ))}
              <button
                className={`btn btn-sm ${datePreset === "custom" ? "btn-primary" : "btn-ghost"}`}
                onClick={() => setShowDatePicker(!showDatePicker)}
              >
                Custom
              </button>
            </div>

            {/* Custom Date Picker */}
            {showDatePicker && (
              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                <input
                  type="date"
                  className="form-input"
                  style={{ width: 140, padding: "var(--spacing-2)" }}
                  value={customStartDate}
                  onChange={(e) => {
                    setCustomStartDate(e.target.value);
                    setDatePreset("custom");
                  }}
                />
                <span style={{ color: "var(--text-tertiary)" }}>to</span>
                <input
                  type="date"
                  className="form-input"
                  style={{ width: 140, padding: "var(--spacing-2)" }}
                  value={customEndDate}
                  onChange={(e) => {
                    setCustomEndDate(e.target.value);
                    setDatePreset("custom");
                  }}
                />
              </div>
            )}
          </div>

          {/* Export Button */}
          <div className="dropdown" style={{ position: "relative" }}>
            <button
              className="btn btn-secondary"
              onClick={() => setShowExportMenu(!showExportMenu)}
            >
              <Download size={16} />
              Export
              <ChevronDown size={14} />
            </button>
            {showExportMenu && (
              <div className="dropdown-menu" style={{ right: 0, left: "auto" }}>
                <div className="dropdown-item" onClick={() => handleExport("pdf")}>
                  PDF Report
                </div>
                <div className="dropdown-item" onClick={() => handleExport("xlsx")}>
                  Excel (.xlsx)
                </div>
                <div className="dropdown-item" onClick={() => handleExport("csv")}>
                  CSV Data
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "var(--spacing-4)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="kpi-card">
                <div className="skeleton" style={{ width: 48, height: 48 }} />
                <div className="kpi-content">
                  <div className="skeleton skeleton-text short" />
                  <div className="skeleton skeleton-text medium" />
                </div>
              </div>
            ))
          : kpiCards.map((card, index) => (
              <div key={index} className="kpi-card">
                <div className={`kpi-icon ${card.color}`}>{card.icon}</div>
                <div className="kpi-content">
                  <div className="kpi-label">{card.label}</div>
                  <div className="kpi-value">{card.value}</div>
                  {card.change !== null && (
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
                          <TrendingDown size={14} />
                        ) : (
                          <TrendingUp size={14} />
                        )
                      ) : card.change >= 0 ? (
                        <TrendingUp size={14} />
                      ) : (
                        <TrendingDown size={14} />
                      )}
                      {Math.abs(card.change).toFixed(1)}% vs previous
                    </div>
                  )}
                  {card.subtitle && (
                    <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)" }}>
                      {card.subtitle}
                    </div>
                  )}
                </div>
              </div>
            ))}
      </div>

      {/* Charts Row */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: "var(--spacing-4)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        {/* Request Volume Trend */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Request Volume</h3>
          </div>
          <div className="chart-container">
            {isLoading ? (
              <div className="skeleton" style={{ width: "100%", height: "100%" }} />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} />
                  <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="created" name="Created" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Requests by Category */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 className="chart-title">Requests by Category</h3>
          </div>
          <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
            <div className="chart-container" style={{ flex: 1 }}>
              {isLoading ? (
                <div className="skeleton" style={{ width: "100%", height: "100%" }} />
              ) : categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="count"
                      nameKey="category_name"
                      paddingAngle={2}
                    >
                      {categoryData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => [value, "Requests"]} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    color: "var(--text-tertiary)",
                  }}
                >
                  No data available
                </div>
              )}
            </div>
            {/* Legend */}
            <div
              style={{
                padding: "var(--spacing-3)",
                display: "flex",
                flexWrap: "wrap",
                gap: "var(--spacing-2)",
                borderTop: "1px solid var(--border-light)",
              }}
            >
              {categoryData.slice(0, 6).map((cat, index) => (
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
                      background: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                    }}
                  />
                  <span style={{ color: "var(--text-secondary)" }}>
                    {cat.category_name}: {cat.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Resolution Time Trend */}
      <div className="chart-card" style={{ marginBottom: "var(--spacing-6)" }}>
        <div className="chart-header">
          <h3 className="chart-title">Resolution Time Trend</h3>
        </div>
        <div className="chart-container">
          {isLoading ? (
            <div className="skeleton" style={{ width: "100%", height: "100%" }} />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: "Hours", angle: -90, position: "insideLeft", style: { fontSize: 12 } }}
                />
                <Tooltip formatter={(value: number) => [`${value.toFixed(1)}h`, "Avg Resolution"]} />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Avg Resolution Time"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                {/* SLA target line - mock at 24h */}
                <Line
                  type="monotone"
                  dataKey={() => 24}
                  name="SLA Target"
                  stroke="#ef4444"
                  strokeDasharray="5 5"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Agent Performance Table */}
      {user.role === "admin" && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Agent Performance</h3>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("assigned_count")}
                    style={{ textAlign: "right" }}
                  >
                    Assigned
                    {sortColumn === "assigned_count" && (
                      <span className="sort-icon">
                        {sortAsc ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      </span>
                    )}
                  </th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("resolved_count")}
                    style={{ textAlign: "right" }}
                  >
                    Resolved
                    {sortColumn === "resolved_count" && (
                      <span className="sort-icon">
                        {sortAsc ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      </span>
                    )}
                  </th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("avg_resolution_hours")}
                    style={{ textAlign: "right" }}
                  >
                    Avg Resolution
                    {sortColumn === "avg_resolution_hours" && (
                      <span className="sort-icon">
                        {sortAsc ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      </span>
                    )}
                  </th>
                  <th
                    className="sortable"
                    onClick={() => handleSort("sla_compliance_rate")}
                    style={{ textAlign: "right" }}
                  >
                    SLA Compliance
                    {sortColumn === "sla_compliance_rate" && (
                      <span className="sort-icon">
                        {sortAsc ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      </span>
                    )}
                  </th>
                  <th style={{ textAlign: "right" }}>Satisfaction</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      <td><div className="skeleton skeleton-text medium" /></td>
                      <td><div className="skeleton skeleton-text short" /></td>
                      <td><div className="skeleton skeleton-text short" /></td>
                      <td><div className="skeleton skeleton-text short" /></td>
                      <td><div className="skeleton skeleton-text short" /></td>
                      <td><div className="skeleton skeleton-text short" /></td>
                    </tr>
                  ))
                ) : sortedAgents.length === 0 ? (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                        <Users size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                        <p className="empty-state-text">No agent data available</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  sortedAgents.map((agent) => {
                    const agentIndex = sortedAgents.indexOf(agent);
                    const isTopPerformer = agentIndex === 0 && sortColumn === "resolved_count" && !sortAsc;
                    const isBottomPerformer =
                      agentIndex === sortedAgents.length - 1 && sortColumn === "resolved_count" && !sortAsc;

                    return (
                      <tr
                        key={agent.agent_id}
                        style={{
                          background: isTopPerformer
                            ? "var(--color-success-50)"
                            : isBottomPerformer && sortedAgents.length > 2
                            ? "var(--color-warning-50)"
                            : undefined,
                        }}
                      >
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
                            <div className="user-avatar">
                              {getInitials(agent.agent_name)}
                            </div>
                            <div>
                              <div style={{ fontWeight: "var(--font-weight-medium)" }}>
                                {agent.agent_name}
                              </div>
                              {isTopPerformer && (
                                <span
                                  style={{
                                    fontSize: "var(--font-size-xs)",
                                    color: "var(--color-success-600)",
                                  }}
                                >
                                  Top Performer
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td style={{ textAlign: "right" }}>{agent.assigned_count}</td>
                        <td style={{ textAlign: "right", fontWeight: "var(--font-weight-medium)" }}>
                          {agent.resolved_count}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {formatHours(agent.avg_resolution_hours)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <span
                            style={{
                              color:
                                agent.sla_compliance_rate >= 90
                                  ? "var(--color-success-600)"
                                  : agent.sla_compliance_rate >= 75
                                  ? "var(--color-warning-600)"
                                  : "var(--color-error-600)",
                              fontWeight: "var(--font-weight-medium)",
                            }}
                          >
                            {formatPercent(agent.sla_compliance_rate)}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          {agent.satisfaction_score !== null ? (
                            <span>{agent.satisfaction_score.toFixed(1)} / 5.0</span>
                          ) : (
                            <span style={{ color: "var(--text-tertiary)" }}>N/A</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
