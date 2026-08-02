import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { getEmployees } from "../api-client";
import type { Employee, EmployeeListResponse } from "../types";
import SearchInput from "../components/SearchInput";
import Avatar, { getInitials } from "../components/Avatar";
import { AvailabilityBadge } from "../components/Badges";

export default function EmployeeProfiles() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stats, setStats] = useState<EmployeeListResponse["stats"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await getEmployees({ search: search || undefined });
        setEmployees(data.items);
        setStats(data.stats);
      } catch (error) {
        console.error("Failed to fetch employees:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployees();
  }, [search]);

  const getSkillTagClass = (skill: string): string => {
    const s = skill.toLowerCase();
    if (s.includes("linux") || s.includes("aws") || s.includes("network")) return "infrastructure";
    if (s.includes("cisco") || s.includes("firewall")) return "network";
    if (s.includes("windows") || s.includes("office")) return "software";
    if (s.includes("docker") || s.includes("kubernetes") || s.includes("ci")) return "devops";
    return "default";
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div className="app-header">
        <h1 className="header-title">Employees</h1>
        <div className="header-actions">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="🔍 Search employees…"
          />
          <button className="btn btn-primary btn-lg">
            <Plus size={16} />
            Add employee
          </button>
        </div>
      </div>

      {/* Table Header */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "260px 240px 100px 80px 80px 100px 100px",
        gap: "16px",
        padding: "12px 24px",
        background: "var(--color-gray-50)",
        borderBottom: "1px solid var(--color-gray-200)",
        fontSize: "11px",
        color: "var(--color-gray-400)",
        textTransform: "uppercase",
      }}>
        <span>Employee</span>
        <span>Role / Skills</span>
        <span>Active Tickets</span>
        <span>Resolved</span>
        <span>Avg Time</span>
        <span>Availability</span>
        <span>Actions</span>
      </div>

      {/* Employee List */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {loading ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
            Loading...
          </div>
        ) : employees.length === 0 ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
            No employees found
          </div>
        ) : (
          employees.map((emp) => {
            const isOnLeave = emp.availability === "On Leave";
            return (
              <div
                key={emp.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "260px 240px 100px 80px 80px 100px 100px",
                  gap: "16px",
                  padding: "16px 24px",
                  background: "white",
                  borderBottom: "1px solid var(--color-gray-100)",
                  alignItems: "center",
                }}
              >
                {/* Employee Info */}
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <Avatar initials={getInitials(emp.name)} color={emp.avatar_color} size="lg" />
                  <div>
                    <div style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      color: isOnLeave ? "var(--color-gray-400)" : "var(--color-gray-900)"
                    }}>
                      {emp.name}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>
                      {emp.email}
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>
                      {isOnLeave 
                        ? `On leave: Jul 22–25` 
                        : `Joined ${new Date(emp.joined_date).toLocaleDateString("en-US", { month: "short", year: "numeric" })}`
                      }
                    </div>
                  </div>
                </div>

                {/* Role & Skills */}
                <div>
                  <div style={{
                    fontSize: "12px",
                    color: isOnLeave ? "var(--color-gray-400)" : "var(--color-gray-600)",
                    marginBottom: "4px"
                  }}>
                    {emp.role} · {emp.department}
                  </div>
                  <div>
                    {emp.skills.map((skill) => (
                      <span
                        key={skill}
                        className={`skill-tag ${isOnLeave ? "default" : getSkillTagClass(skill)}`}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Active Tickets */}
                <div>
                  <div style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    color: isOnLeave ? "var(--color-gray-300)" : "var(--color-gray-900)"
                  }}>
                    {isOnLeave ? "0" : emp.active_tickets}
                  </div>
                  {!isOnLeave && emp.critical_tickets > 0 && (
                    <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>
                      {emp.critical_tickets} critical
                    </div>
                  )}
                </div>

                {/* Resolved */}
                <div>
                  <div style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    color: isOnLeave ? "var(--color-gray-300)" : "var(--color-success)"
                  }}>
                    {emp.resolved_count}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>this month</div>
                </div>

                {/* Avg Time */}
                <div>
                  <div style={{
                    fontSize: "20px",
                    fontWeight: 700,
                    color: isOnLeave ? "var(--color-gray-300)" : "var(--color-gray-900)"
                  }}>
                    {emp.avg_resolve_time}h
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>avg resolve</div>
                </div>

                {/* Availability */}
                <div>
                  <AvailabilityBadge availability={emp.availability} />
                </div>

                {/* Actions */}
                <div style={{ display: "flex", gap: "12px" }}>
                  <button style={{
                    background: "none",
                    border: "none",
                    fontSize: "12px",
                    color: "var(--color-primary)",
                    cursor: "pointer",
                  }}>
                    View
                  </button>
                  <button style={{
                    background: "none",
                    border: "none",
                    fontSize: "12px",
                    color: "var(--color-gray-600)",
                    cursor: "pointer",
                  }}>
                    Edit
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Stats Footer */}
      {stats && (
        <div className="stats-footer">
          <div className="stat-item">
            <span className="stat-label">Total employees</span>
            <span className="stat-value">{stats.total}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Available</span>
            <span className="stat-value" style={{ color: "var(--color-success-dark)" }}>{stats.available}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Busy</span>
            <span className="stat-value" style={{ color: "var(--color-warning-dark)" }}>{stats.busy}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">On leave</span>
            <span className="stat-value" style={{ color: "var(--color-gray-500)" }}>{stats.on_leave}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Avg tickets/person</span>
            <span className="stat-value primary">{stats.avg_tickets_per_person}</span>
          </div>
          <div className="stat-item" style={{ borderRight: "none" }}>
            <span className="stat-label">Team avg resolve</span>
            <span className="stat-value">{stats.team_avg_resolve}h</span>
          </div>
        </div>
      )}
    </div>
  );
}
