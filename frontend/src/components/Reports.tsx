import { useEffect, useState } from "react";
import {
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  Star,
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  RotateCcw,
  Server,
  Wifi,
  Code,
  HardDrive,
} from "lucide-react";
import { getMonthlyReport, exportReport, scheduleReport } from "../api-client";
import type { MonthlyReport } from "../types";

export default function Reports() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState("2026-07");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchReport();
  }, [selectedMonth]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const data = await getMonthlyReport(selectedMonth);
      setReport(data);
    } catch (error) {
      console.error("Failed to fetch report:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: "csv" | "pdf") => {
    setExporting(true);
    try {
      const result = await exportReport(selectedMonth, format);
      alert(`${result.message}`);
    } catch (error) {
      console.error("Failed to export:", error);
    } finally {
      setExporting(false);
    }
  };

  const handleSchedule = async () => {
    try {
      const result = await scheduleReport({
        frequency: "weekly",
        recipients: ["admin@desk.com"],
        format: "pdf",
      });
      alert(`${result.message}`);
    } catch (error) {
      console.error("Failed to schedule:", error);
    }
  };

  const getCategoryIcon = (icon: string) => {
    switch (icon) {
      case "server":
        return <Server size={16} />;
      case "wifi":
        return <Wifi size={16} />;
      case "code":
        return <Code size={16} />;
      case "hard-drive":
        return <HardDrive size={16} />;
      default:
        return <Server size={16} />;
    }
  };

  const getMonthName = (monthStr: string) => {
    const [year, month] = monthStr.split("-");
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  if (loading) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Reports</h1>
        </header>
        <div className="page-content">
          <div className="loading">
            <div className="loading-spinner"></div>
          </div>
        </div>
      </>
    );
  }

  if (!report) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Reports</h1>
        </header>
        <div className="page-content">
          <div className="card">
            <div className="card-body">
              <div className="empty-state">
                <div className="empty-state-title">Failed to load report</div>
                <p className="empty-state-text">Please try again later.</p>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  const maxDailyCount = Math.max(...report.daily_volume.map((d) => d.count));

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">
            Monthly performance analytics for {getMonthName(selectedMonth)}
          </p>
        </div>
        <div className="reports-actions">
          <select
            className="form-input form-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            style={{ minWidth: 180 }}
          >
            <option value="2026-07">July 2026</option>
            <option value="2026-06">June 2026</option>
            <option value="2026-05">May 2026</option>
            <option value="2026-04">April 2026</option>
          </select>
          <button
            className="btn btn-secondary"
            onClick={() => handleExport("csv")}
            disabled={exporting}
          >
            <Download size={16} />
            Export
          </button>
          <button className="btn btn-primary" onClick={handleSchedule}>
            <Calendar size={16} />
            Schedule Report
          </button>
        </div>
      </header>

      <div className="page-content">
        {/* Monthly Summary KPIs */}
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Total Tickets</span>
              <div className="metric-icon primary">
                <FileText size={18} />
              </div>
            </div>
            <div className="metric-value">{report.total_tickets}</div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Resolved</span>
              <div className="metric-icon success">
                <CheckCircle size={18} />
              </div>
            </div>
            <div className="metric-value">{report.resolved_count}</div>
            <div className="metric-change positive">
              <TrendingUp size={14} />
              <span>+8% vs last month</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">SLA Met</span>
              <div className="metric-icon success">
                <CheckCircle size={18} />
              </div>
            </div>
            <div className="metric-value">{report.sla_met_pct}%</div>
            <div className="metric-change positive">
              <TrendingUp size={14} />
              <span>+2.1% improvement</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Avg Resolve Time</span>
              <div className="metric-icon primary">
                <Clock size={18} />
              </div>
            </div>
            <div className="metric-value">{report.avg_resolve_time_hrs}h</div>
            <div className="metric-change positive">
              <TrendingDown size={14} />
              <span>-0.5h improvement</span>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Reopened</span>
              <div className="metric-icon warning">
                <RotateCcw size={18} />
              </div>
            </div>
            <div className="metric-value">{report.reopened_count}</div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">CSAT Score</span>
              <div className="metric-icon warning">
                <Star size={18} />
              </div>
            </div>
            <div className="metric-value">{report.csat_score}</div>
            <div className="flex items-center gap-1" style={{ marginTop: 4 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={14}
                  fill={star <= Math.round(report.csat_score) ? "#f59e0b" : "none"}
                  stroke={star <= Math.round(report.csat_score) ? "#f59e0b" : "#d1d5db"}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          {/* Left Column */}
          <div>
            {/* Daily Ticket Volume */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">Daily Ticket Volume</h3>
              </div>
              <div className="card-body">
                <div className="chart-container">
                  {report.daily_volume.map((day) => (
                    <div key={day.date} className="chart-bar-wrapper">
                      <div
                        className={`chart-bar ${day.is_spike ? "spike" : ""}`}
                        style={{
                          height: `${(day.count / maxDailyCount) * 150}px`,
                        }}
                        title={`${day.date}: ${day.count} tickets${day.is_spike ? " (spike)" : ""}`}
                      />
                      <span className="chart-label">{day.date.split(" ")[1]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Employee Performance */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">Employee Performance</h3>
              </div>
              <div className="card-body">
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Resolved</th>
                        <th>SLA %</th>
                        <th>Avg Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.employee_performance.map((emp) => (
                        <tr key={emp.employee_id}>
                          <td className="font-medium">{emp.employee_name}</td>
                          <td>{emp.resolved_count}</td>
                          <td>
                            <span
                              className={`badge ${
                                emp.sla_percentage >= 95
                                  ? "badge-available"
                                  : emp.sla_percentage >= 90
                                  ? "badge-in-progress"
                                  : "badge-critical"
                              }`}
                            >
                              {emp.sla_percentage}%
                            </span>
                          </td>
                          <td>{emp.avg_resolution_time_hrs}h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Weekly Resolution Time Trend */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Weekly Resolution Time Trend</h3>
              </div>
              <div className="card-body">
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Week</th>
                        <th>Avg Time</th>
                        <th>Prev Period</th>
                        <th>Change</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.weekly_resolution_times.map((week) => {
                        const change = week.prev_period_hrs - week.avg_time_hrs;
                        const changePercent = (
                          (change / week.prev_period_hrs) *
                          100
                        ).toFixed(1);
                        return (
                          <tr key={week.week}>
                            <td className="font-medium">{week.week}</td>
                            <td>{week.avg_time_hrs}h</td>
                            <td className="text-muted">{week.prev_period_hrs}h</td>
                            <td>
                              <span
                                className={`metric-change ${
                                  change > 0 ? "positive" : "negative"
                                }`}
                              >
                                {change > 0 ? (
                                  <TrendingDown size={14} />
                                ) : (
                                  <TrendingUp size={14} />
                                )}
                                <span>
                                  {change > 0 ? "-" : "+"}
                                  {Math.abs(parseFloat(changePercent))}%
                                </span>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div>
            {/* Tickets by Category */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">Tickets by Category</h3>
              </div>
              <div className="card-body">
                <div className="categories-list">
                  {report.tickets_by_category.map((category) => (
                    <div key={category.category_id} className="category-item">
                      <div className="category-info">
                        <div className="category-icon">
                          {getCategoryIcon(category.icon)}
                        </div>
                        <span className="category-name">{category.category_name}</span>
                      </div>
                      <span className="category-count">{category.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SLA Compliance by Priority */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">SLA Compliance by Priority</h3>
              </div>
              <div className="card-body">
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Priority</th>
                        <th>Target</th>
                        <th>Actual</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.sla_compliance_by_priority.map((item) => {
                        const met = item.actual_pct >= item.target_pct;
                        return (
                          <tr key={item.priority}>
                            <td>
                              <span
                                className={`badge badge-${item.priority.toLowerCase()}`}
                              >
                                {item.priority}
                              </span>
                            </td>
                            <td>{item.target_pct}%</td>
                            <td className="font-medium">{item.actual_pct}%</td>
                            <td>
                              {met ? (
                                <CheckCircle
                                  size={16}
                                  className="text-success"
                                  style={{ color: "var(--color-success-500)" }}
                                />
                              ) : (
                                <AlertTriangle
                                  size={16}
                                  style={{ color: "var(--color-warning-500)" }}
                                />
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div
                  style={{
                    marginTop: "var(--space-4)",
                    padding: "var(--space-4)",
                    backgroundColor: "var(--color-success-50)",
                    borderRadius: "var(--radius-lg)",
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "var(--font-size-2xl)",
                      fontWeight: "var(--font-weight-bold)",
                      color: "var(--color-success-600)",
                    }}
                  >
                    {report.overall_sla_compliance_pct}%
                  </div>
                  <div
                    style={{
                      fontSize: "var(--font-size-sm)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    Overall SLA Compliance
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Satisfaction */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Customer Satisfaction</h3>
              </div>
              <div className="card-body" style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontSize: "var(--font-size-4xl)",
                    fontWeight: "var(--font-weight-bold)",
                    color: "var(--text-primary)",
                    marginBottom: "var(--space-2)",
                  }}
                >
                  {report.csat_score}
                </div>
                <div className="flex items-center justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={24}
                      fill={star <= Math.round(report.csat_score) ? "#f59e0b" : "none"}
                      stroke={star <= Math.round(report.csat_score) ? "#f59e0b" : "#d1d5db"}
                    />
                  ))}
                </div>
                <p
                  style={{
                    marginTop: "var(--space-3)",
                    fontSize: "var(--font-size-sm)",
                    color: "var(--text-secondary)",
                  }}
                >
                  Based on {report.resolved_count} survey responses
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
