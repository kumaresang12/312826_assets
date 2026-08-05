import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Ticket,
  Clock,
  CheckCircle,
  AlertTriangle,
  Timer,
  Server,
  Wifi,
  Code,
  HardDrive,
  Users,
  RefreshCw,
} from "lucide-react";
import { getDashboardData, getTickets, getEmployees } from "../api-client";
import type { DashboardData, Ticket as TicketType, Employee } from "../types";

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    try {
      const [dashboardData, ticketsData, employeesData] = await Promise.all([
        getDashboardData(),
        getTickets(),
        getEmployees(),
      ]);
      setData(dashboardData);
      setTickets(ticketsData);
      setEmployees(employeesData);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => fetchData(true), 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Job Dashboard</h1>
        </header>
        <div className="page-content">
          <div className="loading">
            <div className="loading-spinner"></div>
          </div>
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Job Dashboard</h1>
        </header>
        <div className="page-content">
          <div className="card">
            <div className="card-body">
              <div className="empty-state">
                <div className="empty-state-title">Failed to load data</div>
                <p className="empty-state-text">Please try again later.</p>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  const { metrics, tickets_by_priority, categories, breached_tickets, sla_health } = data;

  const openTickets = tickets.filter((t) => t.status === "Open");
  const inProgressTickets = tickets.filter((t) => t.status === "In Progress");
  const resolvedTickets = tickets.filter((t) => t.status === "Resolved");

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

  const getPriorityBadgeClass = (priority: string) => {
    switch (priority) {
      case "Critical":
        return "badge-critical";
      case "High":
        return "badge-high";
      case "Medium":
        return "badge-medium";
      case "Low":
        return "badge-low";
      default:
        return "badge-medium";
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Active":
        return "badge-available";
      case "Busy":
        return "badge-busy";
      case "On Leave":
      case "On leave":
        return "badge-on-leave";
      default:
        return "badge-unavailable";
    }
  };

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Job Dashboard</h1>
          <p className="page-subtitle">
            Last updated: {metrics.last_updated}
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={() => fetchData(true)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "loading-spinner" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      <div className="page-content">
        {/* Metrics Grid */}
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Total Tickets</span>
              <div className="metric-icon primary">
                <Ticket size={18} />
              </div>
            </div>
            <div className="metric-value">{metrics.total_tickets}</div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Open</span>
              <div className="metric-icon primary">
                <Clock size={18} />
              </div>
            </div>
            <div className="metric-value">{metrics.open_tickets}</div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">In Progress</span>
              <div className="metric-icon warning">
                <Timer size={18} />
              </div>
            </div>
            <div className="metric-value">{metrics.in_progress_tickets}</div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Resolved Today</span>
              <div className="metric-icon success">
                <CheckCircle size={18} />
              </div>
            </div>
            <div className="metric-value">{metrics.resolved_today}</div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">SLA Breached</span>
              <div className="metric-icon error">
                <AlertTriangle size={18} />
              </div>
            </div>
            <div className="metric-value">{metrics.sla_breached}</div>
          </div>

          <div className="metric-card">
            <div className="metric-card-header">
              <span className="metric-label">Avg Resolve Time</span>
              <div className="metric-icon primary">
                <Timer size={18} />
              </div>
            </div>
            <div className="metric-value">{metrics.avg_resolve_time_hrs}h</div>
          </div>
        </div>

        <div className="dashboard-grid">
          {/* Left Column */}
          <div>
            {/* Tickets by Status */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">Tickets by Status</h3>
              </div>
              <div className="card-body">
                <div className="tickets-by-status">
                  {/* Open Column */}
                  <div className="status-column">
                    <div className="status-column-header">
                      <span className="status-column-title">Open</span>
                      <span className="status-column-count">{openTickets.length}</span>
                    </div>
                    {openTickets.slice(0, 4).map((ticket) => (
                      <Link
                        key={ticket.id}
                        to={`/assign/${ticket.id}`}
                        className="ticket-card"
                      >
                        <div className="ticket-card-header">
                          <span className="ticket-id">#{ticket.id}</span>
                          <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`}>
                            {ticket.priority}
                          </span>
                        </div>
                        <p className="ticket-title">{ticket.title}</p>
                      </Link>
                    ))}
                  </div>

                  {/* In Progress Column */}
                  <div className="status-column">
                    <div className="status-column-header">
                      <span className="status-column-title">In Progress</span>
                      <span className="status-column-count">{inProgressTickets.length}</span>
                    </div>
                    {inProgressTickets.slice(0, 4).map((ticket) => (
                      <Link
                        key={ticket.id}
                        to={`/assign/${ticket.id}`}
                        className="ticket-card"
                      >
                        <div className="ticket-card-header">
                          <span className="ticket-id">#{ticket.id}</span>
                          <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`}>
                            {ticket.priority}
                          </span>
                        </div>
                        <p className="ticket-title">{ticket.title}</p>
                      </Link>
                    ))}
                  </div>

                  {/* Resolved Column */}
                  <div className="status-column">
                    <div className="status-column-header">
                      <span className="status-column-title">Resolved</span>
                      <span className="status-column-count">{resolvedTickets.length}</span>
                    </div>
                    {resolvedTickets.slice(0, 4).map((ticket) => (
                      <Link
                        key={ticket.id}
                        to={`/assign/${ticket.id}`}
                        className="ticket-card"
                      >
                        <div className="ticket-card-header">
                          <span className="ticket-id">#{ticket.id}</span>
                          <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`}>
                            {ticket.priority}
                          </span>
                        </div>
                        <p className="ticket-title">{ticket.title}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Employee Workload */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Employee Workload</h3>
                <Link to="/assign/INC-1042" className="btn btn-sm btn-secondary">
                  <Users size={14} />
                  Manage
                </Link>
              </div>
              <div className="card-body">
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Employee</th>
                        <th>Open</th>
                        <th>In Progress</th>
                        <th>Resolved</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.map((employee) => (
                        <tr key={employee.id}>
                          <td>
                            <div className="flex items-center gap-3">
                              <div
                                className="user-avatar"
                                style={{ width: 32, height: 32, fontSize: "0.75rem" }}
                              >
                                {employee.initials}
                              </div>
                              <span className="font-medium">{employee.name}</span>
                            </div>
                          </td>
                          <td>{employee.open_count}</td>
                          <td>{employee.in_progress_count}</td>
                          <td>{employee.resolved_count}</td>
                          <td>
                            <span
                              className={`badge ${getStatusBadgeClass(
                                employee.availability_status === "On Leave"
                                  ? "On leave"
                                  : employee.availability_status === "Busy"
                                  ? "Busy"
                                  : "Active"
                              )}`}
                            >
                              {employee.availability_status === "On Leave"
                                ? "On leave"
                                : employee.availability_status === "Busy"
                                ? "Busy"
                                : "Active"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div>
            {/* Tickets by Priority */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">Tickets by Priority</h3>
              </div>
              <div className="card-body">
                <div className="priority-pills">
                  <div className="priority-pill critical">
                    <span className="priority-label">Critical</span>
                    <span className="priority-count">{tickets_by_priority.critical}</span>
                  </div>
                  <div className="priority-pill high">
                    <span className="priority-label">High</span>
                    <span className="priority-count">{tickets_by_priority.high}</span>
                  </div>
                  <div className="priority-pill medium">
                    <span className="priority-label">Medium</span>
                    <span className="priority-count">{tickets_by_priority.medium}</span>
                  </div>
                  <div className="priority-pill low">
                    <span className="priority-label">Low</span>
                    <span className="priority-count">{tickets_by_priority.low}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Categories */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">Top Categories</h3>
              </div>
              <div className="card-body">
                <div className="categories-list">
                  {categories.map((category) => (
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

            {/* SLA Health */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-header">
                <h3 className="card-title">SLA Health</h3>
              </div>
              <div className="card-body">
                <div className="sla-health-grid">
                  <div className="sla-item within">
                    <div className="sla-value">{sla_health.within_sla_pct}%</div>
                    <div className="sla-label">Within SLA</div>
                  </div>
                  <div className="sla-item at-risk">
                    <div className="sla-value">{sla_health.at_risk_pct}%</div>
                    <div className="sla-label">At Risk</div>
                  </div>
                  <div className="sla-item breached">
                    <div className="sla-value">{sla_health.breached_pct}%</div>
                    <div className="sla-label">Breached</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Breached Tickets */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <AlertTriangle
                    size={16}
                    style={{ display: "inline", marginRight: "8px", color: "var(--color-error-500)" }}
                  />
                  Breached Tickets
                </h3>
              </div>
              <div className="card-body">
                {breached_tickets.length === 0 ? (
                  <div className="empty-state" style={{ padding: "var(--space-6)" }}>
                    <CheckCircle size={32} style={{ color: "var(--color-success-500)" }} />
                    <p className="text-sm text-secondary" style={{ marginTop: "var(--space-2)" }}>
                      No breached tickets
                    </p>
                  </div>
                ) : (
                  breached_tickets.map((ticket) => (
                    <Link
                      key={ticket.id}
                      to={`/assign/${ticket.id}`}
                      className="breached-ticket"
                    >
                      <div className="breached-ticket-info">
                        <div className="breached-ticket-id">#{ticket.id}</div>
                        <div className="breached-ticket-title">{ticket.title}</div>
                        <div className="breached-ticket-assignee">
                          {ticket.assignee_name || "Unassigned"}
                        </div>
                      </div>
                      <div className="breached-ticket-time">
                        {ticket.overdue_hours}h overdue
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
