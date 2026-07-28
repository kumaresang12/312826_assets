import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Monitor, Wifi, Laptop, Printer } from "lucide-react";
import { getDashboard } from "../api-client";
import type { DashboardData, Category, Priority } from "../types";

const AVATAR_COLORS: Record<string, string> = {
  JD: "var(--avatar-purple)",
  KP: "var(--avatar-teal)",
  SP: "var(--avatar-pink)",
  RT: "var(--color-high)",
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

function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }) + " · " + date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getCategoryIcon(category: Category): React.ReactNode {
  const iconMap: Partial<Record<Category, React.ReactNode>> = {
    Infrastructure: <Monitor size={16} />,
    Network: <Wifi size={16} />,
    Software: <Laptop size={16} />,
    Hardware: <Printer size={16} />,
  };
  return iconMap[category] || <Monitor size={16} />;
}

function getAvailabilityLabel(availability: string): string {
  const availMap: Record<string, string> = {
    available: "Active",
    busy: "Busy",
    on_leave: "On leave",
    unavailable: "Unavailable",
  };
  return availMap[availability] || availability;
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Job Dashboard</h1>
        </header>
        <div className="loading">Loading dashboard...</div>
      </>
    );
  }

  if (error || !data) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Job Dashboard</h1>
        </header>
        <div className="error">{error || "Failed to load dashboard"}</div>
      </>
    );
  }

  const { summary, sla_health, breached_tickets, employee_workload, tickets_by_category, tickets_by_priority } = data;

  // Calculate priority counts from data
  const priorityMap: Record<Priority, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };
  tickets_by_priority.forEach((item) => {
    priorityMap[item.priority] = item.count;
  });

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Job Dashboard</h1>
        <span className="dashboard-updated">
          Last updated: {formatDateTime(summary.last_updated)}
        </span>
      </header>

      <div className="page-body" style={{ overflow: "auto" }}>
        <div className="dashboard-content">
          {/* KPI Cards */}
          <div className="kpi-cards">
            <div className="kpi-card">
              <div className="kpi-label">Total tickets</div>
              <div className="kpi-value">{summary.total_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Open</div>
              <div className="kpi-value primary">{summary.open_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">In Progress</div>
              <div className="kpi-value warning">{summary.in_progress_tickets}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Resolved today</div>
              <div className="kpi-value success">{summary.resolved_today}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">SLA breached</div>
              <div className="kpi-value error">{summary.sla_breached}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Avg resolve time</div>
              <div className="kpi-value">{summary.avg_resolve_time_hours}h</div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="dashboard-grid">
            {/* Tickets by Status */}
            <div className="dashboard-card">
              <h3 className="dashboard-card-title">Tickets by status</h3>
              <div style={{ display: "flex", gap: "var(--space-3)", marginBottom: "var(--space-4)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                  <div style={{ width: "12px", height: "12px", borderRadius: "var(--radius-full)", background: "var(--color-primary)" }} />
                  <span style={{ fontSize: "var(--font-size-md)", color: "var(--color-text-secondary)" }}>
                    Open · {summary.open_tickets}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                  <div style={{ width: "12px", height: "12px", borderRadius: "var(--radius-full)", background: "var(--color-warning)" }} />
                  <span style={{ fontSize: "var(--font-size-md)", color: "var(--color-text-secondary)" }}>
                    In Progress · {summary.in_progress_tickets}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                  <div style={{ width: "12px", height: "12px", borderRadius: "var(--radius-full)", background: "var(--color-success)" }} />
                  <span style={{ fontSize: "var(--font-size-md)", color: "var(--color-text-secondary)" }}>
                    Resolved · {summary.resolved_today}
                  </span>
                </div>
              </div>

              {/* Mini ticket cards grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "var(--space-2)" }}>
                {/* Open column */}
                <div>
                  {[1041, 1039, 1038].map((num, idx) => (
                    <div
                      key={`open-${num}`}
                      style={{
                        padding: "var(--space-2)",
                        background: "var(--color-bg-page)",
                        borderRadius: "var(--radius-sm)",
                        marginBottom: "var(--space-2)",
                        borderLeft: `3px solid ${idx === 0 ? "var(--color-high)" : idx === 1 ? "var(--color-medium)" : "var(--color-low)"}`,
                      }}
                    >
                      <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-primary)" }}>#INC-{num}</div>
                      <span className={`badge badge-${idx === 0 ? "high" : idx === 1 ? "medium" : "low"}`} style={{ fontSize: "9px", padding: "1px 4px" }}>
                        {idx === 0 ? "High" : idx === 1 ? "Medium" : "Low"}
                      </span>
                    </div>
                  ))}
                </div>
                {/* In Progress column */}
                <div>
                  {[1042, 1040, 1037].map((num, idx) => (
                    <div
                      key={`prog-${num}`}
                      style={{
                        padding: "var(--space-2)",
                        background: "var(--color-bg-page)",
                        borderRadius: "var(--radius-sm)",
                        marginBottom: "var(--space-2)",
                        borderLeft: `3px solid ${idx === 0 ? "var(--color-critical)" : idx === 1 ? "var(--color-medium)" : "var(--color-high)"}`,
                      }}
                    >
                      <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-primary)" }}>#INC-{num}</div>
                      <span className={`badge badge-${idx === 0 ? "critical" : idx === 1 ? "medium" : "high"}`} style={{ fontSize: "9px", padding: "1px 4px" }}>
                        {idx === 0 ? "Critical" : idx === 1 ? "Medium" : "High"}
                      </span>
                    </div>
                  ))}
                </div>
                {/* Resolved column */}
                <div>
                  {[1036, 1035].map((num, idx) => (
                    <div
                      key={`res-${num}`}
                      style={{
                        padding: "var(--space-2)",
                        background: "var(--color-bg-page)",
                        borderRadius: "var(--radius-sm)",
                        marginBottom: "var(--space-2)",
                        borderLeft: `3px solid ${idx === 0 ? "var(--color-low)" : "var(--color-medium)"}`,
                      }}
                    >
                      <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-primary)" }}>#INC-{num}</div>
                      <span className={`badge badge-${idx === 0 ? "low" : "medium"}`} style={{ fontSize: "9px", padding: "1px 4px" }}>
                        {idx === 0 ? "Low" : "Medium"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tickets by Priority */}
            <div className="dashboard-card">
              <h3 className="dashboard-card-title">Tickets by priority</h3>
              <div className="priority-stats">
                <div className="priority-stat-item critical">
                  <div className="priority-stat-value">{priorityMap.critical || 0}</div>
                  <div className="priority-stat-label">Critical</div>
                </div>
                <div className="priority-stat-item high">
                  <div className="priority-stat-value">{priorityMap.high || 0}</div>
                  <div className="priority-stat-label">High</div>
                </div>
                <div className="priority-stat-item medium">
                  <div className="priority-stat-value">{priorityMap.medium || 0}</div>
                  <div className="priority-stat-label">Medium</div>
                </div>
                <div className="priority-stat-item low">
                  <div className="priority-stat-value">{priorityMap.low || 0}</div>
                  <div className="priority-stat-label">Low</div>
                </div>
              </div>

              <div style={{ marginTop: "var(--space-4)" }}>
                <h4 style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-medium)", marginBottom: "var(--space-3)" }}>
                  Top categories
                </h4>
                <div className="category-stats">
                  {tickets_by_category.slice(0, 4).map((item) => (
                    <div key={item.category} className="category-stat-item">
                      <div className="category-icon">
                        {getCategoryIcon(item.category)}
                      </div>
                      <div className="category-info">
                        <div className="category-name">{item.category.split("/")[0].trim()}</div>
                        <div className="category-count">{item.count} tickets</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row */}
          <div className="dashboard-grid">
            {/* Employee Workload */}
            <div className="dashboard-card">
              <h3 className="dashboard-card-title">Employee workload</h3>
              <table className="workload-table">
                <thead>
                  <tr>
                    <th>EMPLOYEE</th>
                    <th>OPEN</th>
                    <th>IN PROG</th>
                    <th>RESOLVED</th>
                    <th>STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {employee_workload.map((emp) => {
                    const initials = getInitials(emp.employee_name);
                    const isOnLeave = emp.availability === "on_leave";
                    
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
                            <span>{emp.employee_name}</span>
                          </div>
                        </td>
                        <td>{isOnLeave ? "—" : emp.open_tickets}</td>
                        <td>{isOnLeave ? "—" : emp.in_progress_tickets}</td>
                        <td>{isOnLeave ? "—" : emp.resolved_tickets}</td>
                        <td>
                          <span className={`availability-badge ${emp.availability}`}>
                            {getAvailabilityLabel(emp.availability)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* SLA Health */}
            <div className="dashboard-card">
              <h3 className="dashboard-card-title">SLA health</h3>
              
              <div className="sla-health-bar">
                {sla_health.within_sla_percent > 0 && (
                  <div
                    className="sla-health-segment within"
                    style={{ width: `${sla_health.within_sla_percent}%` }}
                  >
                    {Math.round(sla_health.within_sla_percent)}%
                  </div>
                )}
                {sla_health.at_risk_percent > 0 && (
                  <div
                    className="sla-health-segment at-risk"
                    style={{ width: `${sla_health.at_risk_percent}%` }}
                  >
                    {Math.round(sla_health.at_risk_percent)}%
                  </div>
                )}
                {sla_health.breached_percent > 0 && (
                  <div
                    className="sla-health-segment breached"
                    style={{ width: `${sla_health.breached_percent}%` }}
                  >
                    {Math.round(sla_health.breached_percent)}%
                  </div>
                )}
              </div>

              <div className="sla-health-legend">
                <div className="sla-legend-item">
                  <div className="sla-legend-dot within" />
                  <span>Within SLA · {sla_health.within_sla_count}</span>
                </div>
                <div className="sla-legend-item">
                  <div className="sla-legend-dot at-risk" />
                  <span>At risk · {sla_health.at_risk_count}</span>
                </div>
                <div className="sla-legend-item">
                  <div className="sla-legend-dot breached" />
                  <span>Breached · {sla_health.breached_count}</span>
                </div>
              </div>

              {/* Breached Tickets */}
              {breached_tickets.length > 0 && (
                <div style={{ marginTop: "var(--space-4)" }}>
                  <h4 style={{ 
                    fontSize: "var(--font-size-lg)", 
                    fontWeight: "var(--font-weight-medium)", 
                    marginBottom: "var(--space-3)",
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                    color: "var(--color-error)"
                  }}>
                    <AlertTriangle size={16} />
                    Breached tickets
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                    {breached_tickets.map((ticket) => (
                      <Link
                        key={ticket.id}
                        to={`/requests/${ticket.id}`}
                        style={{
                          display: "block",
                          padding: "var(--space-2) var(--space-3)",
                          background: "var(--color-critical-bg)",
                          borderRadius: "var(--radius-sm)",
                          fontSize: "var(--font-size-md)",
                          color: "var(--color-critical-text)",
                          textDecoration: "none",
                        }}
                      >
                        {ticket.ticket_id} — {ticket.title.slice(0, 20)}... · {ticket.assignee_name || "Unassigned"} · {Math.round(ticket.overdue_hours)}h overdue
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
