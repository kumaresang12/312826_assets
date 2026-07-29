import { useState, useEffect } from "react";
import {
  Calendar,
  Download,
  FileText,
  CheckCircle,
  Clock,
  TrendingUp,
  Users,
  BarChart3,
  PieChart,
} from "lucide-react";
import {
  getReportSummary,
  getVolumeReport,
  getCategoriesReport,
  getResolutionTimeReport,
  getAgentPerformanceReport,
  exportReport,
} from "../api-client";
import type {
  ReportSummary,
  WeeklyVolume,
  CategoryBreakdown,
  AgentPerformance,
  DateRangePreset,
  User,
} from "../types";

interface ReportsProps {
  user: User;
}

const DATE_PRESETS: { value: DateRangePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last_7_days", label: "Last 7 Days" },
  { value: "last_30_days", label: "Last 30 Days" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "custom", label: "Custom Range" },
];

function getDateRange(preset: DateRangePreset): { from: string; to: string } {
  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  
  switch (preset) {
    case "today":
      return { from: todayStr, to: todayStr };
    case "yesterday": {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split("T")[0];
      return { from: yesterdayStr, to: yesterdayStr };
    }
    case "last_7_days": {
      const weekAgo = new Date(today);
      weekAgo.setDate(weekAgo.getDate() - 7);
      return { from: weekAgo.toISOString().split("T")[0], to: todayStr };
    }
    case "last_30_days": {
      const monthAgo = new Date(today);
      monthAgo.setDate(monthAgo.getDate() - 30);
      return { from: monthAgo.toISOString().split("T")[0], to: todayStr };
    }
    case "this_month": {
      const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return { from: firstOfMonth.toISOString().split("T")[0], to: todayStr };
    }
    case "last_month": {
      const firstOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      return {
        from: firstOfLastMonth.toISOString().split("T")[0],
        to: lastOfLastMonth.toISOString().split("T")[0],
      };
    }
    case "this_quarter": {
      const quarter = Math.floor(today.getMonth() / 3);
      const firstOfQuarter = new Date(today.getFullYear(), quarter * 3, 1);
      return { from: firstOfQuarter.toISOString().split("T")[0], to: todayStr };
    }
    default:
      return { from: "", to: "" };
  }
}

const CATEGORY_COLORS = [
  "#3b82f6",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
  "#6366f1",
  "#84cc16",
];

export default function Reports({ user: _user }: ReportsProps) {
  const [datePreset, setDatePreset] = useState<DateRangePreset>("last_30_days");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [volumeData, setVolumeData] = useState<WeeklyVolume[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryBreakdown[]>([]);
  const [resolutionData, setResolutionData] = useState<Array<{ date: string; avg_hours: number }>>([]);
  const [agentData, setAgentData] = useState<AgentPerformance[]>([]);

  const getEffectiveDateRange = () => {
    if (datePreset === "custom") {
      return { from: customFrom, to: customTo };
    }
    return getDateRange(datePreset);
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const { from, to } = getEffectiveDateRange();

      try {
        const [summaryData, volume, categories, resolution, agents] = await Promise.all([
          getReportSummary(from, to),
          getVolumeReport(from, to),
          getCategoriesReport(from, to),
          getResolutionTimeReport(from, to),
          getAgentPerformanceReport(from, to),
        ]);

        setSummary(summaryData);
        setVolumeData(volume);
        setCategoryData(categories);
        setResolutionData(resolution);
        setAgentData(agents);
      } catch (error) {
        console.error("Failed to fetch report data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [datePreset, customFrom, customTo]);

  const handleExport = async (format: "csv" | "pdf" | "excel") => {
    setExporting(true);
    const { from, to } = getEffectiveDateRange();
    try {
      const result = await exportReport(format, from, to);
      // In a real app, this would download the file
      alert(`Export ready: ${result.message}`);
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      setExporting(false);
    }
  };

  const maxVolumeCount = Math.max(...volumeData.map((d) => d.count), 1);
  const maxResolutionTime = Math.max(...resolutionData.map((d) => d.avg_hours), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Analytics and performance metrics</p>
        </div>
        <div className="page-actions">
          <div className="dropdown">
            <button className="btn btn-secondary" disabled={exporting}>
              <Download size={18} />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Date Range Selector */}
      <div className="card" style={{ marginBottom: "var(--spacing-6)" }}>
        <div className="card-body" style={{ padding: "var(--spacing-4)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)", flexWrap: "wrap" }}>
            <div className="filter-group">
              <Calendar size={18} color="var(--color-slate-500)" />
              <label className="filter-label">Date Range:</label>
              <select
                className="filter-select"
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}
              >
                {DATE_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            {datePreset === "custom" && (
              <>
                <div className="filter-group">
                  <label className="filter-label">From:</label>
                  <input
                    type="date"
                    className="filter-select"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                  />
                </div>
                <div className="filter-group">
                  <label className="filter-label">To:</label>
                  <input
                    type="date"
                    className="filter-select"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                  />
                </div>
              </>
            )}

            <div style={{ marginLeft: "auto", display: "flex", gap: "var(--spacing-2)" }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleExport("csv")}
                disabled={exporting}
              >
                CSV
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleExport("pdf")}
                disabled={exporting}
              >
                PDF
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => handleExport("excel")}
                disabled={exporting}
              >
                Excel
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading-overlay" style={{ position: "relative", minHeight: 400 }}>
          <div className="loading-spinner" />
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-icon blue">
                <FileText />
              </div>
              <div className="kpi-content">
                <div className="kpi-label">Total Requests</div>
                <div className="kpi-value">{summary?.total_requests || 0}</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon green">
                <CheckCircle />
              </div>
              <div className="kpi-content">
                <div className="kpi-label">Resolved</div>
                <div className="kpi-value">{summary?.resolved_requests || 0}</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon orange">
                <Clock />
              </div>
              <div className="kpi-content">
                <div className="kpi-label">Avg. Resolution Time</div>
                <div className="kpi-value">
                  {summary?.avg_resolution_time_hours
                    ? `${summary.avg_resolution_time_hours.toFixed(1)}h`
                    : "N/A"}
                </div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon green">
                <TrendingUp />
              </div>
              <div className="kpi-content">
                <div className="kpi-label">SLA Compliance</div>
                <div className="kpi-value">{summary?.sla_compliance_rate || 0}%</div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon purple">
                <Clock />
              </div>
              <div className="kpi-content">
                <div className="kpi-label">First Response Time</div>
                <div className="kpi-value">
                  {summary?.first_response_time_hours
                    ? `${summary.first_response_time_hours.toFixed(1)}h`
                    : "N/A"}
                </div>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-icon orange">
                <TrendingUp />
              </div>
              <div className="kpi-content">
                <div className="kpi-label">Reopen Rate</div>
                <div className="kpi-value">{summary?.reopen_rate || 0}%</div>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid-2 mb-6">
            {/* Volume by Week */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <BarChart3 size={18} style={{ marginRight: 8 }} />
                  Request Volume by Week
                </h3>
              </div>
              <div className="card-body">
                {volumeData.length === 0 ? (
                  <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                    <BarChart3 size={40} />
                    <p className="empty-state-text">No data for selected period</p>
                  </div>
                ) : (
                  <>
                    <div className="bar-chart" style={{ height: 200 }}>
                      {volumeData.map((point, index) => (
                        <div
                          key={index}
                          className="bar"
                          style={{
                            height: `${(point.count / maxVolumeCount) * 100}%`,
                          }}
                          title={`Week of ${point.week_start}: ${point.count} requests`}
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
                      <span>{volumeData[0]?.week_start}</span>
                      <span>{volumeData[volumeData.length - 1]?.week_start}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Requests by Category */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <PieChart size={18} style={{ marginRight: 8 }} />
                  Requests by Category
                </h3>
              </div>
              <div className="card-body">
                {categoryData.length === 0 ? (
                  <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                    <PieChart size={40} />
                    <p className="empty-state-text">No data for selected period</p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
                    {categoryData.slice(0, 8).map((cat, index) => (
                      <div key={cat.category_id} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
                        <div
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: "var(--radius-sm)",
                            background: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                            flexShrink: 0,
                          }}
                        />
                        <span className="text-sm" style={{ flex: 1, minWidth: 0 }}>
                          {cat.category_name}
                        </span>
                        <span className="text-sm text-muted">{cat.count}</span>
                        <div
                          style={{
                            width: 100,
                            height: 8,
                            background: "var(--color-slate-100)",
                            borderRadius: "var(--radius-full)",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${cat.percentage}%`,
                              height: "100%",
                              background: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                            }}
                          />
                        </div>
                        <span className="text-xs text-muted" style={{ width: 40, textAlign: "right" }}>
                          {cat.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Resolution Time Trend */}
          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">
                <TrendingUp size={18} style={{ marginRight: 8 }} />
                Resolution Time Trend
              </h3>
            </div>
            <div className="card-body">
              {resolutionData.length === 0 ? (
                <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                  <TrendingUp size={40} />
                  <p className="empty-state-text">No resolution data for selected period</p>
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      gap: 2,
                      height: 150,
                      padding: "var(--spacing-4) 0",
                    }}
                  >
                    {resolutionData.map((point, index) => (
                      <div
                        key={index}
                        style={{
                          flex: 1,
                          height: `${(point.avg_hours / maxResolutionTime) * 100}%`,
                          background: "var(--color-primary-500)",
                          borderRadius: "var(--radius-sm) var(--radius-sm) 0 0",
                          minHeight: 4,
                        }}
                        title={`${point.date}: ${point.avg_hours.toFixed(1)}h avg`}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "var(--font-size-xs)",
                      color: "var(--color-slate-400)",
                    }}
                  >
                    <span>{resolutionData[0]?.date}</span>
                    <span>{resolutionData[resolutionData.length - 1]?.date}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Agent Performance Table */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Users size={18} style={{ marginRight: 8 }} />
                Agent Performance
              </h3>
            </div>
            <div className="table-container">
              {agentData.length === 0 ? (
                <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                  <Users size={40} />
                  <p className="empty-state-text">No agent data for selected period</p>
                </div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Agent</th>
                      <th style={{ textAlign: "right" }}>Assigned</th>
                      <th style={{ textAlign: "right" }}>Resolved</th>
                      <th style={{ textAlign: "right" }}>Avg. Resolution</th>
                      <th style={{ textAlign: "right" }}>SLA Compliance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agentData.map((agent) => (
                      <tr key={agent.agent_id}>
                        <td className="font-medium">{agent.agent_name}</td>
                        <td style={{ textAlign: "right" }}>{agent.assigned_count}</td>
                        <td style={{ textAlign: "right" }}>{agent.resolved_count}</td>
                        <td style={{ textAlign: "right" }}>
                          {agent.avg_resolution_time_hours
                            ? `${agent.avg_resolution_time_hours.toFixed(1)}h`
                            : "N/A"}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <span
                            style={{
                              color:
                                agent.sla_compliance_rate >= 90
                                  ? "var(--color-success-600)"
                                  : agent.sla_compliance_rate >= 70
                                  ? "var(--color-warning-600)"
                                  : "var(--color-error-600)",
                              fontWeight: 500,
                            }}
                          >
                            {agent.sla_compliance_rate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
