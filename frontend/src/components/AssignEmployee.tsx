import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Search,
  Clock,
  AlertTriangle,
  CheckCircle,
  MapPin,
  User,
  Tag,
  Calendar,
  Server,
} from "lucide-react";
import { getTicket, getEmployees, assignTicket, updateTicket } from "../api-client";
import type { Ticket, Employee, TicketStatus } from "../types";

export default function AssignEmployee() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [dueDateOverride, setDueDateOverride] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [newStatus, setNewStatus] = useState<TicketStatus | "">("");
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    if (ticketId) {
      fetchData();
    }
  }, [ticketId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ticketData, employeesData] = await Promise.all([
        getTicket(ticketId!),
        getEmployees(),
      ]);
      setTicket(ticketData);
      setEmployees(employeesData);
      setSelectedEmployee(ticketData.assignee_id);
      setNewStatus(ticketData.status);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    try {
      const results = await getEmployees(searchQuery);
      setEmployees(results);
    } catch (error) {
      console.error("Failed to search employees:", error);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchQuery) {
        handleSearch();
      } else {
        getEmployees().then(setEmployees);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const handleAssign = async () => {
    if (!selectedEmployee || !ticketId) return;

    setAssigning(true);
    try {
      await assignTicket(ticketId, {
        employee_id: selectedEmployee,
        due_date_override: dueDateOverride || undefined,
        internal_note: internalNote || undefined,
      });

      if (newStatus && newStatus !== ticket?.status) {
        await updateTicket(ticketId, { status: newStatus });
      }

      alert("Ticket assigned successfully!");
      navigate("/");
    } catch (error) {
      console.error("Failed to assign ticket:", error);
      alert("Failed to assign ticket. Please try again.");
    } finally {
      setAssigning(false);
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
      case "Open":
        return "badge-open";
      case "In Progress":
        return "badge-in-progress";
      case "Resolved":
        return "badge-resolved";
      default:
        return "badge-open";
    }
  };

  const getAvailabilityBadgeClass = (status: string) => {
    switch (status) {
      case "Available":
        return "badge-available";
      case "Busy":
        return "badge-busy";
      case "On Leave":
        return "badge-on-leave";
      default:
        return "badge-unavailable";
    }
  };

  if (loading) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Assign Employee</h1>
        </header>
        <div className="page-content">
          <div className="loading">
            <div className="loading-spinner"></div>
          </div>
        </div>
      </>
    );
  }

  if (!ticket) {
    return (
      <>
        <header className="page-header">
          <h1 className="page-title">Assign Employee</h1>
        </header>
        <div className="page-content">
          <div className="card">
            <div className="card-body">
              <div className="empty-state">
                <div className="empty-state-title">Ticket not found</div>
                <p className="empty-state-text">
                  The ticket you're looking for doesn't exist.
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => navigate("/")}
                  style={{ marginTop: "var(--space-4)" }}
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="flex items-center gap-4">
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">Assign Employee</h1>
            <p className="page-subtitle">Ticket #{ticket.id}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleAssign}
            disabled={!selectedEmployee || assigning}
          >
            {assigning ? "Assigning..." : "Confirm Assignment"}
          </button>
        </div>
      </header>

      <div className="page-content">
        <div className="assign-layout">
          {/* Left Column - Ticket Details */}
          <div>
            {/* Ticket Header */}
            <div className="card" style={{ marginBottom: "var(--space-6)" }}>
              <div className="card-body">
                <div
                  className="flex items-center gap-3"
                  style={{ marginBottom: "var(--space-4)" }}
                >
                  <span className={`badge ${getPriorityBadgeClass(ticket.priority)}`}>
                    {ticket.priority}
                  </span>
                  <span className={`badge ${getStatusBadgeClass(ticket.status)}`}>
                    {ticket.status}
                  </span>
                  <span className="text-sm text-muted">#{ticket.id}</span>
                </div>

                <h2
                  style={{
                    fontSize: "var(--font-size-xl)",
                    fontWeight: "var(--font-weight-semibold)",
                    marginBottom: "var(--space-4)",
                  }}
                >
                  {ticket.title}
                </h2>

                <p
                  style={{
                    fontSize: "var(--font-size-sm)",
                    color: "var(--text-secondary)",
                    lineHeight: "var(--line-height-relaxed)",
                    marginBottom: "var(--space-6)",
                  }}
                >
                  {ticket.description}
                </p>

                <div className="ticket-info-grid">
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">Reporter</span>
                    <span className="ticket-info-value flex items-center gap-2">
                      <User size={14} />
                      {ticket.reporter_name}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">Category</span>
                    <span className="ticket-info-value flex items-center gap-2">
                      <Tag size={14} />
                      {ticket.category_name}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">Created</span>
                    <span className="ticket-info-value flex items-center gap-2">
                      <Calendar size={14} />
                      {ticket.created_at}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">SLA Deadline</span>
                    <span className="ticket-info-value flex items-center gap-2">
                      <Clock size={14} />
                      {ticket.sla_resolve_deadline}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">Affected Services</span>
                    <span className="ticket-info-value flex items-center gap-2">
                      <Server size={14} />
                      {ticket.affected_services.join(", ") || "None"}
                    </span>
                  </div>
                  <div className="ticket-info-item">
                    <span className="ticket-info-label">Location</span>
                    <span className="ticket-info-value flex items-center gap-2">
                      <MapPin size={14} />
                      {ticket.location}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Timeline */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Activity</h3>
              </div>
              <div className="card-body">
                {ticket.activities.length === 0 ? (
                  <div
                    className="empty-state"
                    style={{ padding: "var(--space-6)" }}
                  >
                    <p className="text-sm text-muted">No activity yet</p>
                  </div>
                ) : (
                  <div className="activity-timeline">
                    {ticket.activities.map((activity) => (
                      <div key={activity.id} className="activity-item">
                        <div className="activity-dot" />
                        <div className="activity-content">
                          <p className="activity-text">
                            <strong>{activity.actor_name}</strong>{" "}
                            {activity.activity_type === "Comment"
                              ? `added: "${activity.description}"`
                              : activity.description}
                            {activity.is_internal && (
                              <span
                                className="badge"
                                style={{
                                  marginLeft: 8,
                                  backgroundColor: "var(--color-gray-100)",
                                  color: "var(--text-muted)",
                                }}
                              >
                                Internal
                              </span>
                            )}
                          </p>
                          <p className="activity-time">{activity.created_at}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Assignment Form */}
          <div>
            {/* SLA Reminder */}
            <div className="sla-reminder">
              <div className="sla-reminder-title">
                <AlertTriangle size={16} />
                SLA Reminder
              </div>
              <div className="sla-reminder-content">
                <p>
                  This is a <strong>{ticket.priority}</strong> ticket
                </p>
                <p>Response required by: {ticket.sla_response_deadline}</p>
                <p>Resolution deadline: {ticket.sla_resolve_deadline}</p>
                <p
                  style={{
                    fontWeight: "var(--font-weight-semibold)",
                    color: "var(--color-warning-700)",
                  }}
                >
                  {ticket.priority === "Critical"
                    ? "4 hours remaining"
                    : ticket.priority === "High"
                    ? "8 hours remaining"
                    : "24 hours remaining"}
                </p>
              </div>
            </div>

            {/* Status Update */}
            <div className="card" style={{ marginBottom: "var(--space-4)" }}>
              <div className="card-header">
                <h3 className="card-title">Update Status</h3>
              </div>
              <div className="card-body">
                <select
                  className="form-input form-select"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as TicketStatus)}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>

            {/* Due Date Override */}
            <div className="card" style={{ marginBottom: "var(--space-4)" }}>
              <div className="card-header">
                <h3 className="card-title">Override Due Date (Optional)</h3>
              </div>
              <div className="card-body">
                <input
                  type="datetime-local"
                  className="form-input"
                  value={dueDateOverride}
                  onChange={(e) => setDueDateOverride(e.target.value)}
                />
              </div>
            </div>

            {/* Internal Note */}
            <div className="card" style={{ marginBottom: "var(--space-4)" }}>
              <div className="card-header">
                <h3 className="card-title">Internal Note (Optional)</h3>
              </div>
              <div className="card-body">
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Add a note visible only to team members..."
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  style={{ resize: "vertical" }}
                />
              </div>
            </div>

            {/* Employee Search */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Select Employee</h3>
              </div>
              <div className="card-body">
                <div
                  className="search-input-wrapper"
                  style={{ marginBottom: "var(--space-4)" }}
                >
                  <Search className="search-icon" size={16} />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search by name or skill..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div style={{ maxHeight: 400, overflowY: "auto" }}>
                  {employees.map((employee) => {
                    const isAssigned = employee.id === ticket.assignee_id;
                    const isSelected = employee.id === selectedEmployee;
                    const isUnavailable =
                      employee.availability_status === "On Leave" ||
                      employee.availability_status === "Unavailable";

                    return (
                      <div
                        key={employee.id}
                        className={`employee-card ${isSelected ? "selected" : ""}`}
                        onClick={() => {
                          if (!isUnavailable) {
                            setSelectedEmployee(employee.id);
                          }
                        }}
                        style={{
                          cursor: isUnavailable ? "not-allowed" : "pointer",
                          opacity: isUnavailable ? 0.6 : 1,
                        }}
                      >
                        <div className="employee-avatar">{employee.initials}</div>
                        <div className="employee-info">
                          <div className="employee-name">{employee.name}</div>
                          <div className="employee-role">
                            {employee.department} · {employee.role_level} Engineer
                          </div>
                          <div className="employee-stats">
                            <span>{employee.active_ticket_count} active tickets</span>
                            <span>Avg resolve: {employee.avg_resolve_time_hrs}h</span>
                          </div>
                        </div>
                        <div className="employee-actions">
                          <span
                            className={`badge ${getAvailabilityBadgeClass(
                              employee.availability_status
                            )}`}
                          >
                            {employee.availability_status}
                            {employee.leave_return_date &&
                              ` until ${employee.leave_return_date}`}
                          </span>
                          {isAssigned ? (
                            <span className="flex items-center gap-1 text-xs text-success">
                              <CheckCircle
                                size={14}
                                style={{ color: "var(--color-success-500)" }}
                              />
                              Assigned
                            </span>
                          ) : isSelected ? (
                            <span className="flex items-center gap-1 text-xs text-primary">
                              <CheckCircle
                                size={14}
                                style={{ color: "var(--color-primary-500)" }}
                              />
                              Selected
                            </span>
                          ) : (
                            <button
                              className="btn btn-sm btn-secondary"
                              disabled={isUnavailable}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isUnavailable) {
                                  setSelectedEmployee(employee.id);
                                }
                              }}
                            >
                              Assign
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
