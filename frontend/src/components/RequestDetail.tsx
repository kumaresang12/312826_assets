import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Check,
  Clock,
  AlertCircle,
  MessageSquare,
  Lock,
  User,
  Calendar,
  Tag,
  Activity,
  Send,
} from 'lucide-react';
import { getRequestDetail, updateRequest, createComment, getAgents } from '../api-client';
import type {
  User as UserType,
  ServiceRequestDetail,
  RequestStatus,
  RequestPriority,
  CommentType,
  ActivityType,
} from '../types';

interface RequestDetailProps {
  user: UserType;
}

const STATUSES: RequestStatus[] = ['Open', 'In Progress', 'Pending', 'Resolved', 'Closed', 'Cancelled'];
const PRIORITIES: RequestPriority[] = ['Low', 'Medium', 'High', 'Critical'];

export default function RequestDetail({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<ServiceRequestDetail | null>(null);
  const [agents, setAgents] = useState<UserType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentType, setCommentType] = useState<CommentType>('public');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const canEdit = user.role === 'Agent' || user.role === 'Admin';
  const canViewInternal = user.role === 'Agent' || user.role === 'Admin';

  useEffect(() => {
    if (id) {
      loadRequest();
      loadAgents();
    }
  }, [id]);

  const loadRequest = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      const data = await getRequestDetail(id);
      setRequest(data);
    } catch (error) {
      console.error('Failed to load request:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAgents = async () => {
    try {
      const data = await getAgents();
      setAgents(data);
    } catch (error) {
      console.error('Failed to load agents:', error);
    }
  };

  const handleCopyTicketId = () => {
    if (request) {
      navigator.clipboard.writeText(request.ticket_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStatusChange = async (newStatus: RequestStatus) => {
    if (!request || !id) return;
    try {
      await updateRequest(id, { status: newStatus }, user.id);
      loadRequest();
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handlePriorityChange = async (newPriority: RequestPriority) => {
    if (!request || !id) return;
    try {
      await updateRequest(id, { priority: newPriority }, user.id);
      loadRequest();
    } catch (error) {
      console.error('Failed to update priority:', error);
    }
  };

  const handleAssigneeChange = async (assigneeId: string) => {
    if (!request || !id) return;
    try {
      await updateRequest(id, { assignee_id: assigneeId || undefined }, user.id);
      loadRequest();
    } catch (error) {
      console.error('Failed to update assignee:', error);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !id) return;

    setIsSubmittingComment(true);
    try {
      await createComment(
        id,
        { content: commentText, comment_type: commentType, request_id: id },
        user.id
      );
      setCommentText('');
      loadRequest();
    } catch (error) {
      console.error('Failed to add comment:', error);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getStatusBadgeClass = (status: RequestStatus) => {
    const statusMap: Record<RequestStatus, string> = {
      'Open': 'badge-status-open',
      'In Progress': 'badge-status-in-progress',
      'Pending': 'badge-status-pending',
      'Resolved': 'badge-status-resolved',
      'Closed': 'badge-status-closed',
      'Cancelled': 'badge-status-cancelled',
    };
    return statusMap[status] || 'badge-status-open';
  };

  const getPriorityBadgeClass = (priority: RequestPriority) => {
    const priorityMap: Record<RequestPriority, string> = {
      'Low': 'badge-priority-low',
      'Medium': 'badge-priority-medium',
      'High': 'badge-priority-high',
      'Critical': 'badge-priority-critical',
    };
    return priorityMap[priority] || 'badge-priority-medium';
  };

  const getSLABadgeClass = (slaStatus: string) => {
    const slaMap: Record<string, string> = {
      'on_track': 'badge-sla-on-track',
      'at_risk': 'badge-sla-at-risk',
      'breached': 'badge-sla-breached',
    };
    return slaMap[slaStatus] || 'badge-sla-on-track';
  };

  const getSLAIcon = (slaStatus: string) => {
    switch (slaStatus) {
      case 'on_track':
        return <Check size={14} />;
      case 'at_risk':
        return <Clock size={14} />;
      case 'breached':
        return <AlertCircle size={14} />;
      default:
        return null;
    }
  };

  const getActivityIcon = (action: ActivityType) => {
    switch (action) {
      case 'created':
        return <Tag size={16} />;
      case 'status_changed':
        return <Activity size={16} />;
      case 'priority_changed':
        return <AlertCircle size={16} />;
      case 'assignee_changed':
        return <User size={16} />;
      case 'comment_added':
        return <MessageSquare size={16} />;
      case 'internal_note_added':
        return <Lock size={16} />;
      default:
        return <Activity size={16} />;
    }
  };

  const getActivityText = (action: ActivityType, details: string | null, oldValue: string | null, newValue: string | null) => {
    switch (action) {
      case 'created':
        return 'created this request';
      case 'status_changed':
        return `changed status from ${oldValue} to ${newValue}`;
      case 'priority_changed':
        return `changed priority from ${oldValue} to ${newValue}`;
      case 'assignee_changed':
        return `reassigned the request`;
      case 'comment_added':
        return 'added a comment';
      case 'internal_note_added':
        return 'added an internal note';
      default:
        return details || 'made a change';
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">
          <AlertCircle size={24} />
        </div>
        <p className="empty-state-title">Request not found</p>
        <p className="empty-state-text">
          The request you're looking for doesn't exist or you don't have permission to view it.
        </p>
        <button className="btn btn-primary" onClick={() => navigate(-1)}>
          Go Back
        </button>
      </div>
    );
  }

  const filteredComments = canViewInternal
    ? request.comments
    : request.comments.filter((c) => c.comment_type === 'public');

  return (
    <div>
      <button
        className="btn btn-ghost btn-sm"
        onClick={() => navigate(-1)}
        style={{ marginBottom: 'var(--spacing-4)' }}
      >
        <ArrowLeft size={16} />
        Back
      </button>

      <div className="request-detail-layout">
        {/* Main Content */}
        <div className="request-detail-main">
          {/* Header Card */}
          <div className="card">
            <div className="card-body">
              <div className="request-header">
                <div className="request-header-left">
                  <div className="request-ticket-id">
                    <span>{request.ticket_id}</span>
                    <button onClick={handleCopyTicketId} title="Copy ticket ID">
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                  <h1 className="request-title">{request.title}</h1>
                  <div className="request-meta">
                    <span className={`badge ${getStatusBadgeClass(request.status)}`}>
                      {request.status}
                    </span>
                    <span className={`badge ${getPriorityBadgeClass(request.priority)}`}>
                      {request.priority}
                    </span>
                    <span className={`badge ${getSLABadgeClass(request.sla_status)}`}>
                      {getSLAIcon(request.sla_status)}
                      <span style={{ marginLeft: '4px' }}>
                        {request.sla_status.replace('_', ' ').toUpperCase()}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Description Card */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Description</h2>
            </div>
            <div className="card-body">
              <p className="request-description">{request.description}</p>
            </div>
          </div>

          {/* Comments Card */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Comments ({filteredComments.length})</h2>
            </div>
            <div className="card-body">
              <div className="comments-section">
                {/* Comment Form */}
                <form className="comment-form" onSubmit={handleSubmitComment}>
                  <textarea
                    className="form-input form-textarea"
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    rows={3}
                  />
                  <div className="comment-form-actions">
                    <div className="comment-type-toggle">
                      <button
                        type="button"
                        className={`comment-type-btn ${commentType === 'public' ? 'active' : ''}`}
                        onClick={() => setCommentType('public')}
                      >
                        <MessageSquare size={14} />
                        Reply
                      </button>
                      {canViewInternal && (
                        <button
                          type="button"
                          className={`comment-type-btn ${commentType === 'internal' ? 'active' : ''}`}
                          onClick={() => setCommentType('internal')}
                        >
                          <Lock size={14} />
                          Internal Note
                        </button>
                      )}
                    </div>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={!commentText.trim() || isSubmittingComment}
                    >
                      <Send size={14} />
                      {isSubmittingComment ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                </form>

                {/* Comment List */}
                {filteredComments.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    padding: 'var(--spacing-8)',
                    color: 'var(--color-slate-500)',
                  }}>
                    No comments yet. Be the first to add one!
                  </div>
                ) : (
                  <div className="comment-list">
                    {filteredComments.map((comment) => (
                      <div
                        key={comment.id}
                        className={`comment-item ${comment.comment_type === 'internal' ? 'internal' : ''}`}
                      >
                        <div className="comment-avatar">
                          {getInitials(comment.author_name)}
                        </div>
                        <div className="comment-content">
                          <div className="comment-header">
                            <span className="comment-author">{comment.author_name}</span>
                            {comment.comment_type === 'internal' && (
                              <span className="comment-type-badge">Internal</span>
                            )}
                            <span className="comment-time">{formatTimeAgo(comment.created_at)}</span>
                          </div>
                          <div className="comment-body">{comment.content}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="request-detail-sidebar">
          {/* Actions Card */}
          {canEdit && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Actions</h2>
              </div>
              <div className="card-body">
                <div className="form-group" style={{ marginBottom: 'var(--spacing-4)' }}>
                  <label className="form-label">Status</label>
                  <select
                    className="form-input form-select"
                    value={request.status}
                    onChange={(e) => handleStatusChange(e.target.value as RequestStatus)}
                    disabled={request.status === 'Closed' || request.status === 'Cancelled'}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 'var(--spacing-4)' }}>
                  <label className="form-label">Priority</label>
                  <select
                    className="form-input form-select"
                    value={request.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as RequestPriority)}
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-input form-select"
                    value={request.assignee_id || ''}
                    onChange={(e) => handleAssigneeChange(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Details Card */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Details</h2>
            </div>
            <div className="card-body">
              <div className="info-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="info-item">
                  <span className="info-label">Requester</span>
                  <span className="info-value with-avatar">
                    <div className="user-avatar" style={{ width: '24px', height: '24px', fontSize: 'var(--font-size-xs)' }}>
                      {getInitials(request.requester_name)}
                    </div>
                    {request.requester_name}
                  </span>
                </div>

                <div className="info-item">
                  <span className="info-label">Category</span>
                  <span className="info-value">{request.category_name}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">Sub-Category</span>
                  <span className="info-value">{request.sub_category_name}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">Created</span>
                  <span className="info-value">{formatDateTime(request.created_at)}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">Last Updated</span>
                  <span className="info-value">{formatDateTime(request.updated_at)}</span>
                </div>

                {request.due_date && (
                  <div className="info-item">
                    <span className="info-label">Due Date</span>
                    <span className="info-value" style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-1)' }}>
                      <Calendar size={14} />
                      {new Date(request.due_date).toLocaleDateString()}
                    </span>
                  </div>
                )}

                {request.sla_resolution_deadline && (
                  <div className="info-item">
                    <span className="info-label">SLA Deadline</span>
                    <span className="info-value">{formatDateTime(request.sla_resolution_deadline)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Activity Log Card */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Activity</h2>
            </div>
            <div className="card-body">
              {request.activity_log.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--color-slate-500)', padding: 'var(--spacing-4)' }}>
                  No activity recorded
                </div>
              ) : (
                <div className="activity-list">
                  {request.activity_log.slice(0, 10).map((activity) => (
                    <div key={activity.id} className="activity-item">
                      <div className="activity-icon">
                        {getActivityIcon(activity.action)}
                      </div>
                      <div className="activity-content">
                        <div className="activity-text">
                          <strong>{activity.user_name}</strong>{' '}
                          {getActivityText(activity.action, activity.details, activity.old_value, activity.new_value)}
                        </div>
                        <div className="activity-time">{formatTimeAgo(activity.timestamp)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
