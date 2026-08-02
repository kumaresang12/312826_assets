import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getCase, getEmployees, assignCase, updateCase } from "../api-client";
import type { Case, Employee, Status } from "../types";
import Avatar, { getInitials } from "../components/Avatar";
import { PriorityBadge, StatusBadge, AvailabilityBadge } from "../components/Badges";
import SearchInput from "../components/SearchInput";

export default function AssignEmployee() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<Status | "">("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!caseId) return;
      try {
        const [caseResult, employeesResult] = await Promise.all([
          getCase(caseId),
          getEmployees(),
        ]);
        setCaseData(caseResult);
        setEmployees(employeesResult.items);
        setSelectedEmployee(caseResult.assignee_id || null);
        setSelectedStatus(caseResult.status);
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [caseId]);

  const handleAssign = async () => {
    if (!caseId || !selectedEmployee) return;

    setSubmitting(true);
    try {
      // Update status if changed
      if (selectedStatus && caseData && selectedStatus !== caseData.status) {
        await updateCase(caseId, { status: selectedStatus });
      }

      // Assign employee
      await assignCase(caseId, { employee_id: selectedEmployee });
      navigate("/requests");
    } catch (error) {
      console.error("Failed to assign:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const filteredEmployees = employees.filter((emp) =>
    emp.name.toLowerCase().includes(employeeSearch.toLowerCase()) ||
    emp.department.toLowerCase().includes(employeeSearch.toLowerCase()) ||
    emp.skills.some((s) => s.toLowerCase().includes(employeeSearch.toLowerCase()))
  );

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
        Loading...
      </div>
    );
  }

  if (!caseData) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "var(--color-gray-400)" }}>
        Case not found
      </div>
    );
  }

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div className="app-header">
        <div className="header-breadcrumb">
          <Link to="/requests" className="header-breadcrumb-link">Requests</Link>
          <span className="header-breadcrumb-separator"> / </span>
          <span className="header-breadcrumb-current">#{caseData.id} — Assign Employee</span>
        </div>
      </div>

      {/* Content */}
      <div className="app-content" style={{ display: "flex", gap: "16px", padding: "16px" }}>
        {/* Left Panel - Case Details */}
        <div className="card" style={{ width: "560px", flexShrink: 0 }}>
          {/* Critical indicator */}
          {caseData.priority === "Critical" && (
            <div style={{ height: "6px", background: "var(--color-error)", borderRadius: "4px 4px 0 0" }} />
          )}

          <div style={{ padding: "24px" }}>
            {/* Case ID and badges */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <span style={{ fontSize: "12px", color: "var(--color-primary)" }}>#{caseData.id}</span>
              <PriorityBadge priority={caseData.priority} />
              <StatusBadge status={caseData.status} />
            </div>

            {/* Title */}
            <h2 style={{ fontSize: "15px", fontWeight: 700, marginBottom: "16px", lineHeight: 1.4 }}>
              {caseData.title}
            </h2>

            <div style={{ borderTop: "1px solid var(--color-gray-200)", paddingTop: "16px" }}>
              {/* Meta grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>Reported by</div>
                  <div style={{ fontSize: "13px", color: "var(--color-gray-900)" }}>{caseData.reported_by.name}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>Category</div>
                  <div style={{ fontSize: "13px", color: "var(--color-gray-900)" }}>{caseData.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>Created</div>
                  <div style={{ fontSize: "13px", color: "var(--color-gray-900)" }}>{formatDate(caseData.created_at)}</div>
                </div>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>SLA deadline</div>
                  <div style={{ fontSize: "13px", color: "var(--color-error)" }}>{formatDate(caseData.sla_deadline)}</div>
                </div>
                {caseData.affected_service && (
                  <div>
                    <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>Affected service</div>
                    <div style={{ fontSize: "13px", color: "var(--color-gray-900)" }}>{caseData.affected_service}</div>
                  </div>
                )}
                {caseData.location && (
                  <div>
                    <div style={{ fontSize: "11px", color: "var(--color-gray-400)" }}>Location</div>
                    <div style={{ fontSize: "13px", color: "var(--color-gray-900)" }}>{caseData.location}</div>
                  </div>
                )}
              </div>

              {/* Description */}
              <div style={{ borderTop: "1px solid var(--color-gray-200)", paddingTop: "16px" }}>
                <div style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "8px" }}>Description</div>
                <p style={{ fontSize: "12px", color: "var(--color-gray-500)", lineHeight: 1.5 }}>
                  {caseData.description}
                </p>
              </div>

              {/* Update Status */}
              <div style={{ borderTop: "1px solid var(--color-gray-200)", paddingTop: "16px", marginTop: "16px" }}>
                <div style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "8px" }}>Update status</div>
                <select
                  className="form-input form-select"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as Status)}
                  style={{ maxWidth: "240px" }}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              {/* Internal Note */}
              <div style={{ marginTop: "16px" }}>
                <div style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "8px" }}>Internal note</div>
                <textarea
                  className="form-input"
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  placeholder="Add a note visible only to the team…"
                  style={{ minHeight: "80px" }}
                />
              </div>

              {/* Activity */}
              <div style={{ marginTop: "16px" }}>
                <div style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "8px" }}>Activity</div>
                <div className="activity-timeline">
                  {caseData.activities.map((activity) => (
                    <div key={activity.id} className="activity-item">
                      <div
                        className="activity-icon"
                        style={{
                          background:
                            activity.type === "assigned" ? "var(--color-primary)" :
                            activity.type === "status_changed" ? "var(--color-success)" :
                            activity.type === "comment_added" ? "#F472B6" :
                            "var(--color-primary-light)",
                        }}
                      />
                      <div className="activity-content">
                        <div className="activity-text">{activity.description}</div>
                        <div className="activity-time">{formatDate(activity.timestamp)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Employee Assignment */}
        <div className="card" style={{ flex: 1 }}>
          <div style={{ padding: "16px 24px", borderBottom: "1px solid var(--color-gray-200)" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Assign Employee</h3>
          </div>

          <div style={{ padding: "16px 24px" }}>
            {/* Search */}
            <div style={{ marginBottom: "16px" }}>
              <div style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "8px" }}>Search employee</div>
              <SearchInput
                value={employeeSearch}
                onChange={setEmployeeSearch}
                placeholder="🔍 Search by name or skill…"
              />
            </div>

            {/* Employee List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }}>
              {filteredEmployees.map((emp) => {
                const isSelected = selectedEmployee === emp.id;
                const isUnavailable = emp.availability === "On Leave" || emp.availability === "Unavailable";

                return (
                  <div
                    key={emp.id}
                    className={`employee-card ${isSelected ? "selected" : ""}`}
                    onClick={() => !isUnavailable && setSelectedEmployee(emp.id)}
                    style={{
                      opacity: isUnavailable ? 0.6 : 1,
                      cursor: isUnavailable ? "not-allowed" : "pointer",
                      background: isUnavailable ? "var(--color-gray-50)" : isSelected ? "var(--color-primary-bg)" : "white",
                    }}
                  >
                    <Avatar initials={getInitials(emp.name)} color={emp.avatar_color} size="xl" />
                    <div className="employee-card-info">
                      <div className="employee-card-name" style={{ color: isUnavailable ? "var(--color-gray-500)" : undefined }}>
                        {emp.name}
                      </div>
                      <div className="employee-card-role" style={{ color: isUnavailable ? "var(--color-gray-400)" : undefined }}>
                        {emp.department} · {emp.role}
                      </div>
                      <div className="employee-card-stats">
                        {isUnavailable 
                          ? `On leave until Jul 25`
                          : `${emp.active_tickets} active tickets · Avg resolve: ${emp.avg_resolve_time}h`
                        }
                      </div>
                    </div>
                    <div className="employee-card-actions">
                      {isUnavailable ? (
                        <span className="badge badge-on-leave">Unavailable</span>
                      ) : isSelected ? (
                        <button className="btn btn-primary btn-sm">✓ Assigned</button>
                      ) : (
                        <button className="btn btn-secondary btn-sm">Assign</button>
                      )}
                      <AvailabilityBadge availability={emp.availability} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* SLA Reminder */}
            <div className="sla-reminder" style={{ marginBottom: "16px" }}>
              <div className="sla-reminder-title">SLA reminder</div>
              <div className="sla-reminder-text">
                This is a {caseData.priority} ticket. Response required by 01:10 PM today.<br />
                Resolution deadline: 05:10 PM — 4 hours remaining.
              </div>
            </div>

            {/* Override Due Date */}
            <div style={{ marginBottom: "16px" }}>
              <div style={{ fontSize: "12px", color: "var(--color-gray-600)", marginBottom: "8px" }}>
                Override due date <span style={{ color: "var(--color-gray-400)" }}>(optional)</span>
              </div>
              <input
                type="datetime-local"
                className="form-input"
                style={{ maxWidth: "260px" }}
              />
            </div>
          </div>

          {/* Footer */}
          <div style={{
            padding: "16px 24px",
            borderTop: "1px solid var(--color-gray-200)",
            display: "flex",
            justifyContent: "space-between"
          }}>
            <button
              className="btn btn-secondary btn-lg"
              onClick={() => navigate("/requests")}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleAssign}
              disabled={!selectedEmployee || submitting}
            >
              {submitting ? "Saving..." : "Confirm assignment"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
