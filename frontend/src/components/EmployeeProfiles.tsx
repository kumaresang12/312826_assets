import { useState, useEffect } from "react";
import { Search, Eye, Edit } from "lucide-react";
import { getEmployees } from "../api-client";
import type { EmployeeWithMetrics } from "../types";

const AVATAR_COLORS: Record<string, string> = {
  JD: "var(--avatar-purple)",
  KP: "var(--avatar-teal)",
  SP: "var(--avatar-pink)",
  RT: "var(--color-high)",
  AN: "var(--color-primary)",
  AD: "var(--color-primary)",
  SL: "var(--color-primary-light)",
  MC: "var(--avatar-teal)",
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

function getRoleLabel(role: string): string {
  const roleMap: Record<string, string> = {
    junior_engineer: "Junior Engineer",
    mid_engineer: "Mid Engineer",
    senior_engineer: "Senior Engineer",
    admin: "Admin",
  };
  return roleMap[role] || role;
}

function getAvailabilityLabel(availability: string): string {
  const availMap: Record<string, string> = {
    available: "Available",
    busy: "Busy",
    on_leave: "On leave",
    unavailable: "Unavailable",
  };
  return availMap[availability] || availability;
}

function formatJoinDate(dateString: string): string {
  const date = new Date(dateString);
  return `Joined ${date.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`;
}

function formatLeaveDate(start: string | null, end: string | null): string {
  if (!start || !end) return "";
  const endDate = new Date(end);
  return `On leave: ${endDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

export default function EmployeeProfiles() {
  const [employees, setEmployees] = useState<EmployeeWithMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setLoading(true);
    getEmployees(searchQuery || undefined)
      .then(setEmployees)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [searchQuery]);

  // Filter out admin from display
  const displayEmployees = employees.filter((e) => e.role !== "admin");

  // Calculate summary stats
  const totalEmployees = displayEmployees.length;
  const availableCount = displayEmployees.filter((e) => e.availability === "available").length;
  const busyCount = displayEmployees.filter((e) => e.availability === "busy").length;
  const onLeaveCount = displayEmployees.filter((e) => e.availability === "on_leave").length;
  const avgTickets = totalEmployees > 0
    ? (displayEmployees.reduce((sum, e) => sum + e.active_tickets, 0) / totalEmployees).toFixed(1)
    : "0";
  const avgResolveTime = totalEmployees > 0
    ? (displayEmployees.reduce((sum, e) => sum + e.avg_resolve_time_hours, 0) / totalEmployees).toFixed(1)
    : "0";

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">Employees</h1>
        <div className="page-actions">
          <div className="search-input">
            <Search size={14} />
            <input
              type="text"
              placeholder="Search employees…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button className="btn btn-primary">
            + Add employee
          </button>
        </div>
      </header>

      <div className="page-body">
        {loading ? (
          <div className="loading">Loading employees...</div>
        ) : error ? (
          <div className="error">{error}</div>
        ) : displayEmployees.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon">👥</span>
            <p className="empty-state-text">No employees found</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: "240px" }}>EMPLOYEE</th>
                    <th style={{ width: "220px" }}>ROLE / SKILLS</th>
                    <th>ACTIVE TICKETS</th>
                    <th>RESOLVED</th>
                    <th>AVG TIME</th>
                    <th>AVAILABILITY</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {displayEmployees.map((employee) => {
                    const initials = getInitials(employee.name);
                    const isOnLeave = employee.availability === "on_leave";
                    
                    return (
                      <tr key={employee.id}>
                        <td>
                          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
                            <div
                              className="assignee-avatar"
                              style={{ 
                                backgroundColor: getAvatarColor(initials),
                                width: "36px",
                                height: "36px",
                                fontSize: "11px"
                              }}
                            >
                              {initials}
                            </div>
                            <div>
                              <div style={{ fontWeight: "var(--font-weight-medium)", marginBottom: "2px" }}>
                                {employee.name}
                              </div>
                              <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-muted)" }}>
                                {employee.email}
                              </div>
                              <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-muted)" }}>
                                {isOnLeave
                                  ? formatLeaveDate(employee.leave_start, employee.leave_end)
                                  : formatJoinDate(employee.join_date)}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ marginBottom: "var(--space-1)" }}>
                            {getRoleLabel(employee.role)} · {employee.specialization}
                          </div>
                          <div style={{ display: "flex", gap: "var(--space-1)", flexWrap: "wrap" }}>
                            {employee.skills.slice(0, 3).map((skill) => (
                              <span
                                key={skill}
                                style={{
                                  padding: "2px 6px",
                                  background: "var(--color-primary-bg)",
                                  color: "var(--color-primary)",
                                  borderRadius: "var(--radius-sm)",
                                  fontSize: "var(--font-size-base)",
                                }}
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: "var(--font-weight-medium)" }}>
                            {isOnLeave ? "0" : employee.active_tickets}
                          </div>
                          {!isOnLeave && employee.critical_tickets > 0 && (
                            <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-error)" }}>
                              {employee.critical_tickets} critical
                            </div>
                          )}
                          {!isOnLeave && employee.critical_tickets === 0 && (
                            <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-muted)" }}>
                              0 critical
                            </div>
                          )}
                        </td>
                        <td>
                          <div style={{ fontWeight: "var(--font-weight-medium)" }}>
                            {employee.resolved_this_month}
                          </div>
                          <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-muted)" }}>
                            this month
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: "var(--font-weight-medium)" }}>
                            {employee.avg_resolve_time_hours}h
                          </div>
                          <div style={{ fontSize: "var(--font-size-base)", color: "var(--color-text-muted)" }}>
                            avg resolve
                          </div>
                        </td>
                        <td>
                          <span className={`availability-badge ${employee.availability}`}>
                            {getAvailabilityLabel(employee.availability)}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "var(--space-2)" }}>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}
                            >
                              <Eye size={12} />
                              View
                            </button>
                            <button
                              className="btn btn-secondary btn-sm"
                              style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}
                            >
                              <Edit size={12} />
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="footer-stats">
              <div className="stat-item">
                <span className="stat-label">Total employees</span>
                <span className="stat-value">{totalEmployees}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Available</span>
                <span className="stat-value success">{availableCount}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Busy</span>
                <span className="stat-value warning">{busyCount}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">On leave</span>
                <span className="stat-value">{onLeaveCount}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg tickets/person</span>
                <span className="stat-value">{avgTickets}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Team avg resolve</span>
                <span className="stat-value">{avgResolveTime}h</span>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
