import { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Clock,
  CheckCircle,
  AlertCircle,
  MessageSquare,
  Lock,
  Paperclip,
  Activity,
  Edit2,
  Trash2,
  Send,
} from 'lucide-react';
import {
  getRequest,
  updateRequest,
  createComment,
  deleteRequest,
  getUsers,
} from '../api-client';
import type {
  User,
  ServiceRequestDetail,
  Comment,
  RequestStatus,
  Priority,
  CommentType,
  ActivityLog,
} from '../types';

interface RequestDetailProps {
  user: User;
}

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export default function RequestDetail({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<ServiceRequestDetail | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  // Comment form
  const [commentContent, setCommentContent] = useState('');
  const [commentType, setCommentType] = useState<CommentType>('public');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState<'comments' | 'attachments' | 'activity'>('comments');

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      try {
        const [requestData, agentData] = await Promise.all([
          getRequest(id, user.id, user.role),
          getUsers('agent'),
        ]);
        setRequest(requestData);
        setAgents(agentData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load request');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id, user.id, user.role]);

  const handleStatusChange = async (newStatus: RequestStatus) => {
    if (!request || !id) return;
    setUpdating(true);

    try {
      const updated = await updateRequest(id, { status: newStatus }, user.id);
      setRequest({ ...request, ...updated });
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handlePriorityChange = async (newPriority: Priority) => {
    if (!request || !id) return;
    setUpdating(true);

    try {
      const updated = await updateRequest(id, { priority: newPriority }, user.id);
      setRequest({ ...request, ...updated });
    } catch (err) {
      console.error('Failed to update priority:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleAssigneeChange = async (newAssigneeId: string) => {
    if (!request || !id) return;
    setUpdating(true);

    try {
      const updated = await updateRequest(
        id,
        { assignee_id: newAssigneeId || undefined },
        user.id
      );
      setRequest({ ...request, ...updated });
    } catch (err) {
      console.error('Failed to update assignee:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleSubmitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!request || !id || !commentContent.trim()) return;

    setSubmittingComment(true);
    try {
      const newComment = await createComment(
        id,
        { content: commentContent, comment_type: commentType },
        user.id
      );
      setRequest({
        ...request,
        comments: [...request.comments, newComment],
      });
      setCommentContent('');
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteRequest = async () => {
    if (!id || !window.confirm('Are you sure you want to delete this request?')) return;

    try {
      await deleteRequest(id, user.id);
      navigate('/requests');
    } catch (err) {
      console.error('Failed to delete request:', err);
    }
  };

  const copyTicketId = () => {
    if (request) {
      navigator.clipboard.writeText(request.ticket_id);
    }
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="spinner" />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="empty-state">
        <AlertCircle size={64} className="empty-state-icon" />
        <h2 className="empty-state-title">Request Not Found</h2>
        <p className="empty-state-description">{error || 'The request could not be loaded.'}</p>
        <Link to="/requests" className="btn btn-primary">
          Back to Requests
        </Link>
      </div>
    );
  }

  const canEdit = user.role === 'admin' || user.role === 'agent';
  const canAddInternalNote = user.role === 'admin' || user.role === 'agent';

  return (
    <div>
      {/* Header */}
      <div className="flex-between mb-6">
        <div className="flex gap-4" style={{ alignItems: 'center' }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex gap-2" style={{ alignItems: 'center' }}>
              <h1 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>
                {request.ticket_id}
              </h1>
              <button
                className="btn btn-ghost btn-icon btn-sm"
                onClick={copyTicketId}
                title="Copy ticket ID"
              >
                <Copy size={14} />
              </button>
            </div>
            <p className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
              Created {new Date(request.created_at).toLocaleString()}
            </p>
          </div>
        </div>
        {user.role === 'admin' && (
          <button className="btn btn-danger btn-sm" onClick={handleDeleteRequest}>
            <Trash2 size={14} />
            Delete
          </button>
        )}
      </div>

      <div className="request-detail-grid">
        {/* Main Content */}
        <div className="request-main">
          {/* Title and Description */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">{request.title}</h2>
            </div>
            <div className="card-body">
              <p className="description-content">{request.description}</p>
            </div>
          </div>

          {/* Tabs */}
          <div className="card">
            <div className="card-header" style={{ borderBottom: 'none', paddingBottom: 0 }}>
              <div className="settings-tabs" style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>
                <button
                  className={`settings-tab ${activeTab === 'comments' ? 'active' : ''}`}
                  onClick={() => setActiveTab('comments')}
                >
                  <MessageSquare size={14} style={{ marginRight: 4 }} />
                  Comments ({request.comments.length})
                </button>
                <button
                  className={`settings-tab ${activeTab === 'attachments' ? 'active' : ''}`}
                  onClick={() => setActiveTab('attachments')}
                >
                  <Paperclip size={14} style={{ marginRight: 4 }} />
                  Attachments ({request.attachments.length})
                </button>
                <button
                  className={`settings-tab ${activeTab === 'activity' ? 'active' : ''}`}
                  onClick={() => setActiveTab('activity')}
                >
                  <Activity size={14} style={{ marginRight: 4 }} />
                  Activity
                </button>
              </div>
            </div>
            <div className="card-body">
              {activeTab === 'comments' && (
                <div>
                  {/* Comments List */}
                  {request.comments.length > 0 ? (
                    <div className="comments-list">
                      {request.comments.map((comment) => (
                        <CommentItem key={comment.id} comment={comment} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted text-center" style={{ padding: 'var(--spacing-8)' }}>
                      No comments yet
                    </p>
                  )}

                  {/* Add Comment Form */}
                  <form className="comment-form" onSubmit={handleSubmitComment}>
                    {canAddInternalNote && (
                      <div className="flex gap-2 mb-2">
                        <button
                          type="button"
                          className={`btn btn-sm ${commentType === 'public' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setCommentType('public')}
                        >
                          <MessageSquare size={14} />
                          Public Reply
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${commentType === 'internal' ? 'btn-primary' : 'btn-secondary'}`}
                          onClick={() => setCommentType('internal')}
                        >
                          <Lock size={14} />
                          Internal Note
                        </button>
                      </div>
                    )}
                    <textarea
                      className="form-textarea"
                      placeholder={
                        commentType === 'internal'
                          ? 'Add an internal note (only visible to agents)...'
                          : 'Add a comment...'
                      }
                      value={commentContent}
                      onChange={(e) => setCommentContent(e.target.value)}
                      rows={3}
                    />
                    <div className="flex gap-2 mt-2" style={{ justifyContent: 'flex-end' }}>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={!commentContent.trim() || submittingComment}
                      >
                        {submittingComment ? (
                          <>
                            <span className="spinner" style={{ width: 14, height: 14 }} />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send size={14} />
                            Send
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'attachments' && (
                <div>
                  {request.attachments.length > 0 ? (
                    <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
                      {request.attachments.map((att) => (
                        <div
                          key={att.id}
                          style={{
                            padding: 'var(--spacing-3)',
                            background: 'var(--color-gray-50)',
                            borderRadius: 'var(--radius-lg)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--spacing-2)',
                          }}
                        >
                          <Paperclip size={16} className="text-muted" />
                          <div>
                            <p style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500 }}>
                              {att.original_filename}
                            </p>
                            <p className="text-muted" style={{ fontSize: 'var(--font-size-xs)' }}>
                              {(att.file_size / 1024).toFixed(1)} KB
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted text-center" style={{ padding: 'var(--spacing-8)' }}>
                      No attachments
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'activity' && (
                <div className="activity-list">
                  {request.activity_log.length > 0 ? (
                    request.activity_log.map((activity) => (
                      <ActivityItem key={activity.id} activity={activity} />
                    ))
                  ) : (
                    <p className="text-muted text-center" style={{ padding: 'var(--spacing-8)' }}>
                      No activity recorded
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="request-sidebar">
          {/* Status & Priority */}
          <div className="card">
            <div className="card-body">
              <div className="request-meta-item">
                <span className="request-meta-label">Status</span>
                {canEdit ? (
                  <select
                    className="form-select"
                    style={{ width: 'auto', padding: 'var(--spacing-1) var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}
                    value={request.status}
                    onChange={(e) => handleStatusChange(e.target.value as RequestStatus)}
                    disabled={updating}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className={`badge badge-${request.status.replace('_', '-')}`}>
                    {request.status.replace('_', ' ')}
                  </span>
                )}
              </div>

              <div className="request-meta-item">
                <span className="request-meta-label">Priority</span>
                {canEdit ? (
                  <select
                    className="form-select"
                    style={{ width: 'auto', padding: 'var(--spacing-1) var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}
                    value={request.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as Priority)}
                    disabled={updating}
                  >
                    {PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className={`badge badge-priority-${request.priority}`}>
                    {request.priority}
                  </span>
                )}
              </div>

              <div className="request-meta-item">
                <span className="request-meta-label">SLA Status</span>
                <span className={`badge badge-sla-${request.sla_status.replace('_', '-')}`}>
                  {request.sla_status.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title" style={{ fontSize: 'var(--font-size-base)' }}>
                Details
              </h3>
            </div>
            <div className="card-body">
              <div className="request-meta-item">
                <span className="request-meta-label">Category</span>
                <span className="request-meta-value">
                  {request.category?.name || '-'}
                </span>
              </div>

              <div className="request-meta-item">
                <span className="request-meta-label">Requester</span>
                <span className="request-meta-value">
                  {request.requester
                    ? `${request.requester.first_name} ${request.requester.last_name}`
                    : '-'}
                </span>
              </div>

              <div className="request-meta-item">
                <span className="request-meta-label">Assignee</span>
                {user.role === 'admin' ? (
                  <select
                    className="form-select"
                    style={{ width: 'auto', padding: 'var(--spacing-1) var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}
                    value={request.assignee_id || ''}
                    onChange={(e) => handleAssigneeChange(e.target.value)}
                    disabled={updating}
                  >
                    <option value="">Unassigned</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.first_name} {agent.last_name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="request-meta-value">
                    {request.assignee
                      ? `${request.assignee.first_name} ${request.assignee.last_name}`
                      : 'Unassigned'}
                  </span>
                )}
              </div>

              <div className="request-meta-item">
                <span className="request-meta-label">Due Date</span>
                <span className="request-meta-value">
                  {request.due_date
                    ? new Date(request.due_date).toLocaleDateString()
                    : '-'}
                </span>
              </div>

              <div className="request-meta-item">
                <span className="request-meta-label">Created</span>
                <span className="request-meta-value">
                  {new Date(request.created_at).toLocaleString()}
                </span>
              </div>

              <div className="request-meta-item">
                <span className="request-meta-label">Last Updated</span>
                <span className="request-meta-value">
                  {new Date(request.updated_at).toLocaleString()}
                </span>
              </div>

              {request.resolved_at && (
                <div className="request-meta-item">
                  <span className="request-meta-label">Resolved</span>
                  <span className="request-meta-value">
                    {new Date(request.resolved_at).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CommentItem({ comment }: { comment: Comment }) {
  const initials = comment.user
    ? `${comment.user.first_name[0]}${comment.user.last_name[0]}`
    : '??';

  return (
    <div className={`comment ${comment.comment_type === 'internal' ? 'internal' : ''}`}>
      <div className="comment-avatar">{initials}</div>
      <div className="comment-body">
        <div className="comment-header">
          <span className="comment-author">
            {comment.user
              ? `${comment.user.first_name} ${comment.user.last_name}`
              : 'Unknown'}
          </span>
          {comment.comment_type === 'internal' && (
            <span className="comment-badge">
              <Lock size={10} style={{ marginRight: 2 }} />
              Internal
            </span>
          )}
          <span className="comment-time">
            {new Date(comment.created_at).toLocaleString()}
          </span>
        </div>
        <p className="comment-content">{comment.content}</p>
      </div>
    </div>
  );
}

function ActivityItem({ activity }: { activity: ActivityLog }) {
  const getActivityIcon = () => {
    switch (activity.action) {
      case 'created':
        return <CheckCircle size={12} />;
      case 'status_changed':
        return <Clock size={12} />;
      case 'comment_added':
        return <MessageSquare size={12} />;
      default:
        return <Edit2 size={12} />;
    }
  };

  const getActivityText = () => {
    const userName = activity.user
      ? `${activity.user.first_name} ${activity.user.last_name}`
      : 'Someone';

    switch (activity.action) {
      case 'created':
        return (
          <>
            <strong>{userName}</strong> created this request
          </>
        );
      case 'status_changed':
        return (
          <>
            <strong>{userName}</strong> changed status from{' '}
            <span className="text-muted">{activity.old_value}</span> to{' '}
            <strong>{activity.new_value}</strong>
          </>
        );
      case 'priority_changed':
        return (
          <>
            <strong>{userName}</strong> changed priority from{' '}
            <span className="text-muted">{activity.old_value}</span> to{' '}
            <strong>{activity.new_value}</strong>
          </>
        );
      case 'assigned':
        return (
          <>
            <strong>{userName}</strong> assigned to <strong>{activity.new_value}</strong>
          </>
        );
      case 'comment_added':
        return (
          <>
            <strong>{userName}</strong> added a {activity.new_value}
          </>
        );
      default:
        return (
          <>
            <strong>{userName}</strong> {activity.action.replace('_', ' ')}
          </>
        );
    }
  };

  return (
    <div className="activity-item">
      <div className="activity-icon">{getActivityIcon()}</div>
      <div className="activity-content">
        <p className="activity-text">{getActivityText()}</p>
        <p className="activity-time">{new Date(activity.created_at).toLocaleString()}</p>
      </div>
    </div>
  );
}
