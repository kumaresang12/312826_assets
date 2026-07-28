import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { Search, Check, AlertTriangle, Clock, User } from "lucide-react";
import {
  getRequest,
  getEmployees,
  assignRequest,
  updateRequestStatus,
  getRequestActivity,
  addInternalNote,
  getInternalNotes,
} from "../api-client";
import type {
  Request,
  EmployeeWithMetrics,
  ActivityLog,
  InternalNote,
  Status,
} from "../types";

const AVATAR_COLORS: Record<string, string> = {
  JD: "var(--avatar-purple)",
  KP: "var(--avatar-teal)",
  SP: "var(--avatar-pink)",
  RT: "var(--color-high)",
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

function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function getSlaRemaining(deadline: string): { hours: number; text: string } {
  const deadlineDate = new Date(deadline);
  const now = new Date();
  const diffMs = deadlineDate.getTime() - now.getTime();
  const hours = Math.round(diffMs / (1000 * 60 * 60));
  
  if (hours < 0) {
    return { hours, text: `${Math.abs(hours)} hours overdue` };
  }
  return { hours, text: `${hours} hours remaining` };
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

export default function AssignEmployee() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [request, setRequest] = useState<Request | null>(null);
  const [allEmployees, setAllEmployees] = useState<EmployeeWithMetrics[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [, setNotes] = useState<InternalNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<Status>("open");
  const [newNote, setNewNote] = useState("");
  const [assigning, setAssigning] = useState(false);

  // Admin employee ID for actions
  const [adminId, setAdminId] = useState<string>("");

  useEffect(() => {
    if (!id) return;
    
    setLoading(true);
    Promise.all([
      getRequest(id),
      getEmployees(),
      getRequestActivity(id),
      getInternalNotes(id),
    ])
      .then(([requestData, employeesData, activityData, notesData]) => {
        setRequest(requestData);
        setSelectedStatus(requestData.status);
        setAllEmployees(employeesData);
        setActivities(activityData);
        setNotes(notesData);
        
        // Find admin for actor_id
        const admin = employeesData.find((e) => e.role === "admin");
        if (admin) {
          setAdminId(admin.id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const filteredEmployees = allEmployees.filter((emp) => {
    if (emp.role === "admin") return false; // Don't show admin in assignment list
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      emp.name.toLowerCase().includes(query) ||
      emp.skills.some((s) => s.toLowerCase().includes(query)) ||
      emp.specialization.toLowerCase().includes(query)
    );
  });

  const handleAssign = async (employeeId: string) => {
    if (!id || !adminId) return;
    
    setAssigning(true);
    try {
      const updated = await assignRequest(id, { assignee_id: employeeId }, adminId);
      setRequest(updated);
      
      // Refresh activity
      const activityData = await getRequestActivity(id);
      setActivities(activityData);
    } catch (err) {
      console.error(err);
      alert("Failed to assign employee");
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusChange = async (newStatus: Status) => {
    if (!id || !adminId || newStatus === request?.status) return;
    
    try {
      const updated = await updateRequestStatus(id, { status: newStatus }, adminId);
      setRequest(updated);
      setSelectedStatus(newStatus);
      
      // Refresh activity
      const activityData = await getRequestActivity(id);
      setActivities(activityData);
    } catch (err) {
      console.error(err);
      alert("Failed to update status");
    }
  };

  const handleAddNote = async () => {
    if (!id || !adminId || !newNote.trim()) return;
    
    try {
      await addInternalNote(id, { content: newNote }, adminId);
      setNewNote("");
      
      // Refresh notes and activity
      const [notesData, activityData] = await Promise.all([
        getInternalNotes(id),
        getRequestActivity(id),
      ]);
      setNotes(notesData);
      setActivities(activityData);
    } catch (err) {
      console.error(err);
      alert("Failed to add note");
    }
  };

  if (loading) {
    return (
      <>
        <header className="page-header">
          <div className="page-breadcrumb">
            <Link to="/" className="breadcrumb-link">Requests</Link>
            <span style={{ color: "var(--color-text-muted)" }}>/</span>
            <span className="breadcrumb-current">Loading...</span>
          </div>
        </header>
        <div className="loading">Loading ticket details...</div>
      </>
    );
  }

  if (error || !request) {
    return (
      <>
        <header className="page-header">
          <div className="page-breadcrumb">
            <Link to="/" className="breadcrumb-link">Requests</Link>
            <span style={{ color: "var(--color-text-muted)" }}>/</span>
            <span className="breadcrumb-current">Error</span>
          </div>
        </header>
        <div className="error">{error || "Request not found"}</div>
      </>
    );
  }

  const slaInfo = getSlaRemaining(request.sla_deadline);

  return (
    <>
      <header className="page-header">
        <div className="page-breadcrumb">
          <Link to="/" className="breadcrumb-link">Requests</Link>
          <span style={{ color: "var(--color-text-muted)" }}>/</span>
          <span className="breadcrumb-current">{request.ticket_id} — Assign Employee</span>
        </div>
      </header>

      <div className="page-body" style={{ display: "flex", overflow: "hidden", gap: 0 }}>
        {/* Left Panel - Ticket Details */}
        <div style={{ flex: "1 1 55%", overflow: "auto", borderRight: "1px solid var(--color-border)" }}>
          <div className="ticket-detail-panel" style={{ border: "none", margin: 0 }}>
            <div className="ticket-detail-header">
              <span className="ticket-detail-id">{request.ticket_id}</span>
              <span className={`badge badge-${request.priority}`}>
                {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
              </span>
              <span className={`badge badge-${request.status.replace("_", "-")}`}>
                {request.status === "in_progress" ? "In Progress" : 
                  request.status.charAt(0).toUpperCase() + request.status.slice(1)}
              </span>
            </div>

            <div style={{ padding: "var(--space-4) var(--space-5)" }}>
              <h2 className="ticket-detail-title" style={{ marginBottom: "var(--space-4)" }}>
                {request.title}
              </h2>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)", marginBottom: "var(--space-4)" }}>
                <div className="ticket-info-section">
                  <div className="ticket-info-label">Reported by</div>
                  <div className="ticket-info-value">{request.reporter_name}</div>
                </div>
                <div className="ticket-info-section">
                  <div className="ticket-info-label">Category</div>
                  <div className="ticket-info-value">{request.category}</div>
                </div>
                <div className="ticket-info-section">
                  <div className="ticket-info-label">Created</div>
                  <div className="ticket-info-value">{formatDateTime(request.created_at)}</div>
                </div>
                <div className="ticket-info-section">
                  <div className="ticket-info-label">SLA deadline</div>
                  <div className="ticket-info-value" style={{ color: slaInfo.hours < 2 ? "var(--color-error)" : undefined }}>
                    {formatDateTime(request.sla_deadline)}
                  </div>
                </div>
                {request.affected_service && (
                  <div className="ticket-info-section">
                    <div className="ticket-info-label">Affected service</div>
                    <div className="ticket-info-value">{request.affected_service}</div>
                  </div>
                )}
                {request.location && (
                  <div className="ticket-info-section">
                    <div className="ticket-info-label">Location</div>
                    <div className="ticket-info-value">{request.location}</div>
                  </div>
                )}
              </div>

              <div className="ticket-info-section" style={{ marginBottom: "var(--space-4)" }}>
                <div className="ticket-info-label">Description</div>
                <p className="ticket-description">{request.description}</p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-4)", marginBottom: "var(--space-4)" }}>
                <div className="form-group">
                  <label className="form-label">Update status</label>
                  <select
                    className="form-select"
                    value={selectedStatus}
                    onChange={(e) => handleStatusChange(e.target.value as Status)}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: "var(--space-4)" }}>
                <label className="form-label">Internal note</label>
                <div style={{ display: "flex", gap: "var(--space-2)" }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Add a note visible only to the team…"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
                  />
                  <button className="btn btn-secondary btn-sm" onClick={handleAddNote}>
                    Add
                  </button>
                </div>
              </div>
            </div>

            <div className="activity-log">
              <h3 className="activity-title">Activity</h3>
              {activities.length === 0 ? (
                <p style={{ color: "var(--color-text-muted)", fontSize: "var(--font-size-md)" }}>
                  No activity yet
                </p>
              ) : (
                activities.map((activity) => (
                  <div key={activity.id} className="activity-item">
                    <div className="activity-icon">
                      {activity.action_type === "assigned" ? (
                        <User size={14} style={{ color: "var(--color-primary)" }} />
                      ) : activity.action_type === "status_changed" ? (
                        <Clock size={14} style={{ color: "var(--color-primary)" }} />
                      ) : (
                        <Check size={14} style={{ color: "var(--color-primary)" }} />
                      )}
                    </div>
                    <div className="activity-content">
                      <div className="activity-description">{activity.description}</div>
                      <div className="activity-time">{formatDateTime(activity.created_at)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Panel - Employee Assignment */}
        <div style={{ flex: "1 1 45%", overflow: "auto", background: "var(--color-bg-page)" }}>
          <div style={{ padding: "var(--space-4) var(--space-5)" }}>
            <h3 style={{ fontSize: "var(--font-size-2xl)", fontWeight: "var(--font-weight-bold)", marginBottom: "var(--space-4)" }}>
              Assign Employee
            </h3>

            <div style={{ marginBottom: "var(--space-4)" }}>
              <label className="form-label">Search employee</label>
              <div className="search-input" style={{ background: "var(--color-bg-white)" }}>
                <Search size={14} />
                <input
                  type="text"
                  placeholder="Search by name or skill…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="employee-list" style={{ background: "var(--color-bg-white)", border: "1px solid var(--color-border)", borderRadius: "var(--radius-md)" }}>
              {filteredEmployees.map((employee) => {
                const initials = getInitials(employee.name);
                const isAssigned = request.assignee_id === employee.id;
                const isUnavailable = employee.availability === "on_leave" || employee.availability === "unavailable";
                
                return (
                  <div
                    key={employee.id}
                    className={`employee-item ${isUnavailable ? "unavailable" : ""} ${isAssigned ? "assigned" : ""}`}
                  >
                    <div
                      className="assignee-avatar"
                      style={{ 
                        backgroundColor: getAvatarColor(initials),
                        width: "32px",
                        height: "32px",
                        fontSize: "10px"
                      }}
                    >
                      {initials}
                    </div>
                    <div className="employee-details">
                      <div className="employee-name-large">{employee.name}</div>
                      <div className="employee-skills">
                        {employee.specialization} · {getRoleLabel(employee.role)}
                      </div>
                      <div className="employee-skills">
                        {isUnavailable && employee.leave_end ? (
                          `On leave until ${new Date(employee.leave_end).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                        ) : (
                          `${employee.active_tickets} active tickets · Avg resolve: ${employee.avg_resolve_time_hours}h`
                        )}
                      </div>
                    </div>
                    <div className="employee-status">
                      {isAssigned ? (
                        <span style={{ color: "var(--color-success)", fontSize: "var(--font-size-md)" }}>
                          ✓ Assigned
                        </span>
                      ) : isUnavailable ? (
                        <span className={`availability-badge ${employee.availability}`}>
                          {getAvailabilityLabel(employee.availability)}
                        </span>
                      ) : (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAssign(employee.id)}
                          disabled={assigning}
                        >
                          Assign
                        </button>
                      )}
                      {!isAssigned && !isUnavailable && (
                        <span className={`availability-badge ${employee.availability}`} style={{ marginTop: "var(--space-1)", display: "block" }}>
                          {getAvailabilityLabel(employee.availability)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* SLA Reminder */}
            <div style={{ 
              marginTop: "var(--space-4)",
              padding: "var(--space-3) var(--space-4)",
              background: "var(--color-critical-bg)",
              border: "1px solid var(--color-critical)",
              borderRadius: "var(--radius-md)"
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--space-2)" }}>
                <AlertTriangle size={16} style={{ color: "var(--color-critical)", flexShrink: 0, marginTop: "2px" }} />
                <div>
                  <div style={{ fontWeight: "var(--font-weight-medium)", color: "var(--color-critical-text)", marginBottom: "var(--space-1)" }}>
                    SLA reminder
                  </div>
                  <div style={{ fontSize: "var(--font-size-md)", color: "var(--color-critical-text)" }}>
                    This is a {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)} ticket. 
                    Response required by {formatTime(request.sla_response_deadline)} today.
                  </div>
                  <div style={{ fontSize: "var(--font-size-md)", color: "var(--color-critical-text)" }}>
                    Resolution deadline: {formatTime(request.sla_deadline)} — {slaInfo.text}.
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: "var(--space-5)" }}>
              <Link to="/" className="btn btn-secondary">
                Cancel
              </Link>
              <button 
                className="btn btn-primary"
                onClick={() => navigate("/")}
              >
                Confirm assignment
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
