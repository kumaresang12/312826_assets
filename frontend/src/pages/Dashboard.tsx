import { useState, useEffect } from "react";
import {
  getDashboardMetrics,
  getStatusBoard,
  getPriorityDistribution,
  getCategoryCountsApi,
  getEmployeeWorkload,
  getSLAHealth,
} from "../api-client";
import type {
  DashboardMetrics,
  StatusBoard,
  PriorityDistribution,
  CategoryCount,
  EmployeeWorkload,
  SLAHealth,
} from "../types";
import Avatar, { getInitials } from "../components/Avatar";
import { PriorityBadge, AvailabilityBadge } from "../components/Badges";

export default function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [statusBoard, setStatusBoard] = useState<StatusBoard | null>(null);
  const [priorityDist, setPriorityDist] = useState<PriorityDistribution | null>(null);
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [workload, setWorkload] = useState<EmployeeWorkload[]>([]);
  const [slaHealth, setSlaHealth] = useState<SLAHealth | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [metricsData, statusData, priorityData, catData, workloadData, slaData] =
          await Promise.all([
            getDashboardMetrics(),
            getStatusBoard(),
            getPriorityDistribution(),
            getCategoryCountsApi(),
            getEmployeeWorkload(),
            getSLAHealth(),
          ]);
        setMetrics(metricsData);
        setStatusBoard(statusData);
        setPriorityDist(priorityData);
        setCategories(catData);
        setWorkload(workloadData);
        setSlaHealth(slaData);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
        Loading dashboard...
      </div>
    );
  }

  const lastUpdated = new Date().toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }) + " · Jul 21, 2026";

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div className="app-header">
        <h1 className="header-title">Job Dashboard</h1>
        <span className="header-timestamp">Last updated: {lastUpdated}</span>
      </div>

      {/* Content */}
      <div className="app-content" style={{ overflowY: "auto" }}>
        {/* KPI Cards */}
        {metrics && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "16px", marginBottom: "16px" }}>
            <div className="kpi-card">
              <div className="kpi-card-label">Total tickets</div>
              <div className="kpi-card-value">{metrics.total_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-card-label">Open</div>
              <div className="kpi-card-value primary">{metrics.open_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-card-label">In Progress</div>
              <div className="kpi-card-value warning">{metrics.in_progress_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-card-label">Resolved today</div>
              <div className="kpi-card-value success">{metrics.resolved_today}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-card-label">SLA breached</div>
              <div className="kpi-card-value error">{metrics.sla_breached}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-card-label">Avg resolve time</div>
              <div className="kpi-card-value">{metrics.avg_resolve_time}h</div>
            </div>
          </div>
        )}

        {/* Main Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "620fr 560fr", gap: "16px" }}>
          {/* Left Column - Tickets by Status */}
          <div className="card">
            <div className="card-body">
              <h3 style={{ fontSize: "14px", fontWeight: 700, marginBottom: "16px" }}>Tickets by status</h3>
              
              {statusBoard && (
                <>
                  {/* Status Headers */}
                  <div className="kanban-board">
                    <div className="kanban-column">
                      <div className="kanban-column-header open">
                        Open · {statusBoard.distribution.open}
                      </div>
                      {statusBoard.open_cases.map((c) => (
                        <div key={c.id} className="kanban-card">
                          <div className="kanban-card-id">#{c.id}</div>
                          <PriorityBadge priority={c.priority} />
                          <div className="kanban-card-title">{c.title.slice(0, 30)}...</div>
                        </div>
                      ))}
                    </div>
                    <div className="kanban-column">
                      <div className="kanban-column-header in-progress">
                        In Progress · {statusBoard.distribution.in_progress}
                      </div>
                      {statusBoard.in_progress_cases.map((c) => (
                        <div key={c.id} className={`kanban-card ${c.priority === "Critical" ? "critical" : ""}`}>
                          <div className="kanban-card-id">#{c.id}</div>
                          <PriorityBadge priority={c.priority} />
                          <div className="kanban-card-title">{c.title.slice(0, 30)}...</div>
                        </div>
                      ))}
                    </div>
                    <div className="kanban-column">
                      <div className="kanban-column-header resolved">
                        Resolved · {statusBoard.distribution.resolved}
                      </div>
                      {statusBoard.resolved_cases.map((c) => (
                        <div key={c.id} className="kanban-card resolved">
                          <div className="kanban-card-id" style={{ color: "var(--color-gray-500)" }}>#{c.id}</div>
                          <PriorityBadge priority={c.priority} />
                          <div className="kanban-card-title">{c.title.slice(0, 30)}...</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Priority Distribution */}
                  {priorityDist && (
                    <div style={{ marginTop: "24px" }}>
                      <h4 style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "12px" }}>
                        Tickets by priority
                      </h4>
                      {[
                        { label: "Critical", value: priorityDist.critical, color: "var(--color-error)", max: 42 },
                        { label: "High", value: priorityDist.high, color: "var(--color-high)", max: 42 },
                        { label: "Medium", value: priorityDist.medium, color: "var(--color-warning)", max: 42 },
                        { label: "Low", value: priorityDist.low, color: "var(--color-gray-500)", max: 42 },
                      ].map((item) => (
                        <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                          <span style={{ width: "50px", fontSize: "11px", color: "var(--color-gray-400)" }}>{item.label}</span>
                          <div className="progress-bar" style={{ flex: 1 }}>
                            <div
                              className="progress-bar-fill"
                              style={{
                                width: `${(item.value / item.max) * 100}%`,
                                background: item.color,
                              }}
                            />
                          </div>
                          <span style={{ width: "20px", fontSize: "11px", color: item.color }}>{item.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Top Categories */}
                  {categories.length > 0 && (
                    <div style={{ marginTop: "24px" }}>
                      <h4 style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "12px" }}>
                        Top categories
                      </h4>
                      <div style={{ display: "flex", gap: "10px" }}>
                        {categories.map((cat) => (
                          <div
                            key={cat.category}
                            style={{
                              flex: 1,
                              padding: "8px",
                              background:
                                cat.category === "Infrastructure" ? "var(--color-primary-bg)" :
                                cat.category === "Network" ? "var(--color-warning-light)" :
                                cat.category === "Software" ? "var(--color-success-bg)" :
                                "var(--color-warning-bg)",
                              borderRadius: "8px",
                              textAlign: "center",
                            }}
                          >
                            <div style={{ fontSize: "18px", marginBottom: "4px" }}>{cat.icon}</div>
                            <div style={{ fontSize: "11px", color: "var(--color-gray-600)" }}>
                              {cat.category.slice(0, 8)} · {cat.count}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Column */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Employee Workload */}
            <div className="card">
              <div className="card-body">
                <h3 style={{ fontSize: "14px", fontWeight: 700, marginBottom: "16px" }}>Employee workload</h3>
                
                <table className="table" style={{ marginTop: 0 }}>
                  <thead>
                    <tr>
                      <th style={{ background: "transparent" }}>EMPLOYEE</th>
                      <th style={{ background: "transparent", textAlign: "center" }}>OPEN</th>
                      <th style={{ background: "transparent", textAlign: "center" }}>IN PROG</th>
                      <th style={{ background: "transparent", textAlign: "center" }}>RESOLVED</th>
                      <th style={{ background: "transparent" }}>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workload.map((item) => (
                      <tr key={item.employee.id} style={{
                        background: item.employee.availability === "On Leave" ? "var(--color-gray-50)" : undefined
                      }}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Avatar
                              initials={getInitials(item.employee.name)}
                              color={item.employee.avatar_color}
                              size="md"
                            />
                            <span style={{
                              color: item.employee.availability === "On Leave" ? "var(--color-gray-400)" : undefined
                            }}>
                              {item.employee.name}
                            </span>
                          </div>
                        </td>
                        <td style={{ textAlign: "center", color: item.employee.availability === "On Leave" ? "var(--color-gray-300)" : undefined }}>
                          {item.employee.availability === "On Leave" ? "—" : item.open_count}
                        </td>
                        <td style={{ textAlign: "center", color: item.employee.availability === "On Leave" ? "var(--color-gray-300)" : undefined }}>
                          {item.employee.availability === "On Leave" ? "—" : item.in_progress_count}
                        </td>
                        <td style={{ textAlign: "center", color: item.employee.availability === "On Leave" ? "var(--color-gray-300)" : "var(--color-success)" }}>
                          {item.employee.availability === "On Leave" ? "—" : item.resolved_count}
                        </td>
                        <td>
                          <AvailabilityBadge availability={
                            item.employee.availability === "Available" ? "Available" :
                            item.employee.availability === "Busy" ? "Busy" :
                            item.employee.availability
                          } />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SLA Health */}
            {slaHealth && (
              <div className="card">
                <div className="card-body">
                  <h3 style={{ fontSize: "14px", fontWeight: 700, marginBottom: "16px" }}>SLA health</h3>
                  
                  {/* SLA Bars */}
                  {[
                    { label: "Within SLA", value: slaHealth.within_sla_percent, color: "var(--color-success)", textColor: "var(--color-success-dark)" },
                    { label: "At risk", value: slaHealth.at_risk_percent, color: "var(--color-warning)", textColor: "var(--color-warning-dark)" },
                    { label: "Breached", value: slaHealth.breached_percent, color: "var(--color-error)", textColor: "var(--color-error-dark)" },
                  ].map((item) => (
                    <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "12px" }}>
                      <span style={{ width: "70px", fontSize: "12px", color: "var(--color-gray-600)" }}>{item.label}</span>
                      <div className="progress-bar" style={{ flex: 1, height: "12px" }}>
                        <div
                          className="progress-bar-fill"
                          style={{
                            width: `${item.value}%`,
                            background: item.color,
                          }}
                        />
                      </div>
                      <span style={{ width: "40px", fontSize: "12px", color: item.textColor }}>{item.value}%</span>
                    </div>
                  ))}

                  {/* Breached Cases */}
                  {slaHealth.breached_cases.length > 0 && (
                    <div style={{
                      marginTop: "16px",
                      padding: "12px",
                      background: "var(--color-error-bg)",
                      border: "1px solid #FCA5A5",
                      borderRadius: "8px",
                    }}>
                      <h4 style={{ fontSize: "11px", fontWeight: 700, color: "var(--color-error-dark)", marginBottom: "8px" }}>
                        ⚠ Breached tickets
                      </h4>
                      {slaHealth.breached_cases.map((c) => (
                        <div key={c.id} style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "4px" }}>
                          #{c.id} — {c.title.slice(0, 20)}... · {c.assignee_name} · {c.hours_overdue}h overdue
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
