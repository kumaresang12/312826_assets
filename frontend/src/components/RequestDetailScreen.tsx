import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  Clock,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  Send,
  Paperclip,
  Download,
  FileText,
  Image,
  File,
  RefreshCw,
  User as UserIcon,
  MessageSquare,
  Activity,
  Circle,
} from "lucide-react";
import {
  getRequest,
  getAgents,
  updateRequest,
  createComment,
} from "../api-client";
import type {
  User,
  ServiceRequestDetail,
  RequestStatus,
  Priority,
  CommentType,
} from "../types";

interface RequestDetailScreenProps {
  user: User;
}

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  created: <Circle size={14} />,
  status_changed: <RefreshCw size={14} />,
  priority_changed: <AlertTriangle size={14} />,
  assigned: <UserIcon size={14} />,
  reassigned: <UserIcon size={14} />,
  comment_added: <MessageSquare size={14} />,
  attachment_added: <Paperclip size={14} />,
  sla_updated: <Clock size={14} />,
  closed: <CheckCircle size={14} />,
};

export default function RequestDetailScreen({ user }: RequestDetailScreenProps) {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<ServiceRequestDetail | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit states
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [isEditingPriority, setIsEditingPriority] = useState(false);
  const [isEditingAssignee, setIsEditingAssignee] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<RequestStatus | null>(null);
  const [pendingPriority, setPendingPriority] = useState<Priority | null>(null);
  const [pendingAssignee, setPendingAssignee] = useState<string | null>(null);

  // Comment states
  const [commentText, setCommentText] = useState("");
  const [commentType, setCommentType] = useState<CommentType>("public");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Activity log toggle
  const [showActivityLog, setShowActivityLog] = useState(true);

  const canEdit = user.role === "agent" || user.role === "admin";
  const includeInternal = canEdit;

  useEffect(() => {
    const fetchData = async () => {
      if (!requestId) return;

      setIsLoading(true);
      setError(null);

      try {
        const [requestData, agentsData] = await Promise.all([
          getRequest(requestId, includeInternal),
          canEdit ? getAgents() : Promise.resolve([]),
        ]);

        setRequest(requestData);
        setAgents(agentsData);
      } catch (err) {
        console.error("Failed to fetch request:", err);
        setError("Failed to load request details");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [requestId, includeInternal, canEdit]);

  const handleCopyTicketId = () => {
    if (request) {
      navigator.clipboard.writeText(request.ticket_id);
    }
  };

  const handleStatusChange = async (status: RequestStatus) => {
    if (!request || !canEdit) return;

    setPendingStatus(status);
    try {
      const updated = await updateRequest(request.id, { status }, user.id);
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
      setIsEditingStatus(false);
    } catch (err) {
      console.error("Failed to update status:", err);
      alert("Failed to update status");
    } finally {
      setPendingStatus(null);
    }
  };

  const handlePriorityChange = async (priority: Priority) => {
    if (!request || !canEdit) return;

    setPendingPriority(priority);
    try {
      const updated = await updateRequest(request.id, { priority }, user.id);
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
      setIsEditingPriority(false);
    } catch (err) {
      console.error("Failed to update priority:", err);
      alert("Failed to update priority");
    } finally {
      setPendingPriority(null);
    }
  };

  const handleAssigneeChange = async (assigneeId: string) => {
    if (!request || !canEdit) return;

    setPendingAssignee(assigneeId);
    try {
      const updated = await updateRequest(
        request.id,
        { assignee_id: assigneeId || null },
        user.id
      );
      const agent = agents.find((a) => a.id === assigneeId);
      setRequest((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              assignee_id: assigneeId || null,
              assignee_name: agent?.name || null,
            }
          : null
      );
      setIsEditingAssignee(false);
    } catch (err) {
      console.error("Failed to update assignee:", err);
      alert("Failed to update assignee");
    } finally {
      setPendingAssignee(null);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!request || !commentText.trim()) return;

    setIsSubmittingComment(true);
    try {
      const newComment = await createComment(
        request.id,
        { content: commentText.trim(), comment_type: commentType },
        user.id
      );

      setRequest((prev) =>
        prev
          ? { ...prev, comments: [...prev.comments, newComment] }
          : null
      );
      setCommentText("");
      setCommentType("public");
    } catch (err) {
      console.error("Failed to add comment:", err);
      alert("Failed to add comment");
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const formatDateTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString();
  };

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return "Just now";
  };

  const formatSLATime = (hours: number | null) => {
    if (hours === null) return "N/A";
    if (hours < 0) return "Overdue";
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    if (hours < 24) return `${Math.round(hours)}h`;
    return `${Math.round(hours / 24)}d`;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) return <Image size={20} />;
    if (type.includes("pdf") || type.includes("document")) return <FileText size={20} />;
    return <File size={20} />;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton" style={{ width: 200, height: 24, marginBottom: "var(--spacing-4)" }} />
          <div className="skeleton skeleton-text medium" />
          <div className="skeleton" style={{ height: 150, marginTop: "var(--spacing-4)" }} />
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-icon">
            <AlertTriangle />
          </div>
          <h3 className="empty-state-title">Request Not Found</h3>
          <p className="empty-state-text">
            {error || "The requested service request could not be found."}
          </p>
          <Link
            to="/requests"
            className="btn btn-primary"
            style={{ marginTop: "var(--spacing-4)" }}
          >
            Back to Requests
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="card" style={{ marginBottom: "var(--spacing-4)" }}>
        <div
          style={{
            padding: "var(--spacing-4) var(--spacing-6)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "var(--spacing-4)",
            flexWrap: "wrap",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)", marginBottom: "var(--spacing-2)" }}>
              <button
                className="btn btn-ghost btn-icon"
                onClick={() => navigate(-1)}
              >
                <ArrowLeft size={18} />
              </button>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--spacing-2)",
                }}
              >
                <span
                  style={{
                    color: "var(--color-primary-600)",
                    fontWeight: "var(--font-weight-semibold)",
                    fontSize: "var(--font-size-lg)",
                  }}
                >
                  {request.ticket_id}
                </span>
                <button
                  className="btn btn-ghost btn-icon btn-sm"
                  onClick={handleCopyTicketId}
                  title="Copy ticket ID"
                >
                  <Copy size={14} />
                </button>
              </div>
            </div>
            <h1
              style={{
                fontSize: "var(--font-size-xl)",
                fontWeight: "var(--font-weight-semibold)",
                color: "var(--text-primary)",
                margin: 0,
              }}
            >
              {request.title}
            </h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)", flexWrap: "wrap" }}>
            {/* Status */}
            {canEdit ? (
              <div className="dropdown" style={{ position: "relative" }}>
                <button
                  className={`badge badge-${request.status.replace("_", "-")}`}
                  style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}
                  onClick={() => setIsEditingStatus(!isEditingStatus)}
                >
                  {pendingStatus
                    ? STATUS_OPTIONS.find((s) => s.value === pendingStatus)?.label
                    : STATUS_OPTIONS.find((s) => s.value === request.status)?.label}
                  <ChevronDown size={12} />
                </button>
                {isEditingStatus && (
                  <div className="dropdown-menu" style={{ minWidth: 140 }}>
                    {STATUS_OPTIONS.map((s) => (
                      <div
                        key={s.value}
                        className={`dropdown-item ${s.value === request.status ? "active" : ""}`}
                        onClick={() => handleStatusChange(s.value)}
                      >
                        {s.label}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <span className={`badge badge-${request.status.replace("_", "-")}`}>
                {STATUS_OPTIONS.find((s) => s.value === request.status)?.label}
              </span>
            )}

            {/* Priority */}
            {canEdit ? (
              <div className="dropdown" style={{ position: "relative" }}>
                <button
                  className="priority-indicator"
                  style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 4, background: "none", border: "none", padding: "var(--spacing-1) var(--spacing-2)", borderRadius: "var(--radius-md)" }}
                  onClick={() => setIsEditingPriority(!isEditingPriority)}
                >
                  <span className={`priority-dot ${pendingPriority || request.priority}`} />
                  {pendingPriority
                    ? PRIORITY_OPTIONS.find((p) => p.value === pendingPriority)?.label
                    : PRIORITY_OPTIONS.find((p) => p.value === request.priority)?.label}
                  <ChevronDown size={12} />
                </button>
                {isEditingPriority && (
                  <div className="dropdown-menu" style={{ minWidth: 120 }}>
                    {PRIORITY_OPTIONS.map((p) => (
                      <div
                        key={p.value}
                        className={`dropdown-item ${p.value === request.priority ? "active" : ""}`}
                        onClick={() => handlePriorityChange(p.value)}
                      >
                        <span className={`priority-dot ${p.value}`} />
                        {p.label}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="priority-indicator">
                <span className={`priority-dot ${request.priority}`} />
                {PRIORITY_OPTIONS.find((p) => p.value === request.priority)?.label}
              </div>
            )}

            {/* SLA Status */}
            <span className={`sla-badge ${request.sla_status.replace("_", "-")}`}>
              {request.sla_status === "on_track" && <CheckCircle size={14} />}
              {request.sla_status === "at_risk" && <AlertTriangle size={14} />}
              {request.sla_status === "breached" && <Clock size={14} />}
              {request.sla_status.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gap: "var(--spacing-4)",
        }}
      >
        {/* Main Content */}
        <div>
          {/* Request Info */}
          <div className="card" style={{ marginBottom: "var(--spacing-4)" }}>
            <div className="card-header">
              <h3 className="card-title">Request Details</h3>
            </div>
            <div className="card-body">
              {/* Info Grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, 1fr)",
                  gap: "var(--spacing-4)",
                  marginBottom: "var(--spacing-6)",
                }}
              >
                <div>
                  <label style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", display: "block", marginBottom: "var(--spacing-1)" }}>
                    Category
                  </label>
                  <span style={{ fontWeight: "var(--font-weight-medium)" }}>
                    {request.category_name}
                    {request.sub_category_name && ` / ${request.sub_category_name}`}
                  </span>
                </div>

                <div>
                  <label style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", display: "block", marginBottom: "var(--spacing-1)" }}>
                    Created
                  </label>
                  <span>{formatDateTime(request.created_at)}</span>
                </div>

                <div>
                  <label style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", display: "block", marginBottom: "var(--spacing-1)" }}>
                    Created By
                  </label>
                  <span style={{ fontWeight: "var(--font-weight-medium)" }}>
                    {request.created_by_name}
                  </span>
                </div>

                <div>
                  <label style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", display: "block", marginBottom: "var(--spacing-1)" }}>
                    Due Date
                  </label>
                  <span>
                    {request.due_date
                      ? new Date(request.due_date).toLocaleDateString()
                      : "Not set"}
                  </span>
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", display: "block", marginBottom: "var(--spacing-1)" }}>
                    Assignee
                  </label>
                  {canEdit ? (
                    <div className="dropdown" style={{ position: "relative" }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setIsEditingAssignee(!isEditingAssignee)}
                        style={{ justifyContent: "flex-start" }}
                      >
                        {pendingAssignee !== null ? (
                          agents.find((a) => a.id === pendingAssignee)?.name || "Unassigned"
                        ) : request.assignee_name ? (
                          <>
                            <div className="user-avatar" style={{ width: 20, height: 20, fontSize: "var(--font-size-xs)" }}>
                              {getInitials(request.assignee_name)}
                            </div>
                            {request.assignee_name}
                          </>
                        ) : (
                          "Unassigned"
                        )}
                        <ChevronDown size={12} style={{ marginLeft: "auto" }} />
                      </button>
                      {isEditingAssignee && (
                        <div className="dropdown-menu" style={{ minWidth: 180 }}>
                          <div
                            className={`dropdown-item ${!request.assignee_id ? "active" : ""}`}
                            onClick={() => handleAssigneeChange("")}
                          >
                            Unassigned
                          </div>
                          <div className="dropdown-divider" />
                          {agents.map((agent) => (
                            <div
                              key={agent.id}
                              className={`dropdown-item ${agent.id === request.assignee_id ? "active" : ""}`}
                              onClick={() => handleAssigneeChange(agent.id)}
                            >
                              <div className="user-avatar" style={{ width: 20, height: 20, fontSize: "var(--font-size-xs)" }}>
                                {getInitials(agent.name)}
                              </div>
                              {agent.name}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span style={{ fontWeight: "var(--font-weight-medium)" }}>
                      {request.assignee_name || "Unassigned"}
                    </span>
                  )}
                </div>
              </div>

              {/* Description */}
              <div>
                <label style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)", display: "block", marginBottom: "var(--spacing-2)" }}>
                  Description
                </label>
                <div
                  style={{
                    background: "var(--bg-secondary)",
                    borderRadius: "var(--radius-lg)",
                    padding: "var(--spacing-4)",
                    fontSize: "var(--font-size-sm)",
                    lineHeight: "var(--line-height-relaxed)",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {request.description}
                </div>
              </div>
            </div>
          </div>

          {/* Comments Section */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Comments</h3>
            </div>
            <div className="card-body">
              {/* Comment Thread */}
              <div className="comment-thread" style={{ marginBottom: "var(--spacing-6)" }}>
                {request.comments.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "var(--spacing-8)",
                      color: "var(--text-tertiary)",
                    }}
                  >
                    <MessageSquare size={32} style={{ marginBottom: "var(--spacing-2)" }} />
                    <p>No comments yet</p>
                  </div>
                ) : (
                  request.comments.map((comment) => (
                    <div
                      key={comment.id}
                      className={`comment ${comment.comment_type === "internal" ? "internal" : ""}`}
                    >
                      <div className="comment-avatar">
                        {getInitials(comment.author_name)}
                      </div>
                      <div className="comment-content">
                        <div className="comment-header">
                          <span className="comment-author">{comment.author_name}</span>
                          {comment.comment_type === "internal" && (
                            <span className="comment-badge">Internal Note</span>
                          )}
                          <span className="comment-time" title={formatDateTime(comment.created_at)}>
                            {formatRelativeTime(comment.created_at)}
                          </span>
                        </div>
                        <div
                          className="comment-text"
                          style={{ whiteSpace: "pre-wrap" }}
                        >
                          {comment.content}
                        </div>
                        {comment.attachments.length > 0 && (
                          <div
                            style={{
                              marginTop: "var(--spacing-3)",
                              display: "flex",
                              flexDirection: "column",
                              gap: "var(--spacing-2)",
                            }}
                          >
                            {comment.attachments.map((attachment) => (
                              <a
                                key={attachment.id}
                                href={attachment.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "var(--spacing-2)",
                                  padding: "var(--spacing-2)",
                                  background: "var(--bg-primary)",
                                  border: "1px solid var(--border-light)",
                                  borderRadius: "var(--radius-md)",
                                  fontSize: "var(--font-size-sm)",
                                  textDecoration: "none",
                                  color: "var(--text-primary)",
                                }}
                              >
                                {getFileIcon(attachment.file_type)}
                                <span style={{ flex: 1 }}>{attachment.filename}</span>
                                <span style={{ color: "var(--text-tertiary)" }}>
                                  {formatFileSize(attachment.file_size)}
                                </span>
                                <Download size={14} />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleSubmitComment}>
                <div style={{ marginBottom: "var(--spacing-3)" }}>
                  <textarea
                    className="form-textarea"
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    rows={3}
                  />
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "var(--spacing-3)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
                    {canEdit && (
                      <label className="form-checkbox">
                        <input
                          type="checkbox"
                          checked={commentType === "internal"}
                          onChange={(e) =>
                            setCommentType(e.target.checked ? "internal" : "public")
                          }
                        />
                        <span style={{ fontSize: "var(--font-size-sm)" }}>
                          Internal Note
                        </span>
                      </label>
                    )}
                    <button type="button" className="btn btn-ghost btn-sm">
                      <Paperclip size={16} />
                      Attach File
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!commentText.trim() || isSubmittingComment}
                  >
                    {isSubmittingComment ? (
                      <span className="loading-spinner" />
                    ) : (
                      <Send size={16} />
                    )}
                    {commentType === "internal" ? "Add Note" : "Send Reply"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* SLA Info */}
          <div className="card" style={{ marginBottom: "var(--spacing-4)" }}>
            <div className="card-header">
              <h3 className="card-title">SLA Status</h3>
            </div>
            <div className="card-body">
              <div style={{ marginBottom: "var(--spacing-4)" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "var(--spacing-1)",
                  }}
                >
                  <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)" }}>
                    First Response
                  </span>
                  <span
                    style={{
                      fontSize: "var(--font-size-sm)",
                      fontWeight: "var(--font-weight-medium)",
                      color:
                        request.first_response_at
                          ? "var(--color-success-600)"
                          : request.response_sla_remaining !== null &&
                            request.response_sla_remaining < 0
                          ? "var(--color-error-600)"
                          : request.response_sla_remaining !== null &&
                            request.response_sla_remaining < 2
                          ? "var(--color-warning-600)"
                          : "var(--text-primary)",
                    }}
                  >
                    {request.first_response_at
                      ? "Completed"
                      : formatSLATime(request.response_sla_remaining)}
                  </span>
                </div>
                {!request.first_response_at && (
                  <div
                    style={{
                      height: 4,
                      background: "var(--bg-tertiary)",
                      borderRadius: "var(--radius-full)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width:
                          request.response_sla_remaining !== null
                            ? `${Math.max(0, Math.min(100, (request.response_sla_remaining / 24) * 100))}%`
                            : "100%",
                        background:
                          request.response_sla_remaining !== null &&
                          request.response_sla_remaining < 0
                            ? "var(--color-error-500)"
                            : request.response_sla_remaining !== null &&
                              request.response_sla_remaining < 2
                            ? "var(--color-warning-500)"
                            : "var(--color-success-500)",
                        borderRadius: "var(--radius-full)",
                      }}
                    />
                  </div>
                )}
              </div>

              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "var(--spacing-1)",
                  }}
                >
                  <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)" }}>
                    Resolution
                  </span>
                  <span
                    style={{
                      fontSize: "var(--font-size-sm)",
                      fontWeight: "var(--font-weight-medium)",
                      color:
                        request.resolved_at
                          ? "var(--color-success-600)"
                          : request.resolution_sla_remaining !== null &&
                            request.resolution_sla_remaining < 0
                          ? "var(--color-error-600)"
                          : request.resolution_sla_remaining !== null &&
                            request.resolution_sla_remaining < 4
                          ? "var(--color-warning-600)"
                          : "var(--text-primary)",
                    }}
                  >
                    {request.resolved_at
                      ? "Completed"
                      : formatSLATime(request.resolution_sla_remaining)}
                  </span>
                </div>
                {!request.resolved_at && (
                  <div
                    style={{
                      height: 4,
                      background: "var(--bg-tertiary)",
                      borderRadius: "var(--radius-full)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width:
                          request.resolution_sla_remaining !== null
                            ? `${Math.max(0, Math.min(100, (request.resolution_sla_remaining / 72) * 100))}%`
                            : "100%",
                        background:
                          request.resolution_sla_remaining !== null &&
                          request.resolution_sla_remaining < 0
                            ? "var(--color-error-500)"
                            : request.resolution_sla_remaining !== null &&
                              request.resolution_sla_remaining < 4
                            ? "var(--color-warning-500)"
                            : "var(--color-success-500)",
                        borderRadius: "var(--radius-full)",
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Attachments */}
          <div className="card" style={{ marginBottom: "var(--spacing-4)" }}>
            <div className="card-header">
              <h3 className="card-title">Attachments</h3>
              <button className="btn btn-ghost btn-sm">
                <Paperclip size={16} />
                Add
              </button>
            </div>
            <div className="card-body" style={{ padding: request.attachments.length > 0 ? "var(--spacing-3)" : "var(--spacing-6)" }}>
              {request.attachments.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    color: "var(--text-tertiary)",
                  }}
                >
                  <Paperclip size={24} style={{ marginBottom: "var(--spacing-2)" }} />
                  <p style={{ fontSize: "var(--font-size-sm)" }}>No attachments</p>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-2)",
                  }}
                >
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
                        padding: "var(--spacing-2)",
                        background: "var(--bg-secondary)",
                        borderRadius: "var(--radius-md)",
                        fontSize: "var(--font-size-sm)",
                        textDecoration: "none",
                        color: "var(--text-primary)",
                      }}
                    >
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          background: "var(--bg-tertiary)",
                          borderRadius: "var(--radius-sm)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "var(--text-tertiary)",
                        }}
                      >
                        {getFileIcon(attachment.file_type)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="text-truncate" style={{ fontWeight: "var(--font-weight-medium)" }}>
                          {attachment.filename}
                        </div>
                        <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)" }}>
                          {formatFileSize(attachment.file_size)}
                        </div>
                      </div>
                      <Download size={14} style={{ color: "var(--text-tertiary)" }} />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Activity Log */}
          <div className="card">
            <div
              className="card-header"
              style={{ cursor: "pointer" }}
              onClick={() => setShowActivityLog(!showActivityLog)}
            >
              <h3 className="card-title">
                <Activity size={16} style={{ marginRight: "var(--spacing-2)", verticalAlign: "middle" }} />
                Activity Log
              </h3>
              <ChevronDown
                size={18}
                style={{
                  transform: showActivityLog ? "rotate(180deg)" : "rotate(0)",
                  transition: "transform var(--transition-fast)",
                }}
              />
            </div>
            {showActivityLog && (
              <div className="card-body" style={{ padding: 0, maxHeight: 400, overflowY: "auto" }}>
                {request.activity_log.length === 0 ? (
                  <div
                    style={{
                      textAlign: "center",
                      padding: "var(--spacing-6)",
                      color: "var(--text-tertiary)",
                    }}
                  >
                    <Activity size={24} style={{ marginBottom: "var(--spacing-2)" }} />
                    <p style={{ fontSize: "var(--font-size-sm)" }}>No activity yet</p>
                  </div>
                ) : (
                  <div className="activity-log" style={{ padding: "var(--spacing-3)" }}>
                    {request.activity_log.map((activity) => (
                      <div key={activity.id} className="activity-item">
                        <div className="activity-icon">
                          {ACTIVITY_ICONS[activity.activity_type] || <Circle size={14} />}
                        </div>
                        <div className="activity-content">
                          <div className="activity-text">
                            <strong>{activity.user_name}</strong> {activity.description}
                            {activity.old_value && activity.new_value && (
                              <>
                                {" "}
                                from <em>{activity.old_value}</em> to{" "}
                                <em>{activity.new_value}</em>
                              </>
                            )}
                          </div>
                          <div className="activity-time" title={formatDateTime(activity.created_at)}>
                            {formatRelativeTime(activity.created_at)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
