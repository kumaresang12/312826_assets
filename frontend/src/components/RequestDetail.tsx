import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  Clock,
  AlertTriangle,
  CheckCircle,
  MessageSquare,
  Paperclip,
  History,
  Send,
  FileText,
  Image,
  File,
  Lock,
  User as UserIcon,
} from "lucide-react";
import { getRequest, getAgents, updateRequest, createComment } from "../api-client";
import type {
  User,
  ServiceRequestDetail,
  RequestStatus,
  Priority,
  CommentType,
} from "../types";

interface RequestDetailProps {
  user: User;
}

const statusOptions: { value: RequestStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled" },
];

const priorityOptions: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export default function RequestDetail({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<ServiceRequestDetail | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"comments" | "attachments" | "activity">("comments");
  const [newComment, setNewComment] = useState("");
  const [commentType, setCommentType] = useState<CommentType>("public");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      try {
        const includeInternal = user.role === "agent" || user.role === "admin";
        const [requestData, agentsData] = await Promise.all([
          getRequest(id, includeInternal),
          getAgents(),
        ]);
        setRequest(requestData);
        setAgents(agentsData);
      } catch (error) {
        console.error("Failed to fetch request:", error);
        navigate("/requests");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id, user.role, navigate]);

  const copyTicketId = () => {
    if (request) {
      navigator.clipboard.writeText(request.ticket_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStatusChange = async (status: RequestStatus) => {
    if (!request || isUpdating) return;
    setIsUpdating(true);
    try {
      const updated = await updateRequest(request.id, { status }, user.id);
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
    } catch (error) {
      console.error("Failed to update status:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handlePriorityChange = async (priority: Priority) => {
    if (!request || isUpdating) return;
    setIsUpdating(true);
    try {
      const updated = await updateRequest(request.id, { priority }, user.id);
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
    } catch (error) {
      console.error("Failed to update priority:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAssigneeChange = async (assigneeId: string | null) => {
    if (!request || isUpdating) return;
    setIsUpdating(true);
    try {
      const updated = await updateRequest(
        request.id,
        { assignee_id: assigneeId },
        user.id
      );
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
    } catch (error) {
      console.error("Failed to update assignee:", error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleAddComment = async () => {
    if (!request || !newComment.trim() || isSubmittingComment) return;

    setIsSubmittingComment(true);
    try {
      // Employees can only post public comments
      const type = user.role === "employee" ? "public" : commentType;
      const comment = await createComment(
        request.id,
        { content: newComment, comment_type: type },
        user.id
      );
      setRequest((prev) =>
        prev ? { ...prev, comments: [...prev.comments, comment] } : null
      );
      setNewComment("");
    } catch (error) {
      console.error("Failed to add comment:", error);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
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

  const formatSLATime = (minutes: number | null) => {
    if (minutes === null) return "—";
    if (minutes < 0) return "Overdue";
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ${minutes % 60}m`;
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) return <Image size={20} />;
    if (type.includes("pdf")) return <FileText size={20} />;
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

  const statusLabels: Record<string, string> = {
    new: "New",
    open: "Open",
    in_progress: "In Progress",
    pending: "Pending",
    resolved: "Resolved",
    closed: "Closed",
    cancelled: "Cancelled",
  };

  const priorityLabels: Record<string, string> = {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  };

  const canEdit = user.role === "agent" || user.role === "admin";

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton" style={{ height: 40, width: "60%", marginBottom: "var(--spacing-4)" }} />
          <div className="skeleton skeleton-text" />
          <div className="skeleton skeleton-text medium" />
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="card">
        <div className="empty-state">
          <h3 className="empty-state-title">Request not found</h3>
          <Link to="/requests" className="btn btn-primary">
            Back to Requests
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Back Button */}
      <div className="mb-4">
        <Link to="/requests" className="btn btn-ghost btn-sm">
          <ArrowLeft size={18} />
          Back to Requests
        </Link>
      </div>

      {/* Header Card */}
      <div className="card mb-6">
        <div className="card-body">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--spacing-4)" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)", marginBottom: "var(--spacing-2)" }}>
                <span
                  style={{
                    fontSize: "var(--font-size-sm)",
                    color: "var(--color-primary-600)",
                    fontWeight: 600,
                  }}
                >
                  {request.ticket_id}
                </span>
                <button
                  className="btn btn-ghost btn-icon btn-sm"
                  onClick={copyTicketId}
                  title="Copy ticket ID"
                >
                  <Copy size={14} />
                </button>
                {copied && (
                  <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-success-600)" }}>
                    Copied!
                  </span>
                )}
              </div>
              <h1 style={{ fontSize: "var(--font-size-xl)", fontWeight: 600, marginBottom: "var(--spacing-2)" }}>
                {request.title}
              </h1>
              <div style={{ display: "flex", gap: "var(--spacing-4)", color: "var(--text-secondary)", fontSize: "var(--font-size-sm)" }}>
                <span>Created by {request.created_by_name}</span>
                <span>•</span>
                <span title={formatDate(request.created_at)}>
                  {formatRelativeTime(request.created_at)}
                </span>
              </div>
            </div>

            {/* SLA Status */}
            <div
              className={`sla-badge ${request.sla_status.replace("_", "-")}`}
              style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}
            >
              {request.sla_status === "on_track" && <CheckCircle size={16} />}
              {request.sla_status === "at_risk" && <Clock size={16} />}
              {request.sla_status === "breached" && <AlertTriangle size={16} />}
              {request.sla_status.replace("_", " ").toUpperCase()}
            </div>
          </div>

          {/* Status, Priority, Assignee */}
          <div style={{ display: "flex", gap: "var(--spacing-6)", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                Status
              </div>
              {canEdit ? (
                <select
                  className="form-select"
                  value={request.status}
                  onChange={(e) => handleStatusChange(e.target.value as RequestStatus)}
                  disabled={isUpdating}
                  style={{ width: "auto", minWidth: 140 }}
                >
                  {statusOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className={`badge badge-${request.status.replace("_", "-")}`}>
                  {statusLabels[request.status]}
                </span>
              )}
            </div>

            <div>
              <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                Priority
              </div>
              {canEdit ? (
                <select
                  className="form-select"
                  value={request.priority}
                  onChange={(e) => handlePriorityChange(e.target.value as Priority)}
                  disabled={isUpdating}
                  style={{ width: "auto", minWidth: 120 }}
                >
                  {priorityOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="priority-indicator">
                  <span className={`priority-dot ${request.priority}`} />
                  {priorityLabels[request.priority]}
                </div>
              )}
            </div>

            <div>
              <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                Assignee
              </div>
              {canEdit ? (
                <select
                  className="form-select"
                  value={request.assignee_id || ""}
                  onChange={(e) => handleAssigneeChange(e.target.value || null)}
                  disabled={isUpdating}
                  style={{ width: "auto", minWidth: 160 }}
                >
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span>{request.assignee_name || "Unassigned"}</span>
              )}
            </div>

            {/* SLA Timers */}
            <div style={{ marginLeft: "auto", display: "flex", gap: "var(--spacing-6)" }}>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                  Response SLA
                </div>
                <div style={{ fontSize: "var(--font-size-sm)", fontWeight: 500 }}>
                  {request.first_response_at ? (
                    <span style={{ color: "var(--color-success-600)" }}>Responded</span>
                  ) : (
                    formatSLATime(request.response_sla_remaining)
                  )}
                </div>
              </div>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                  Resolution SLA
                </div>
                <div style={{ fontSize: "var(--font-size-sm)", fontWeight: 500 }}>
                  {request.resolved_at ? (
                    <span style={{ color: "var(--color-success-600)" }}>Resolved</span>
                  ) : (
                    formatSLATime(request.resolution_sla_remaining)
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "var(--spacing-6)" }}>
        {/* Left Column - Description & Comments */}
        <div>
          {/* Description */}
          <div className="card mb-6">
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <div className="card-body">
              <p style={{ whiteSpace: "pre-wrap", lineHeight: "var(--line-height-relaxed)" }}>
                {request.description}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="card">
            <div className="tabs" style={{ padding: "0 var(--spacing-6)", marginBottom: 0 }}>
              <button
                className={`tab ${activeTab === "comments" ? "active" : ""}`}
                onClick={() => setActiveTab("comments")}
              >
                <MessageSquare size={16} style={{ marginRight: "var(--spacing-2)" }} />
                Comments ({request.comments.length})
              </button>
              <button
                className={`tab ${activeTab === "attachments" ? "active" : ""}`}
                onClick={() => setActiveTab("attachments")}
              >
                <Paperclip size={16} style={{ marginRight: "var(--spacing-2)" }} />
                Attachments ({request.attachments.length})
              </button>
              <button
                className={`tab ${activeTab === "activity" ? "active" : ""}`}
                onClick={() => setActiveTab("activity")}
              >
                <History size={16} style={{ marginRight: "var(--spacing-2)" }} />
                Activity ({request.activity_log.length})
              </button>
            </div>

            <div className="card-body">
              {/* Comments Tab */}
              {activeTab === "comments" && (
                <div>
                  {/* Comment List */}
                  <div className="comment-thread mb-6">
                    {request.comments.length === 0 ? (
                      <div className="empty-state" style={{ padding: "var(--spacing-6)" }}>
                        <MessageSquare size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                        <p className="empty-state-text">No comments yet</p>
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
                              <span className="comment-time" title={formatDate(comment.created_at)}>
                                {formatRelativeTime(comment.created_at)}
                              </span>
                              {comment.comment_type === "internal" && (
                                <span className="comment-badge">
                                  <Lock size={10} style={{ marginRight: 4 }} />
                                  Internal
                                </span>
                              )}
                            </div>
                            <div className="comment-text">{comment.content}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Add Comment */}
                  <div style={{ borderTop: "1px solid var(--border-light)", paddingTop: "var(--spacing-4)" }}>
                    <div style={{ marginBottom: "var(--spacing-3)" }}>
                      <textarea
                        className="form-textarea"
                        placeholder="Write a comment..."
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        rows={3}
                        disabled={isSubmittingComment}
                      />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      {canEdit && (
                        <div style={{ display: "flex", gap: "var(--spacing-2)" }}>
                          <button
                            className={`btn btn-sm ${commentType === "public" ? "btn-primary" : "btn-secondary"}`}
                            onClick={() => setCommentType("public")}
                          >
                            <MessageSquare size={14} />
                            Public Reply
                          </button>
                          <button
                            className={`btn btn-sm ${commentType === "internal" ? "btn-primary" : "btn-secondary"}`}
                            onClick={() => setCommentType("internal")}
                          >
                            <Lock size={14} />
                            Internal Note
                          </button>
                        </div>
                      )}
                      <button
                        className="btn btn-primary"
                        onClick={handleAddComment}
                        disabled={!newComment.trim() || isSubmittingComment}
                        style={{ marginLeft: "auto" }}
                      >
                        {isSubmittingComment ? (
                          <span className="loading-spinner" />
                        ) : (
                          <Send size={16} />
                        )}
                        Send
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Attachments Tab */}
              {activeTab === "attachments" && (
                <div>
                  {request.attachments.length === 0 ? (
                    <div className="empty-state" style={{ padding: "var(--spacing-6)" }}>
                      <Paperclip size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                      <p className="empty-state-text">No attachments</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-2)" }}>
                      {request.attachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "var(--spacing-3)",
                            padding: "var(--spacing-3)",
                            background: "var(--bg-secondary)",
                            borderRadius: "var(--radius-lg)",
                          }}
                        >
                          <div style={{ color: "var(--text-tertiary)" }}>
                            {getFileIcon(attachment.file_type)}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 500 }}>{attachment.filename}</div>
                            <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)" }}>
                              {(attachment.file_size / 1024).toFixed(1)} KB • Uploaded by{" "}
                              {attachment.uploaded_by_name}
                            </div>
                          </div>
                          <a
                            href={attachment.url}
                            className="btn btn-ghost btn-sm"
                            download
                          >
                            Download
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Activity Tab */}
              {activeTab === "activity" && (
                <div className="activity-log">
                  {request.activity_log.length === 0 ? (
                    <div className="empty-state" style={{ padding: "var(--spacing-6)" }}>
                      <History size={32} style={{ color: "var(--text-tertiary)", marginBottom: "var(--spacing-2)" }} />
                      <p className="empty-state-text">No activity recorded</p>
                    </div>
                  ) : (
                    request.activity_log.map((activity) => (
                      <div key={activity.id} className="activity-item">
                        <div className="activity-icon">
                          <UserIcon size={16} />
                        </div>
                        <div className="activity-content">
                          <div className="activity-text">
                            <strong>{activity.user_name}</strong> {activity.description}
                            {activity.old_value && activity.new_value && (
                              <span style={{ color: "var(--text-tertiary)" }}>
                                {" "}
                                ({activity.old_value} → {activity.new_value})
                              </span>
                            )}
                          </div>
                          <div className="activity-time" title={formatDate(activity.created_at)}>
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

        {/* Right Column - Details */}
        <div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Details</h3>
            </div>
            <div className="card-body">
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
                <div>
                  <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                    Category
                  </div>
                  <div style={{ fontWeight: 500 }}>
                    {request.category_name}
                    {request.sub_category_name && (
                      <span style={{ color: "var(--text-secondary)" }}>
                        {" "}
                        / {request.sub_category_name}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                    Created By
                  </div>
                  <div style={{ fontWeight: 500 }}>{request.created_by_name}</div>
                </div>

                <div>
                  <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                    Created Date
                  </div>
                  <div style={{ fontWeight: 500 }}>{formatDate(request.created_at)}</div>
                </div>

                <div>
                  <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                    Last Updated
                  </div>
                  <div style={{ fontWeight: 500 }}>{formatDate(request.updated_at)}</div>
                </div>

                {request.due_date && (
                  <div>
                    <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                      Due Date
                    </div>
                    <div style={{ fontWeight: 500 }}>
                      {new Date(request.due_date).toLocaleDateString()}
                    </div>
                  </div>
                )}

                {request.first_response_at && (
                  <div>
                    <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                      First Response
                    </div>
                    <div style={{ fontWeight: 500 }}>{formatDate(request.first_response_at)}</div>
                  </div>
                )}

                {request.resolved_at && (
                  <div>
                    <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-tertiary)", marginBottom: "var(--spacing-1)" }}>
                      Resolved Date
                    </div>
                    <div style={{ fontWeight: 500 }}>{formatDate(request.resolved_at)}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
