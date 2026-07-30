import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Clock,
  AlertCircle,
  MessageSquare,
  Paperclip,
  Activity,
  ChevronDown,
  Send,
  Lock,
} from "lucide-react";
import {
  getRequest,
  updateRequest,
  addComment,
  getAgents,
  getRequestActivity,
} from "../api-client";
import {
  RequestDetail as RequestDetailType,
  RequestUpdate,
  RequestStatus,
  RequestPriority,
  ActivityLog,
  User,
} from "../types";

interface RequestDetailProps {
  user: User;
}

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

const PRIORITY_OPTIONS: { value: RequestPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const STATUS_LABELS: Record<string, string> = {
  new: "New",
  in_progress: "In Progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
  cancelled: "Cancelled",
};

export default function RequestDetailPage({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<RequestDetailType | null>(null);
  const [activityLog, setActivityLog] = useState<ActivityLog[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit states
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);

  // Comment state
  const [newComment, setNewComment] = useState("");
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Tab state
  const [activeTab, setActiveTab] = useState<"comments" | "activity">("comments");

  const canEdit = user.role === "agent" || user.role === "admin";

  useEffect(() => {
    if (id) {
      loadRequest();
      loadAgents();
    }
  }, [id]);

  const loadRequest = async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getRequest(id);
      setRequest(data);
      const activity = await getRequestActivity(id);
      setActivityLog(activity);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load request");
    } finally {
      setIsLoading(false);
    }
  };

  const loadAgents = async () => {
    try {
      const data = await getAgents();
      setAgents(data);
    } catch (err) {
      console.error("Failed to load agents:", err);
    }
  };

  const handleUpdate = async (updates: RequestUpdate) => {
    if (!request || !id) return;
    try {
      const updated = await updateRequest(id, updates, user.id);
      setRequest({ ...request, ...updated });
      // Reload activity
      const activity = await getRequestActivity(id);
      setActivityLog(activity);
    } catch (err) {
      console.error("Failed to update:", err);
    } finally {
      setShowStatusDropdown(false);
      setShowPriorityDropdown(false);
      setShowAssigneeDropdown(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !id) return;

    setIsSubmittingComment(true);
    try {
      const comment = await addComment(
        id,
        {
          content: newComment,
          comment_type: isInternalComment ? "internal" : "public",
        },
        user.id
      );
      setRequest((prev) =>
        prev ? { ...prev, comments: [...prev.comments, comment] } : prev
      );
      setNewComment("");
    } catch (err) {
      console.error("Failed to add comment:", err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getSLAProgress = (status: string) => {
    switch (status) {
      case "met":
      case "on_track":
        return { width: 100, className: "on_track" };
      case "at_risk":
        return { width: 75, className: "at_risk" };
      case "breached":
        return { width: 100, className: "breached" };
      default:
        return { width: 0, className: "on_track" };
    }
  };

  if (isLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: 400,
        }}
      >
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="card" style={{ maxWidth: 600, margin: "0 auto" }}>
        <div className="card-body" style={{ textAlign: "center", padding: "var(--spacing-12)" }}>
          <div className="alert alert-error" style={{ marginBottom: "var(--spacing-4)" }}>
            <AlertCircle />
            <span>{error || "Request not found"}</span>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate(-1)}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="detail-header">
        <div className="detail-title-section">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => navigate(-1)}
            style={{ marginBottom: "var(--spacing-2)" }}
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <div className="detail-ticket-id">{request.ticket_id}</div>
          <h1 className="detail-title">{request.title}</h1>
          <div className="detail-badges">
            {/* Status Badge */}
            <div style={{ position: "relative" }}>
              <button
                className={`badge badge-status-${request.status}`}
                style={{
                  cursor: canEdit ? "pointer" : "default",
                  border: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
                onClick={() => canEdit && setShowStatusDropdown(!showStatusDropdown)}
                disabled={!canEdit}
              >
                {STATUS_LABELS[request.status]}
                {canEdit && <ChevronDown size={12} />}
              </button>
              {showStatusDropdown && (
                <>
                  <div
                    style={{ position: "fixed", inset: 0, zIndex: 40 }}
                    onClick={() => setShowStatusDropdown(false)}
                  />
                  <div className="dropdown-menu" style={{ top: "100%", left: 0, zIndex: 50 }}>
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        className="dropdown-item"
                        onClick={() => handleUpdate({ status: opt.value })}
                      >
                        <span className={`badge badge-status-${opt.value}`}>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Priority Badge */}
            <div style={{ position: "relative" }}>
              <button
                className={`badge badge-priority-${request.priority}`}
                style={{
                  cursor: canEdit ? "pointer" : "default",
                  border: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
                onClick={() => canEdit && setShowPriorityDropdown(!showPriorityDropdown)}
                disabled={!canEdit}
              >
                {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                {canEdit && <ChevronDown size={12} />}
              </button>
              {showPriorityDropdown && (
                <>
                  <div
                    style={{ position: "fixed", inset: 0, zIndex: 40 }}
                    onClick={() => setShowPriorityDropdown(false)}
                  />
                  <div className="dropdown-menu" style={{ top: "100%", left: 0, zIndex: 50 }}>
                    {PRIORITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        className="dropdown-item"
                        onClick={() => handleUpdate({ priority: opt.value })}
                      >
                        <span className={`badge badge-priority-${opt.value}`}>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="detail-grid">
        {/* Left Column */}
        <div className="detail-main">
          {/* Description */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <div className="card-body">
              <div
                style={{
                  whiteSpace: "pre-wrap",
                  lineHeight: "var(--line-height-relaxed)",
                  color: "var(--color-gray-700)",
                }}
              >
                {request.description}
              </div>
            </div>
          </div>

          {/* Attachments */}
          {request.attachments && request.attachments.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Paperclip
                    size={18}
                    style={{ marginRight: "var(--spacing-2)", verticalAlign: "middle" }}
                  />
                  Attachments ({request.attachments.length})
                </h3>
              </div>
              <div className="card-body">
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-3)" }}>
                  {request.attachments.map((attachment) => (
                    <a
                      key={attachment.id}
                      href={attachment.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        padding: "var(--spacing-2) var(--spacing-3)",
                        background: "var(--color-gray-50)",
                        borderRadius: "var(--radius-md)",
                        fontSize: "var(--font-size-sm)",
                        color: "var(--color-primary-600)",
                      }}
                    >
                      <Paperclip size={14} />
                      {attachment.filename}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Comments/Activity Tabs */}
          <div className="card">
            <div className="card-header" style={{ borderBottom: "none", paddingBottom: 0 }}>
              <div className="tabs" style={{ marginBottom: 0, borderBottom: "none" }}>
                <button
                  className={`tab ${activeTab === "comments" ? "active" : ""}`}
                  onClick={() => setActiveTab("comments")}
                >
                  <MessageSquare
                    size={16}
                    style={{ marginRight: "var(--spacing-1)", verticalAlign: "middle" }}
                  />
                  Comments ({request.comments.length})
                </button>
                <button
                  className={`tab ${activeTab === "activity" ? "active" : ""}`}
                  onClick={() => setActiveTab("activity")}
                >
                  <Activity
                    size={16}
                    style={{ marginRight: "var(--spacing-1)", verticalAlign: "middle" }}
                  />
                  Activity ({activityLog.length})
                </button>
              </div>
            </div>
            <div className="card-body">
              {activeTab === "comments" ? (
                <div>
                  {/* Comments List */}
                  <div className="comments-list" style={{ marginBottom: "var(--spacing-6)" }}>
                    {request.comments.length === 0 ? (
                      <div
                        style={{
                          textAlign: "center",
                          padding: "var(--spacing-8)",
                          color: "var(--color-gray-500)",
                        }}
                      >
                        No comments yet
                      </div>
                    ) : (
                      request.comments.map((comment) => (
                        <div key={comment.id} className="comment">
                          <div className="comment-avatar">
                            <div className="avatar avatar-sm">
                              {comment.author_name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .toUpperCase()}
                            </div>
                          </div>
                          <div
                            className={`comment-body ${
                              comment.comment_type === "internal" ? "internal" : ""
                            }`}
                          >
                            <div className="comment-header">
                              <span className="comment-author">{comment.author_name}</span>
                              <span className="comment-time" title={formatDateTime(comment.created_at)}>
                                {formatRelativeTime(comment.created_at)}
                              </span>
                              {comment.comment_type === "internal" && (
                                <span className="comment-internal-badge">
                                  <Lock size={10} style={{ marginRight: 4, verticalAlign: "middle" }} />
                                  Internal
                                </span>
                              )}
                            </div>
                            <div className="comment-content">{comment.content}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* New Comment Form */}
                  <form onSubmit={handleAddComment}>
                    <div className="form-group" style={{ marginBottom: "var(--spacing-3)" }}>
                      <textarea
                        className="form-textarea"
                        placeholder="Add a comment..."
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        rows={3}
                      />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      {canEdit && (
                        <label className="form-checkbox">
                          <input
                            type="checkbox"
                            checked={isInternalComment}
                            onChange={(e) => setIsInternalComment(e.target.checked)}
                          />
                          <span>
                            <Lock size={14} style={{ marginRight: 4, verticalAlign: "middle" }} />
                            Internal note (visible to agents only)
                          </span>
                        </label>
                      )}
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={!newComment.trim() || isSubmittingComment}
                        style={{ marginLeft: "auto" }}
                      >
                        {isSubmittingComment ? (
                          <span className="loading-spinner loading-spinner-sm" />
                        ) : (
                          <>
                            <Send size={16} />
                            Post Comment
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="activity-list">
                  {activityLog.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "var(--spacing-8)",
                        color: "var(--color-gray-500)",
                      }}
                    >
                      No activity recorded
                    </div>
                  ) : (
                    activityLog.map((activity) => (
                      <div key={activity.id} className="activity-item">
                        <div className="activity-dot" />
                        <div className="activity-content">
                          <div className="activity-text">
                            <strong>{activity.user_name}</strong> {activity.action}
                            {activity.details && (
                              <span style={{ color: "var(--color-gray-500)" }}>
                                {" "}
                                - {activity.details}
                              </span>
                            )}
                          </div>
                          <div className="activity-time" title={formatDateTime(activity.created_at)}>
                            {formatRelativeTime(activity.created_at)}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="detail-sidebar">
          {/* Request Info */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Details</h3>
            </div>
            <div className="card-body">
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Requester</span>
                  <div className="info-value" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                    <div className="avatar avatar-sm">
                      {request.requester_name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()}
                    </div>
                    <div>
                      <div>{request.requester_name}</div>
                      <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-gray-500)" }}>
                        {request.requester_email}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="info-item">
                  <span className="info-label">Assignee</span>
                  <div className="info-value" style={{ position: "relative" }}>
                    <button
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                        background: "none",
                        border: "none",
                        padding: 0,
                        cursor: canEdit ? "pointer" : "default",
                        color: "inherit",
                      }}
                      onClick={() => canEdit && setShowAssigneeDropdown(!showAssigneeDropdown)}
                    >
                      {request.assignee_name ? (
                        <>
                          <div className="avatar avatar-sm">
                            {request.assignee_name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </div>
                          <span>{request.assignee_name}</span>
                        </>
                      ) : (
                        <span style={{ color: "var(--color-gray-400)" }}>Unassigned</span>
                      )}
                      {canEdit && <ChevronDown size={14} />}
                    </button>
                    {showAssigneeDropdown && (
                      <>
                        <div
                          style={{ position: "fixed", inset: 0, zIndex: 40 }}
                          onClick={() => setShowAssigneeDropdown(false)}
                        />
                        <div className="dropdown-menu" style={{ top: "100%", left: 0, zIndex: 50 }}>
                          <button
                            className="dropdown-item"
                            onClick={() => handleUpdate({ assignee_id: null })}
                          >
                            Unassigned
                          </button>
                          {agents.map((agent) => (
                            <button
                              key={agent.id}
                              className="dropdown-item"
                              onClick={() => handleUpdate({ assignee_id: agent.id })}
                            >
                              {agent.first_name} {agent.last_name}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="info-item">
                  <span className="info-label">Category</span>
                  <div className="info-value">
                    <span className="badge badge-gray">{request.category_name}</span>
                    {request.subcategory_name && (
                      <span className="badge badge-gray" style={{ marginLeft: "var(--spacing-1)" }}>
                        {request.subcategory_name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="info-item">
                  <span className="info-label">Created</span>
                  <div className="info-value">{formatDateTime(request.created_at)}</div>
                </div>

                <div className="info-item">
                  <span className="info-label">Last Updated</span>
                  <div className="info-value">{formatRelativeTime(request.updated_at)}</div>
                </div>

                {request.due_date && (
                  <div className="info-item">
                    <span className="info-label">Due Date</span>
                    <div className="info-value">
                      {new Date(request.due_date).toLocaleDateString()}
                    </div>
                  </div>
                )}

                {request.resolved_at && (
                  <div className="info-item">
                    <span className="info-label">Resolved</span>
                    <div className="info-value">{formatDateTime(request.resolved_at)}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* SLA Status */}
          {request.sla_info && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Clock size={18} style={{ marginRight: "var(--spacing-2)", verticalAlign: "middle" }} />
                  SLA Status
                </h3>
              </div>
              <div className="card-body">
                <div className="sla-item">
                  <div className="sla-header">
                    <span className="sla-label">First Response</span>
                    <span className={`badge badge-sla-${request.sla_info.first_response_status}`}>
                      {request.sla_info.first_response_status === "on_track"
                        ? "On Track"
                        : request.sla_info.first_response_status === "at_risk"
                        ? "At Risk"
                        : request.sla_info.first_response_status === "breached"
                        ? "Breached"
                        : "Met"}
                    </span>
                  </div>
                  <div className="sla-progress">
                    <div
                      className={`sla-progress-bar ${getSLAProgress(request.sla_info.first_response_status).className}`}
                      style={{ width: `${getSLAProgress(request.sla_info.first_response_status).width}%` }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: "var(--font-size-xs)",
                      color: "var(--color-gray-500)",
                      marginTop: "var(--spacing-1)",
                    }}
                  >
                    Target: {formatDateTime(request.sla_info.first_response_target)}
                    {request.sla_info.first_response_actual && (
                      <> | Actual: {formatDateTime(request.sla_info.first_response_actual)}</>
                    )}
                  </div>
                </div>

                <div className="sla-item">
                  <div className="sla-header">
                    <span className="sla-label">Resolution</span>
                    <span className={`badge badge-sla-${request.sla_info.resolution_status}`}>
                      {request.sla_info.resolution_status === "on_track"
                        ? "On Track"
                        : request.sla_info.resolution_status === "at_risk"
                        ? "At Risk"
                        : request.sla_info.resolution_status === "breached"
                        ? "Breached"
                        : "Met"}
                    </span>
                  </div>
                  <div className="sla-progress">
                    <div
                      className={`sla-progress-bar ${getSLAProgress(request.sla_info.resolution_status).className}`}
                      style={{ width: `${getSLAProgress(request.sla_info.resolution_status).width}%` }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: "var(--font-size-xs)",
                      color: "var(--color-gray-500)",
                      marginTop: "var(--spacing-1)",
                    }}
                  >
                    Target: {formatDateTime(request.sla_info.resolution_target)}
                    {request.sla_info.resolution_actual && (
                      <> | Actual: {formatDateTime(request.sla_info.resolution_actual)}</>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
