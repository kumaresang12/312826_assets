import { useState, useEffect } from "react";
import { getMonthlyReport } from "../api-client";
import type { MonthlyReport } from "../types";
import Avatar, { getInitials } from "../components/Avatar";

export default function Reports() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const data = await getMonthlyReport();
        setReport(data);
      } catch (error) {
        console.error("Failed to fetch report:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
        Loading reports...
      </div>
    );
  }

  if (!report) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
        Failed to load report
      </div>
    );
  }

  const maxVolume = Math.max(...report.daily_volume.map((d) => d.count));
  const maxCategoryCount = Math.max(...report.category_volume.map((c) => c.count));

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div className="app-header">
        <h1 className="header-title">Reports</h1>
        <div className="header-actions">
          <select className="dropdown-trigger" style={{ cursor: "pointer" }}>
            <option value="Jul 2026">Jul 2026 ⌄</option>
            <option value="Jun 2026">Jun 2026</option>
            <option value="May 2026">May 2026</option>
          </select>
          <button className="btn btn-secondary btn-lg">Export ↓</button>
          <button className="btn btn-primary btn-lg">Schedule report</button>
        </div>
      </div>

      {/* Content */}
      <div className="app-content" style={{ overflowY: "auto" }}>
        {/* KPI Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "16px", marginBottom: "16px" }}>
          <div className="kpi-card">
            <div className="kpi-card-label">Total this month</div>
            <div className="kpi-card-value" style={{ fontSize: "26px" }}>{report.metrics.total_tickets}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Resolved</div>
            <div className="kpi-card-value success" style={{ fontSize: "26px" }}>{report.metrics.resolved}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">SLA met</div>
            <div className="kpi-card-value primary" style={{ fontSize: "26px" }}>{report.metrics.sla_met_percent}%</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Avg resolve time</div>
            <div className="kpi-card-value" style={{ fontSize: "26px" }}>{report.metrics.avg_resolve_time}h</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">Reopened</div>
            <div className="kpi-card-value" style={{ fontSize: "26px", color: "var(--color-high)" }}>{report.metrics.reopened}</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card-label">CSAT score</div>
            <div className="kpi-card-value" style={{ fontSize: "26px" }}>{report.metrics.csat_score} ★</div>
          </div>
        </div>

        {/* Charts Row */}
        <div style={{ display: "grid", gridTemplateColumns: "620fr 560fr", gap: "16px", marginBottom: "16px" }}>
          {/* Ticket Volume Chart */}
          <div className="card">
            <div className="card-body">
              <h3 style={{ fontSize: "14px", fontWeight: 700 }}>Ticket volume — Jul 2026</h3>
              <p style={{ fontSize: "11px", color: "var(--color-gray-400)", marginBottom: "16px" }}>Daily ticket count</p>
              
              <div className="bar-chart" style={{ height: "140px", paddingLeft: "30px" }}>
                {report.daily_volume.map((day) => (
                  <div key={day.day} className="bar-item">
                    <div
                      className="bar-fill"
                      style={{
                        height: `${(day.count / maxVolume) * 100}%`,
                        background: day.is_spike ? "var(--color-error)" : "rgba(99, 102, 241, 0.7)",
                      }}
                    />
                    {day.is_spike && (
                      <span style={{ fontSize: "10px", color: "var(--color-error)", marginTop: "2px" }}>↑ spike</span>
                    )}
                    {(day.day === 1 || day.day === 7 || day.day === 14 || day.day === 19 || day.day === 21) && (
                      <span className="bar-label">{day.day}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="card">
            <div className="card-body">
              <h3 style={{ fontSize: "14px", fontWeight: 700, marginBottom: "16px" }}>Tickets by category</h3>
              
              {report.category_volume.map((cat) => (
                <div key={cat.category} style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "12px" }}>
                  <span style={{ width: "90px", fontSize: "12px", color: "var(--color-gray-600)" }}>{cat.category}</span>
                  <div style={{ flex: 1, height: "14px", background: "var(--color-gray-200)", borderRadius: "4px" }}>
                    <div
                      style={{
                        width: `${(cat.count / maxCategoryCount) * 100}%`,
                        height: "100%",
                        background: cat.color,
                        borderRadius: "4px",
                      }}
                    />
                  </div>
                  <span style={{ width: "30px", fontSize: "12px", color: "var(--color-gray-500)", textAlign: "right" }}>
                    {cat.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div style={{ display: "grid", gridTemplateColumns: "380fr 420fr 364fr", gap: "16px" }}>
          {/* Employee Performance */}
          <div className="card">
            <div className="card-body" style={{ padding: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: 700, marginBottom: "8px" }}>Employee performance</h3>
              
              <table className="table" style={{ fontSize: "12px" }}>
                <thead>
                  <tr>
                    <th style={{ background: "transparent", padding: "8px 4px" }}>EMPLOYEE</th>
                    <th style={{ background: "transparent", padding: "8px 4px" }}>RESOLVED</th>
                    <th style={{ background: "transparent", padding: "8px 4px" }}>SLA%</th>
                    <th style={{ background: "transparent", padding: "8px 4px" }}>AVG</th>
                  </tr>
                </thead>
                <tbody>
                  {report.employee_performance.map((perf) => {
                    const isOnLeave = perf.employee.availability === "On Leave";
                    return (
                      <tr key={perf.employee.id}>
                        <td style={{ padding: "8px 4px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <Avatar initials={getInitials(perf.employee.name)} color={perf.employee.avatar_color} size="sm" />
                            <span style={{ color: isOnLeave ? "var(--color-gray-400)" : undefined }}>
                              {perf.employee.name.split(" ")[0]} {perf.employee.name.split(" ")[1]?.[0]}.
                            </span>
                          </div>
                        </td>
                        <td style={{ 
                          padding: "8px 4px",
                          fontWeight: 700,
                          color: isOnLeave ? "var(--color-gray-300)" :
                            perf.resolved > 30 ? "var(--color-success)" : "var(--color-warning)"
                        }}>
                          {perf.resolved}
                        </td>
                        <td style={{ 
                          padding: "8px 4px",
                          color: isOnLeave ? "var(--color-gray-400)" :
                            perf.sla_percent >= 90 ? "var(--color-success-dark)" :
                            perf.sla_percent >= 80 ? "var(--color-warning-dark)" : "var(--color-gray-600)"
                        }}>
                          {perf.sla_percent}%
                        </td>
                        <td style={{ padding: "8px 4px", color: isOnLeave ? "var(--color-gray-400)" : undefined }}>
                          {perf.avg_time}h
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Avg Resolution Time Chart */}
          <div className="card">
            <div className="card-body" style={{ padding: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: 700 }}>Avg resolution time</h3>
              <p style={{ fontSize: "11px", color: "var(--color-gray-400)", marginBottom: "16px" }}>Hours — weekly trend</p>
              
              <div style={{ height: "160px", display: "flex", alignItems: "flex-end", gap: "40px", paddingLeft: "30px", paddingTop: "20px" }}>
                {report.weekly_resolve_time.map((week, idx) => (
                  <div key={week.week} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <span style={{ fontSize: "10px", color: "var(--color-primary)", marginBottom: "4px" }}>
                      {idx === 0 ? "4.1h" : idx === report.weekly_resolve_time.length - 1 ? "3.2h" : ""}
                    </span>
                    <div
                      style={{
                        width: "8px",
                        height: `${(week.hours / 6) * 100}px`,
                        background: "var(--color-primary)",
                        borderRadius: "4px",
                      }}
                    />
                    <span style={{ fontSize: "10px", color: "var(--color-gray-400)", marginTop: "8px" }}>{week.week}</span>
                  </div>
                ))}
              </div>
              
              <div style={{
                marginTop: "16px",
                padding: "8px 16px",
                background: "var(--color-primary-bg)",
                borderRadius: "4px",
                textAlign: "center",
                fontSize: "12px",
                color: "var(--color-primary-dark)",
              }}>
                ↓ 22% improvement vs Jun 2026
              </div>
            </div>
          </div>

          {/* SLA Compliance */}
          <div className="card">
            <div className="card-body" style={{ padding: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: 700, marginBottom: "8px" }}>SLA compliance</h3>
              
              <table className="table" style={{ fontSize: "12px" }}>
                <thead>
                  <tr>
                    <th style={{ background: "transparent", padding: "8px 4px" }}>PRIORITY</th>
                    <th style={{ background: "transparent", padding: "8px 4px" }}>TARGET</th>
                    <th style={{ background: "transparent", padding: "8px 4px" }}>ACTUAL</th>
                  </tr>
                </thead>
                <tbody>
                  {report.sla_compliance.map((sla) => {
                    const isOver = sla.actual_hours > sla.target_hours;
                    return (
                      <tr key={sla.priority} style={{
                        background: sla.priority === "Critical" ? "var(--color-error-bg)" : undefined
                      }}>
                        <td style={{ padding: "8px 4px" }}>
                          <span className={`badge badge-${sla.priority.toLowerCase()}`}>{sla.priority}</span>
                        </td>
                        <td style={{ padding: "8px 4px", color: "var(--color-gray-600)" }}>{sla.target_hours}h</td>
                        <td style={{ 
                          padding: "8px 4px",
                          color: isOver ? "var(--color-error)" : "var(--color-success-dark)"
                        }}>
                          {sla.actual_hours}h
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Overall Compliance */}
              <div style={{
                marginTop: "16px",
                padding: "12px",
                background: "var(--color-primary-bg)",
                borderRadius: "8px",
                textAlign: "center",
              }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--color-primary-dark)" }}>
                  Overall SLA compliance
                </div>
                <div style={{ fontSize: "22px", fontWeight: 700, color: "var(--color-primary)" }}>
                  87.4%
                </div>
              </div>

              {/* CSAT */}
              <div style={{
                marginTop: "8px",
                padding: "8px 12px",
                background: "var(--color-success-bg)",
                borderRadius: "8px",
                textAlign: "center",
              }}>
                <div style={{ fontSize: "12px", color: "var(--color-success-dark)" }}>
                  Customer satisfaction
                </div>
                <div style={{ fontSize: "18px", fontWeight: 700, color: "var(--color-success-dark)" }}>
                  4.6 / 5.0 ★
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
