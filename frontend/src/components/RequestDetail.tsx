import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle,
  MessageSquare,
  Send,
  Lock,
  ChevronDown,
  Activity,
  Loader2,
} from "lucide-react";
import {
  getRequest,
  getAgents,
  updateRequestStatus,
  assignRequest,
  createComment,
  updateRequest,
} from "../api-client";
import type {
  User,
  RequestWithDetails,
  RequestStatus,
  Priority,
  CommentType,
} from "../types";

interface RequestDetailProps {
  user: User;
}

const STATUS_LABELS: Record<RequestStatus, string> = {
  new: "New",
  in_progress: "In Progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
};

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: "critical", label: "Critical", color: "var(--color-error-500)" },
  { value: "high", label: "High", color: "var(--color-warning-600)" },
  { value: "medium", label: "Medium", color: "var(--color-warning-500)" },
  { value: "low", label: "Low", color: "var(--color-primary-500)" },
];

// Status transition rules
const STATUS_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  new: ["in_progress", "cancelled"],
  in_progress: ["pending", "resolved", "cancelled"],
  pending: ["in_progress", "resolved", "cancelled"],
  resolved: ["closed", "in_progress"],
  closed: [],
  cancelled: [],
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString();
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hours ago`;
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString();
}

function getSLAStatus(request: RequestWithDetails): { status: string; color: string; text: string } {
  if (!request.due_date) {
    return { status: "none", color: "var(--color-slate-400)", text: "No SLA" };
  }

  if (request.status === "pending") {
    return { status: "paused", color: "var(--color-slate-400)", text: "SLA Paused" };
  }

  if (request.status === "resolved" || request.status === "closed") {
    if (request.resolved_at) {
      const resolvedTime = new Date(request.resolved_at).getTime();
      const dueTime = new Date(request.due_date).getTime();
      if (resolvedTime <= dueTime) {
        const hoursEarly = Math.round((dueTime - resolvedTime) / 3600000);
        return { status: "met", color: "var(--color-success-500)", text: `Resolved ${hoursEarly}h early` };
      } else {
        return { status: "breached", color: "var(--color-error-500)", text: "SLA breached" };
      }
    }
  }

  const now = new Date().getTime();
  const dueTime = new Date(request.due_date).getTime();
  const createdTime = new Date(request.created_at).getTime();
  const totalTime = dueTime - createdTime;
  const remainingTime = dueTime - now;
  const percentRemaining = (remainingTime / totalTime) * 100;

  if (remainingTime < 0) {
    const hoursOverdue = Math.round(Math.abs(remainingTime) / 3600000);
    return { status: "breached", color: "var(--color-error-500)", text: `Overdue by ${hoursOverdue}h` };
  }

  const hoursRemaining = Math.round(remainingTime / 3600000);
  if (percentRemaining <= 25) {
    return { status: "at-risk", color: "var(--color-warning-500)", text: `Due in ${hoursRemaining}h - At Risk` };
  }

  return { status: "on-track", color: "var(--color-success-500)", text: `Due in ${hoursRemaining}h` };
}

export default function RequestDetail({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const [request, setRequest] = useState<RequestWithDetails | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"comments" | "activity">("comments");
  const [commentText, setCommentText] = useState("");
  const [commentType, setCommentType] = useState<CommentType>("public");
  const [submittingComment, setSubmittingComment] = useState(false);

  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);
  const [updating, setUpdating] = useState(false);

  const canEdit = user.role === "agent" || user.role === "admin";
  const canAddInternalNote = canEdit;

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);

      try {
        const [requestData, agentsData] = await Promise.all([
          getRequest(id),
          canEdit ? getAgents() : Promise.resolve([]),
        ]);
        setRequest(requestData);
        setAgents(agentsData);
      } catch (err) {
        console.error("Failed to fetch request:", err);
        setError("Failed to load request details");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, canEdit]);

  const handleStatusChange = async (newStatus: RequestStatus) => {
    if (!request || !canEdit) return;
    setUpdating(true);
    try {
      await updateRequestStatus(request.id, newStatus, user.id);
      const updated = await getRequest(request.id);
      setRequest(updated);
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setUpdating(false);
      setShowStatusDropdown(false);
    }
  };

  const handleAssigneeChange = async (assigneeId: string | null) => {
    if (!request || !canEdit) return;
    setUpdating(true);
    try {
      await assignRequest(request.id, assigneeId, user.id);
      const updated = await getRequest(request.id);
      setRequest(updated);
    } catch (err) {
      console.error("Failed to update assignee:", err);
    } finally {
      setUpdating(false);
      setShowAssigneeDropdown(false);
    }
  };

  const handlePriorityChange = async (priority: Priority) => {
    if (!request || !canEdit) return;
    setUpdating(true);
    try {
      await updateRequest(request.id, { priority }, user.id);
      const updated = await getRequest(request.id);
      setRequest(updated);
    } catch (err) {
      console.error("Failed to update priority:", err);
    } finally {
      setUpdating(false);
      setShowPriorityDropdown(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request || !commentText.trim()) return;

    setSubmittingComment(true);
    try {
      await createComment(request.id, { content: commentText.trim(), comment_type: commentType }, user.id);
      const updated = await getRequest(request.id);
      setRequest(updated);
      setCommentText("");
    } catch (err) {
      console.error("Failed to add comment:", err);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-overlay" style={{ position: "relative", minHeight: 400 }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="card">
        <div className="empty-state">
          <AlertCircle size={48} color="var(--color-error-500)" />
          <p className="empty-state-title">{error || "Request not found"}</p>
          <p className="empty-state-text">
            The request you're looking for doesn't exist or you don't have permission to view it.
          </p>
          <Link to="/requests" className="btn btn-primary">
            Back to Requests
          </Link>
        </div>
      </div>
    );
  }

  const slaStatus = getSLAStatus(request);
  const allowedTransitions = STATUS_TRANSITIONS[request.status];

  return (
    <div>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: "var(--spacing-4)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)" }}>
          <Link to="/requests" className="btn btn-icon btn-ghost">
            <ArrowLeft />
          </Link>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
              <h1 className="page-title" style={{ margin: 0 }}>
                {request.ticket_id}
              </h1>
              <span className={`badge badge-status-${request.status}`}>
                {STATUS_LABELS[request.status]}
              </span>
              <span className={`badge badge-priority-${request.priority}`}>
                {request.priority}
              </span>
            </div>
            <p className="page-subtitle">{request.title}</p>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "var(--spacing-6)" }}>
        {/* Main Content */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-6)" }}>
          {/* Description */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <div className="card-body">
              <p style={{ whiteSpace: "pre-wrap", lineHeight: "var(--line-height-relaxed)" }}>
                {request.description}
              </p>
            </div>
          </div>

          {/* Comments / Activity */}
          <div className="card">
            <div className="card-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
              <div className="tabs" style={{ borderBottom: "none", width: "100%" }}>
                <button
                  className={`tab ${activeTab === "comments" ? "active" : ""}`}
                  onClick={() => setActiveTab("comments")}
                >
                  <MessageSquare size={16} style={{ marginRight: 6 }} />
                  Comments ({request.comments.length})
                </button>
                <button
                  className={`tab ${activeTab === "activity" ? "active" : ""}`}
                  onClick={() => setActiveTab("activity")}
                >
                  <Activity size={16} style={{ marginRight: 6 }} />
                  Activity ({request.activity_log.length})
                </button>
              </div>
            </div>

            <div className="card-body">
              {activeTab === "comments" ? (
                <div className="comments-section">
                  {request.comments.length === 0 ? (
                    <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                      <MessageSquare size={40} />
                      <p className="empty-state-title">No comments yet</p>
                      <p className="empty-state-text">Be the first to add a comment</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
                      {request.comments.map((comment) => (
                        <div key={comment.id} className="comment">
                          <div className="comment-avatar">
                            {comment.author
                              ? `${comment.author.first_name.charAt(0)}${comment.author.last_name.charAt(0)}`
                              : "?"}
                          </div>
                          <div className={`comment-body ${comment.comment_type === "internal" ? "internal" : ""}`}>
                            <div className="comment-header">
                              <span className="comment-author">
                                {comment.author
                                  ? `${comment.author.first_name} ${comment.author.last_name}`
                                  : "Unknown"}
                              </span>
                              {comment.comment_type === "internal" && (
                                <span className="comment-badge">
                                  <Lock size={10} style={{ marginRight: 2 }} />
                                  Internal
                                </span>
                              )}
                              <span className="comment-time">{formatRelativeTime(comment.created_at)}</span>
                            </div>
                            <p className="comment-text">{comment.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Comment Form */}
                  <form onSubmit={handleAddComment} className="comment-form">
                    <div className="comment-avatar">
                      {user.first_name.charAt(0)}
                      {user.last_name.charAt(0)}
                    </div>
                    <div className="comment-input" style={{ flex: 1 }}>
                      <textarea
                        className="form-textarea"
                        placeholder={
                          commentType === "internal"
                            ? "Add an internal note (only visible to agents)..."
                            : "Add a comment..."
                        }
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        rows={3}
                        style={{ marginBottom: "var(--spacing-2)" }}
                      />
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        {canAddInternalNote && (
                          <div style={{ display: "flex", gap: "var(--spacing-2)" }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${commentType === "public" ? "btn-primary" : "btn-secondary"}`}
                              onClick={() => setCommentType("public")}
                            >
                              Public
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${commentType === "internal" ? "btn-primary" : "btn-secondary"}`}
                              onClick={() => setCommentType("internal")}
                            >
                              <Lock size={12} />
                              Internal
                            </button>
                          </div>
                        )}
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          disabled={!commentText.trim() || submittingComment}
                          style={{ marginLeft: "auto" }}
                        >
                          {submittingComment ? (
                            <Loader2 className="loading-spinner" size={14} />
                          ) : (
                            <Send size={14} />
                          )}
                          Send
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="activity-feed">
                  {request.activity_log.length === 0 ? (
                    <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
                      <Activity size={40} />
                      <p className="empty-state-title">No activity yet</p>
                    </div>
                  ) : (
                    request.activity_log.map((activity) => (
                      <div key={activity.id} className="activity-item">
                        <div className="activity-icon">
                          <Activity size={16} />
                        </div>
                        <div className="activity-content">
                          <p className="activity-text">
                            <strong>
                              {activity.changed_by
                                ? `${activity.changed_by.first_name} ${activity.changed_by.last_name}`
                                : "System"}
                            </strong>{" "}
                            {activity.description}
                          </p>
                          <span className="activity-time">{formatRelativeTime(activity.created_at)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
          {/* SLA Status */}
          {request.due_date && (
            <div
              className="card"
              style={{
                borderColor: slaStatus.color,
                borderLeftWidth: 4,
              }}
            >
              <div className="card-body" style={{ padding: "var(--spacing-4)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                  {slaStatus.status === "on-track" || slaStatus.status === "met" ? (
                    <CheckCircle size={20} color={slaStatus.color} />
                  ) : (
                    <AlertCircle size={20} color={slaStatus.color} />
                  )}
                  <span style={{ fontWeight: 500, color: slaStatus.color }}>{slaStatus.text}</span>
                </div>
              </div>
            </div>
          )}

          {/* Details */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Details</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {/* Status */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                  borderBottom: "1px solid var(--color-slate-200)",
                }}
              >
                <span className="text-sm text-muted">Status</span>
                {canEdit && allowedTransitions.length > 0 ? (
                  <div className="dropdown">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => setShowStatusDropdown(!showStatusDropdown)}
                      disabled={updating}
                    >
                      {STATUS_LABELS[request.status]}
                      <ChevronDown size={14} />
                    </button>
                    {showStatusDropdown && (
                      <div className="dropdown-menu">
                        {allowedTransitions.map((status) => (
                          <div
                            key={status}
                            className="dropdown-item"
                            onClick={() => handleStatusChange(status)}
                          >
                            {STATUS_LABELS[status]}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className={`badge badge-status-${request.status}`}>
                    {STATUS_LABELS[request.status]}
                  </span>
                )}
              </div>

              {/* Priority */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                  borderBottom: "1px solid var(--color-slate-200)",
                }}
              >
                <span className="text-sm text-muted">Priority</span>
                {canEdit ? (
                  <div className="dropdown">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => setShowPriorityDropdown(!showPriorityDropdown)}
                      disabled={updating}
                    >
                      {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                      <ChevronDown size={14} />
                    </button>
                    {showPriorityDropdown && (
                      <div className="dropdown-menu">
                        {PRIORITY_OPTIONS.map((p) => (
                          <div
                            key={p.value}
                            className="dropdown-item"
                            onClick={() => handlePriorityChange(p.value)}
                          >
                            <span
                              style={{
                                width: 8,
                                height: 8,
                                borderRadius: "50%",
                                background: p.color,
                                marginRight: 8,
                              }}
                            />
                            {p.label}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className={`badge badge-priority-${request.priority}`}>
                    {request.priority}
                  </span>
                )}
              </div>

              {/* Assignee */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                  borderBottom: "1px solid var(--color-slate-200)",
                }}
              >
                <span className="text-sm text-muted">Assignee</span>
                {canEdit ? (
                  <div className="dropdown">
                    <button
                      className="btn btn-sm btn-secondary"
                      onClick={() => setShowAssigneeDropdown(!showAssigneeDropdown)}
                      disabled={updating}
                    >
                      {request.assignee
                        ? `${request.assignee.first_name} ${request.assignee.last_name}`
                        : "Unassigned"}
                      <ChevronDown size={14} />
                    </button>
                    {showAssigneeDropdown && (
                      <div className="dropdown-menu" style={{ maxHeight: 300, overflow: "auto" }}>
                        <div
                          className="dropdown-item"
                          onClick={() => handleAssigneeChange(null)}
                        >
                          Unassigned
                        </div>
                        {agents.map((agent) => (
                          <div
                            key={agent.id}
                            className="dropdown-item"
                            onClick={() => handleAssigneeChange(agent.id)}
                          >
                            {agent.first_name} {agent.last_name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <span>
                    {request.assignee
                      ? `${request.assignee.first_name} ${request.assignee.last_name}`
                      : "Unassigned"}
                  </span>
                )}
              </div>

              {/* Category */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                  borderBottom: "1px solid var(--color-slate-200)",
                }}
              >
                <span className="text-sm text-muted">Category</span>
                <span>{request.category?.name || "-"}</span>
              </div>

              {/* Subcategory */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                  borderBottom: "1px solid var(--color-slate-200)",
                }}
              >
                <span className="text-sm text-muted">Sub-category</span>
                <span>{request.subcategory?.name || "-"}</span>
              </div>

              {/* Requester */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                  borderBottom: "1px solid var(--color-slate-200)",
                }}
              >
                <span className="text-sm text-muted">Requester</span>
                <span>
                  {request.requester
                    ? `${request.requester.first_name} ${request.requester.last_name}`
                    : "-"}
                </span>
              </div>

              {/* Due Date */}
              {request.due_date && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "var(--spacing-3) var(--spacing-4)",
                    borderBottom: "1px solid var(--color-slate-200)",
                  }}
                >
                  <span className="text-sm text-muted">Due Date</span>
                  <span>{formatDate(request.due_date)}</span>
                </div>
              )}

              {/* Created */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                  borderBottom: "1px solid var(--color-slate-200)",
                }}
              >
                <span className="text-sm text-muted">Created</span>
                <span>{formatDate(request.created_at)}</span>
              </div>

              {/* Updated */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "var(--spacing-3) var(--spacing-4)",
                }}
              >
                <span className="text-sm text-muted">Last Updated</span>
                <span>{formatDate(request.updated_at)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
