import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Clock, User, MessageSquare, Paperclip, History, Send, Lock } from "lucide-react";
import { requestsApi, commentsApi, usersApi } from "../../api-client";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { RequestOut, CommentOut, ActivityLogEntry, UserPublic, RequestStatus } from "../../types";
import { StatusBadge, PriorityBadge, SLABadge, SkeletonLoader } from "../../components/shared";
import "./RequestDetailPage.css";

const STATUSES: RequestStatus[] = ["Open", "In Progress", "Pending", "Resolved", "Closed"];

export function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();

  const [request, setRequest] = useState<RequestOut | null>(null);
  const [comments, setComments] = useState<CommentOut[]>([]);
  const [activities, setActivities] = useState<ActivityLogEntry[]>([]);
  const [agents, setAgents] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"comments" | "activity">("comments");

  // Comment form
  const [commentBody, setCommentBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (id) {
      loadData();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [req, cmts, acts] = await Promise.all([
        requestsApi.get(id!),
        commentsApi.list(id!),
        requestsApi.getActivity(id!),
      ]);
      setRequest(req);
      setComments(cmts);
      setActivities(acts);

      if (user?.role === "Agent" || user?.role === "Admin") {
        const agts = await usersApi.listAgents();
        setAgents(agts);
      }
    } catch {
      addToast("error", "Failed to load request");
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: RequestStatus) => {
    if (!request) return;
    try {
      const updated = await requestsApi.patch(request.id, { status: newStatus });
      setRequest(updated);
      const acts = await requestsApi.getActivity(id!);
      setActivities(acts);
      addToast("success", `Status updated to ${newStatus}`);
    } catch {
      addToast("error", "Failed to update status");
    }
  };

  const handleAssigneeChange = async (newAssigneeId: string) => {
    if (!request) return;
    try {
      const updated = await requestsApi.patch(request.id, { 
        assigneeId: newAssigneeId || null 
      });
      setRequest(updated);
      const acts = await requestsApi.getActivity(id!);
      setActivities(acts);
      addToast("success", "Assignee updated");
    } catch {
      addToast("error", "Failed to update assignee");
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim() || !id) return;

    setSubmittingComment(true);
    try {
      const newComment = await commentsApi.create(id, {
        body: commentBody.trim(),
        isInternal,
      });
      setComments((prev) => [...prev, newComment]);
      setCommentBody("");
      setIsInternal(false);
      addToast("success", "Comment added");
    } catch {
      addToast("error", "Failed to add comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="request-detail-page">
        <SkeletonLoader rows={10} />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="request-detail-page">
        <div className="empty-state">
          <h3>Request not found</h3>
        </div>
      </div>
    );
  }

  const canManage = user?.role === "Agent" || user?.role === "Admin";

  return (
    <div className="request-detail-page">
      {/* Header */}
      <div className="detail-header">
        <div className="detail-header-left">
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="ticket-header">
              <span className="ticket-number">{request.ticketNumber}</span>
              <SLABadge status={request.slaStatus} breachAt={request.slaBreachAt} />
            </div>
            <h1 className="detail-title">{request.title}</h1>
          </div>
        </div>
        <div className="detail-header-badges">
          <StatusBadge status={request.status} />
          <PriorityBadge priority={request.priority} />
        </div>
      </div>

      <div className="detail-content">
        {/* Main Content */}
        <div className="detail-main">
          {/* Description */}
          <div className="card">
            <div className="card-header">
              <h3>Description</h3>
            </div>
            <div className="card-body">
              <p className="description-text">{request.description}</p>
            </div>
          </div>

          {/* Attachments */}
          {request.attachments.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3><Paperclip size={16} /> Attachments ({request.attachments.length})</h3>
              </div>
              <div className="card-body">
                <div className="attachments-grid">
                  {request.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.dataUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={att.filename}
                      className="attachment-item"
                    >
                      <Paperclip size={16} />
                      <span className="attachment-name">{att.filename}</span>
                      <span className="attachment-size">
                        {formatFileSize(att.sizeBytes)}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Comments & Activity Tabs */}
          <div className="card">
            <div className="tabs">
              <button
                className={`tab ${activeTab === "comments" ? "active" : ""}`}
                onClick={() => setActiveTab("comments")}
              >
                <MessageSquare size={16} />
                Comments ({comments.length})
              </button>
              <button
                className={`tab ${activeTab === "activity" ? "active" : ""}`}
                onClick={() => setActiveTab("activity")}
              >
                <History size={16} />
                Activity ({activities.length})
              </button>
            </div>

            <div className="tab-content">
              {activeTab === "comments" ? (
                <div className="comments-section">
                  {/* Comment List */}
                  <div className="comments-list">
                    {comments.length === 0 ? (
                      <p className="no-comments">No comments yet</p>
                    ) : (
                      comments.map((comment) => (
                        <div
                          key={comment.id}
                          className={`comment-item ${comment.isInternal ? "internal" : ""}`}
                        >
                          <div className="comment-header">
                            <div className="comment-author">
                              <div className="avatar avatar-sm">
                                {comment.authorName.charAt(0)}
                              </div>
                              <span className="author-name">{comment.authorName}</span>
                              <span className="author-role">({comment.authorRole})</span>
                              {comment.isInternal && (
                                <span className="internal-badge">
                                  <Lock size={12} /> Internal
                                </span>
                              )}
                            </div>
                            <span className="comment-time">
                              {formatDateTime(comment.createdAt)}
                            </span>
                          </div>
                          <p className="comment-body">{comment.body}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Comment Form */}
                  <form className="comment-form" onSubmit={handleAddComment}>
                    <textarea
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Add a comment..."
                      rows={3}
                      maxLength={2000}
                    />
                    <div className="comment-form-actions">
                      {canManage && (
                        <label className="checkbox-container">
                          <input
                            type="checkbox"
                            checked={isInternal}
                            onChange={(e) => setIsInternal(e.target.checked)}
                          />
                          <Lock size={14} />
                          Internal note
                        </label>
                      )}
                      <span className="char-count">{commentBody.length}/2000</span>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={!commentBody.trim() || submittingComment}
                      >
                        {submittingComment ? (
                          <span className="loading-spinner" />
                        ) : (
                          <>
                            <Send size={16} />
                            Send
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="activity-list">
                  {activities.length === 0 ? (
                    <p className="no-activity">No activity recorded</p>
                  ) : (
                    activities.map((activity) => (
                      <div key={activity.id} className="activity-item">
                        <div className="activity-icon">
                          <History size={14} />
                        </div>
                        <div className="activity-content">
                          <p className="activity-text">
                            <strong>{activity.userName}</strong>{" "}
                            {formatActivityAction(activity)}
                          </p>
                          <span className="activity-time">
                            {formatDateTime(activity.timestamp)}
                          </span>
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
        <div className="detail-sidebar">
          {/* Status & Actions */}
          {canManage && (
            <div className="card">
              <div className="card-header">
                <h3>Actions</h3>
              </div>
              <div className="card-body">
                <div className="form-group">
                  <label>Status</label>
                  <select
                    value={request.status}
                    onChange={(e) => handleStatusChange(e.target.value as RequestStatus)}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assignee</label>
                  <select
                    value={request.assigneeId || ""}
                    onChange={(e) => handleAssigneeChange(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Details */}
          <div className="card">
            <div className="card-header">
              <h3>Details</h3>
            </div>
            <div className="card-body">
              <div className="detail-row">
                <span className="detail-label">Category</span>
                <span className="detail-value">{request.categoryName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Subcategory</span>
                <span className="detail-value">{request.subCategoryName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Requester</span>
                <span className="detail-value">
                  <User size={14} />
                  {request.requesterName}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Assignee</span>
                <span className="detail-value">
                  {request.assigneeName || <span className="unassigned">Unassigned</span>}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Created</span>
                <span className="detail-value">
                  <Clock size={14} />
                  {formatDateTime(request.createdAt)}
                </span>
              </div>
              {request.dueDate && (
                <div className="detail-row">
                  <span className="detail-label">Due Date</span>
                  <span className="detail-value">{request.dueDate}</span>
                </div>
              )}
              {request.resolvedAt && (
                <div className="detail-row">
                  <span className="detail-label">Resolved</span>
                  <span className="detail-value">{formatDateTime(request.resolvedAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatActivityAction(activity: ActivityLogEntry): string {
  switch (activity.action) {
    case "CREATED":
      return "created this request";
    case "STATUS_CHANGED":
      return `changed status from ${activity.oldValue} to ${activity.newValue}`;
    case "ASSIGNED":
      return `assigned the request`;
    case "PRIORITY_CHANGED":
      return `changed priority from ${activity.oldValue} to ${activity.newValue}`;
    case "COMMENT_ADDED":
      return "added a comment";
    default:
      return activity.action.toLowerCase().replace("_", " ");
  }
}
