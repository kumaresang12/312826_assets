import { useState, useEffect } from "react";
import { Download, Calendar, Star, TrendingDown } from "lucide-react";
import { getReports } from "../api-client";
import type { ReportData, Priority } from "../types";

const AVATAR_COLORS: Record<string, string> = {
  JD: "var(--avatar-purple)",
  KP: "var(--avatar-teal)",
  SP: "var(--avatar-pink)",
  RT: "var(--color-high)",
  AN: "var(--color-primary)",
};

function getInitials(name: string): string {
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return parts[0][0] + parts[parts.length - 1][0];
  }
  return name.slice(0, 2).toUpperCase();
}

function getAvatarColor(initials: string): string {
  return AVATAR_COLORS[initials] || "var(--avatar-purple)";
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function getPriorityTarget(priority: Priority): string {
  const targets: Record<Priority, string> = {
    critical: "4h",
    high: "8h",
    medium: "24h",
    low: "72h",
  };
  return targets[priority];
}

export default function Reports() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(7);
  const [selectedYear, setSelectedYear] = useState(2026);

  useEffect(() => {
    setLoading(true);
    getReports(selectedMonth, selectedYear)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedMonth, selectedYear]);

  if (loading) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Reports</h1>
        </header>
        <div className="loading">Loading reports...</div>
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Reports</h1>
        </header>
        <div className="error">{error || "Failed to load reports"}</div>
      </>
    );
  }

  const { monthly_report, employee_performance, sla_compliance, previous_period_comparison } = data;

  // Calculate max for bar chart
  const maxCategory = Math.max(...monthly_report.tickets_by_category.map(c => c.count), 1);

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Reports</h1>
        <div className="page-actions">
          <select
            className="form-select"
            value={`${selectedMonth}-${selectedYear}`}
            onChange={(e) => {
              const [m, y] = e.target.value.split("-");
              setSelectedMonth(parseInt(m));
              setSelectedYear(parseInt(y));
            }}
            style={{ minWidth: "120px" }}
          >
            {MONTHS.map((month, idx) => (
              <option key={month} value={`${idx + 1}-2026`}>
                {month.slice(0, 3)} 2026
              </option>
            ))}
          </select>
          <button className="btn btn-secondary">
            <Download size={14} />
            Export ↓
          </button>
          <button className="btn btn-primary">
            <Calendar size={14} />
            Schedule report
          </button>
        </div>
      </header>

      <div className="page-body" style={{ overflow: "auto" }}>
        <div className="reports-content">
          {/* KPI Cards */}
          <div className="report-kpis">
            <div className="kpi-card">
              <div className="kpi-label">Total this month</div>
              <div className="kpi-value">{monthly_report.total_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Resolved</div>
              <div className="kpi-value success">{monthly_report.resolved_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">SLA met</div>
              <div className="kpi-value primary">{monthly_report.sla_met_percent}%</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Avg resolve time</div>
              <div className="kpi-value">{monthly_report.avg_resolve_time_hours}h</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Reopened</div>
              <div className="kpi-value warning">{monthly_report.reopened_count}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">CSAT score</div>
              <div className="kpi-value" style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
                {monthly_report.csat_score}
                <Star size={16} fill="var(--color-warning)" stroke="var(--color-warning)" />
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="dashboard-grid">
            {/* Ticket Volume */}
            <div className="report-section" style={{ marginBottom: 0 }}>
              <h3 className="report-section-title">
                Ticket volume — {monthly_report.month} {monthly_report.year}
              </h3>
              <div style={{ fontSize: "var(--font-size-md)", color: "var(--color-text-muted)", marginBottom: "var(--space-3)" }}>
                Daily ticket count
              </div>
              
              {/* Simple bar chart representation */}
              <div style={{ display: "flex", alignItems: "flex-end", gap: "2px", height: "150px", paddingBottom: "var(--space-4)" }}>
                {monthly_report.daily_volume.slice(0, 21).map((day, idx) => {
                  const height = Math.max((day.count / 10) * 100, 5);
                  const isSpike = day.count > 5;
                  return (
                    <div key={day.date} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
                      <div
                        style={{
                          width: "100%",
                          height: `${height}%`,
                          background: isSpike ? "var(--color-primary)" : "var(--color-primary-bg)",
                          borderRadius: "2px 2px 0 0",
                          position: "relative",
                        }}
                      >
                        {isSpike && idx === 18 && (
                          <div style={{
                            position: "absolute",
                            top: "-20px",
                            left: "50%",
                            transform: "translateX(-50%)",
                            fontSize: "var(--font-size-base)",
                            color: "var(--color-primary)",
                            whiteSpace: "nowrap"
                          }}>
                            ↑ spike
                          </div>
                        )}
                      </div>
                      {(idx === 0 || idx === 6 || idx === 13 || idx === 18 || idx === 20) && (
                        <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-muted)", marginTop: "var(--space-1)" }}>
                          {idx + 1}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tickets by Category */}
            <div className="report-section" style={{ marginBottom: 0 }}>
              <h3 className="report-section-title">Tickets by category</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
                {monthly_report.tickets_by_category.map((item) => (
                  <div key={item.category} style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
                    <div style={{ width: "100px", fontSize: "var(--font-size-md)", color: "var(--color-text-secondary)" }}>
                      {item.category.split("/")[0].trim()}
                    </div>
                    <div style={{ flex: 1, background: "var(--color-bg-page)", borderRadius: "var(--radius-sm)", height: "20px", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${(item.count / maxCategory) * 100}%`,
                          height: "100%",
                          background: "var(--color-primary)",
                          borderRadius: "var(--radius-sm)",
                        }}
                      />
                    </div>
                    <div style={{ width: "30px", fontSize: "var(--font-size-md)", fontWeight: "var(--font-weight-medium)", textAlign: "right" }}>
                      {item.count}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Second Row */}
          <div className="dashboard-grid">
            {/* Employee Performance */}
            <div className="report-section" style={{ marginBottom: 0 }}>
              <h3 className="report-section-title">Employee performance</h3>
              <table className="workload-table">
                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>RESOLVED</th>
                    <th>SLA%</th>
                    <th>AVG</th>
                  </tr>
                </thead>
                <tbody>
                  {employee_performance.map((emp) => {
                    const initials = getInitials(emp.employee_name);
                    return (
                      <tr key={emp.employee_id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                            <div
                              className="assignee-avatar"
                              style={{ backgroundColor: getAvatarColor(initials) }}
                            >
                              {initials}
                            </div>
                            <span>
                              {emp.employee_name.split(" ")[0]} {emp.employee_name.split(" ")[1]?.[0]}.
                            </span>
                          </div>
                        </td>
                        <td style={{ fontWeight: "var(--font-weight-medium)" }}>{emp.resolved_count}</td>
                        <td style={{ color: emp.sla_percent >= 90 ? "var(--color-success)" : emp.sla_percent >= 80 ? "var(--color-warning)" : "var(--color-error)" }}>
                          {emp.sla_percent}%
                        </td>
                        <td>{emp.avg_resolve_time_hours}h</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Resolution Time Trend */}
            <div className="report-section" style={{ marginBottom: 0 }}>
              <h3 className="report-section-title">Avg resolution time</h3>
              <div style={{ fontSize: "var(--font-size-md)", color: "var(--color-text-muted)", marginBottom: "var(--space-3)" }}>
                Hours — weekly trend
              </div>
              
              {/* Simple line chart representation */}
              <div style={{ 
                display: "flex", 
                alignItems: "flex-end", 
                justifyContent: "space-around",
                height: "100px", 
                paddingBottom: "var(--space-4)",
                borderBottom: "1px solid var(--color-border)",
                marginBottom: "var(--space-3)"
              }}>
                {[4.1, 3.8, 3.5, 3.2].map((value, idx) => (
                  <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--space-2)" }}>
                    <div style={{ 
                      width: "12px", 
                      height: `${(value / 6) * 100}%`, 
                      background: "var(--color-primary)",
                      borderRadius: "var(--radius-sm)"
                    }} />
                    <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-muted)" }}>
                      W{idx + 1}
                    </div>
                  </div>
                ))}
              </div>
              
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{ fontSize: "var(--font-size-4xl)", fontWeight: "var(--font-weight-bold)" }}>
                    {monthly_report.avg_resolve_time_hours}h
                  </span>
                </div>
                {previous_period_comparison && (
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)", color: "var(--color-success)" }}>
                    <TrendingDown size={16} />
                    <span style={{ fontSize: "var(--font-size-md)" }}>
                      {Math.abs(previous_period_comparison)}% improvement vs Jun 2026
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Third Row */}
          <div className="dashboard-grid">
            {/* SLA Compliance */}
            <div className="report-section" style={{ marginBottom: 0 }}>
              <h3 className="report-section-title">SLA compliance</h3>
              <table className="workload-table">
                <thead>
                  <tr>
                    <th>PRIORITY</th>
                    <th>TARGET</th>
                    <th>ACTUAL</th>
                  </tr>
                </thead>
                <tbody>
                  {sla_compliance.map((item) => {
                    const isOverTarget = item.actual_avg_hours > item.target_hours;
                    return (
                      <tr key={item.priority}>
                        <td>
                          <span className={`badge badge-${item.priority}`}>
                            {item.priority.charAt(0).toUpperCase() + item.priority.slice(1)}
                          </span>
                        </td>
                        <td>{getPriorityTarget(item.priority)}</td>
                        <td style={{ color: isOverTarget ? "var(--color-error)" : "var(--color-success)" }}>
                          {item.actual_avg_hours}h
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              <div style={{ 
                marginTop: "var(--space-4)", 
                padding: "var(--space-3)", 
                background: "var(--color-primary-bg)", 
                borderRadius: "var(--radius-md)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <span style={{ fontSize: "var(--font-size-md)", color: "var(--color-text-secondary)" }}>
                  Overall SLA compliance
                </span>
                <span style={{ fontSize: "var(--font-size-3xl)", fontWeight: "var(--font-weight-bold)", color: "var(--color-primary)" }}>
                  {monthly_report.sla_met_percent}%
                </span>
              </div>
            </div>

            {/* Customer Satisfaction */}
            <div className="report-section" style={{ marginBottom: 0 }}>
              <h3 className="report-section-title">Customer satisfaction</h3>
              <div style={{ 
                display: "flex", 
                flexDirection: "column", 
                alignItems: "center", 
                justifyContent: "center",
                padding: "var(--space-8)",
                background: "var(--color-bg-page)",
                borderRadius: "var(--radius-md)"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
                  <span style={{ fontSize: "48px", fontWeight: "var(--font-weight-bold)", color: "var(--color-text-primary)" }}>
                    {monthly_report.csat_score}
                  </span>
                  <span style={{ fontSize: "var(--font-size-3xl)", color: "var(--color-text-muted)" }}>
                    / 5.0
                  </span>
                  <Star size={32} fill="var(--color-warning)" stroke="var(--color-warning)" />
                </div>
                
                {/* Star rating display */}
                <div style={{ display: "flex", gap: "var(--space-1)" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={24}
                      fill={star <= Math.round(monthly_report.csat_score) ? "var(--color-warning)" : "var(--color-border)"}
                      stroke={star <= Math.round(monthly_report.csat_score) ? "var(--color-warning)" : "var(--color-border)"}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
