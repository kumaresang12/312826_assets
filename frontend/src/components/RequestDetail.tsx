import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  User,
  Tag,
  Calendar,
  AlertCircle,
  Send,
  Lock,
  MessageSquare,
  History,
} from 'lucide-react';
import type { RequestWithDetails, Comment, Activity, User as UserType, RequestStatus, RequestPriority } from '../types';
import { getRequest, updateRequest, listComments, createComment, listActivities, listUsers, getCurrentUser } from '../api-client';

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<RequestWithDetails | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [agents, setAgents] = useState<UserType[]>([]);
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'comments' | 'activity'>('comments');

  const [newComment, setNewComment] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [requestData, commentsData, activitiesData, agentsData, userData] = await Promise.all([
          getRequest(id),
          listComments(id),
          listActivities(id),
          listUsers('agent'),
          getCurrentUser(),
        ]);
        setRequest(requestData);
        setComments(commentsData);
        setActivities(activitiesData);
        setAgents(agentsData);
        setCurrentUser(userData);
      } catch (error) {
        console.error('Failed to fetch request:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const handleStatusChange = async (status: RequestStatus) => {
    if (!id || !request) return;
    try {
      await updateRequest(id, { status });
      const refreshedRequest = await getRequest(id);
      setRequest(refreshedRequest);
      // Refresh activities
      const activitiesData = await listActivities(id);
      setActivities(activitiesData);
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleAssignmentChange = async (assignedToId: string) => {
    if (!id || !request) return;
    try {
      await updateRequest(id, { assigned_to_id: assignedToId || undefined });
      const refreshedRequest = await getRequest(id);
      setRequest(refreshedRequest);
      // Refresh activities
      const activitiesData = await listActivities(id);
      setActivities(activitiesData);
    } catch (error) {
      console.error('Failed to update assignment:', error);
    }
  };

  const handlePriorityChange = async (priority: RequestPriority) => {
    if (!id || !request) return;
    try {
      await updateRequest(id, { priority });
      const refreshedRequest = await getRequest(id);
      setRequest(refreshedRequest);
      // Refresh activities
      const activitiesData = await listActivities(id);
      setActivities(activitiesData);
    } catch (error) {
      console.error('Failed to update priority:', error);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !newComment.trim()) return;

    setSubmittingComment(true);
    try {
      const comment = await createComment(id, {
        content: newComment,
        is_internal: isInternalComment,
      });
      setComments([...comments, comment]);
      setNewComment('');
      setIsInternalComment(false);
      // Refresh activities
      const activitiesData = await listActivities(id);
      setActivities(activitiesData);
    } catch (error) {
      console.error('Failed to add comment:', error);
    } finally {
      setSubmittingComment(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateStr);
  };

  const formatStatusLabel = (status: string) => {
    return status.replace('_', ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const isAgentOrAdmin = currentUser?.role === 'agent' || currentUser?.role === 'admin';

  const statusOptions: RequestStatus[] = ['open', 'in_progress', 'pending', 'resolved', 'closed'];
  const priorityOptions: RequestPriority[] = ['low', 'medium', 'high', 'critical'];

  if (loading) {
    return (
      <>
        <div className="page-header">
          <div>
            <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm">
              <ArrowLeft size={16} />
              Back
            </button>
          </div>
        </div>
        <div className="page-content">
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p className="loading-text">Loading request...</p>
          </div>
        </div>
      </>
    );
  }

  if (!request) {
    return (
      <>
        <div className="page-header">
          <div>
            <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm">
              <ArrowLeft size={16} />
              Back
            </button>
          </div>
        </div>
        <div className="page-content">
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertCircle />
            </div>
            <p className="empty-state-title">Request not found</p>
            <p className="empty-state-text">The request you're looking for doesn't exist or has been deleted.</p>
            <button className="btn btn-primary" onClick={() => navigate('/requests')}>
              Back to Requests
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 'var(--spacing-2)' }}
          >
            <ArrowLeft size={16} />
            Back
          </button>
          <div className="request-header">
            <div>
              <h1 className="request-title">{request.subject}</h1>
              <div className="request-meta">
                <span className="request-id">{request.request_number}</span>
                <span className={`badge badge-${request.status}`}>
                  {formatStatusLabel(request.status)}
                </span>
                <span className={`badge badge-${request.priority}`}>
                  {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                </span>
                <span className={`badge badge-${request.sla_status}`}>
                  {formatStatusLabel(request.sla_status)}
                </span>
              </div>
            </div>
          </div>
        </div>
        {isAgentOrAdmin && (
          <div className="page-actions">
            <select
              className="form-select"
              value={request.status}
              onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleStatusChange(e.target.value as RequestStatus)}
              style={{ minWidth: '150px' }}
            >
              {statusOptions.map((s: RequestStatus) => (
                <option key={s} value={s}>{formatStatusLabel(s)}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="page-content">
        <div className="request-detail-layout">
          {/* Main Content */}
          <div className="request-detail-main">
            {/* Description Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Description</h3>
              </div>
              <div className="card-body">
                <p className="request-description">{request.description}</p>
              </div>
            </div>

            {/* Comments & Activity Tabs */}
            <div className="card">
              <div className="tabs">
                <button
                  className={`tab ${activeTab === 'comments' ? 'active' : ''}`}
                  onClick={() => setActiveTab('comments')}
                >
                  <MessageSquare size={16} style={{ marginRight: 'var(--spacing-2)' }} />
                  Comments ({comments.length})
                </button>
                <button
                  className={`tab ${activeTab === 'activity' ? 'active' : ''}`}
                  onClick={() => setActiveTab('activity')}
                >
                  <History size={16} style={{ marginRight: 'var(--spacing-2)' }} />
                  Activity ({activities.length})
                </button>
              </div>

              <div className="card-body">
                {activeTab === 'comments' && (
                  <>
                    <div className="comments-list">
                      {comments.map((comment: Comment) => (
                        <div key={comment.id} className="comment-item">
                          <div className="comment-avatar">
                            {comment.author
                              ? getInitials(comment.author.first_name, comment.author.last_name)
                              : '?'}
                          </div>
                          <div className={`comment-content ${comment.is_internal ? 'internal' : ''}`}>
                            <div className="comment-header">
                              <span className="comment-author">
                                {comment.author
                                  ? `${comment.author.first_name} ${comment.author.last_name}`
                                  : 'Unknown'}
                              </span>
                              <span className="comment-time">{formatRelativeTime(comment.created_at)}</span>
                              {comment.is_internal && (
                                <span className="comment-internal-badge">
                                  <Lock size={12} /> Internal
                                </span>
                              )}
                            </div>
                            <p className="comment-text">{comment.content}</p>
                          </div>
                        </div>
                      ))}
                      {comments.length === 0 && (
                        <p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--spacing-4)' }}>
                          No comments yet. Be the first to comment!
                        </p>
                      )}
                    </div>

                    {/* Comment Form */}
                    <form onSubmit={handleCommentSubmit} className="comment-form">
                      <div className="form-group">
                        <textarea
                          className="form-textarea"
                          placeholder="Add a comment..."
                          value={newComment}
                          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNewComment(e.target.value)}
                          rows={3}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        {isAgentOrAdmin && (
                          <label className="form-checkbox-group">
                            <input
                              type="checkbox"
                              className="form-checkbox"
                              checked={isInternalComment}
                              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIsInternalComment(e.target.checked)}
                            />
                            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-600)' }}>
                              <Lock size={14} style={{ marginRight: 'var(--spacing-1)', verticalAlign: 'middle' }} />
                              Internal note (only visible to agents)
                            </span>
                          </label>
                        )}
                        {!isAgentOrAdmin && <div />}
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={!newComment.trim() || submittingComment}
                        >
                          {submittingComment ? (
                            <>
                              <span className="loading-spinner" style={{ width: '16px', height: '16px' }}></span>
                              Sending...
                            </>
                          ) : (
                            <>
                              <Send size={16} />
                              Send
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </>
                )}

                {activeTab === 'activity' && (
                  <div className="activity-list">
                    {activities.map((activity: Activity) => (
                      <div key={activity.id} className="activity-item">
                        <div className="activity-icon">
                          <History size={14} />
                        </div>
                        <div className="activity-content">
                          <p className="activity-text">
                            <strong>
                              {activity.performed_by
                                ? `${activity.performed_by.first_name} ${activity.performed_by.last_name}`
                                : 'System'}
                            </strong>{' '}
                            {activity.description}
                          </p>
                          <p className="activity-time">{formatRelativeTime(activity.created_at)}</p>
                        </div>
                      </div>
                    ))}
                    {activities.length === 0 && (
                      <p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--spacing-4)' }}>
                        No activity recorded yet.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="request-detail-sidebar">
            {/* Details Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Details</h3>
              </div>
              <div className="card-body">
                <div className="detail-field">
                  <span className="detail-field-label">
                    <User size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                    Requester
                  </span>
                  <span className="detail-field-value">
                    {request.requester
                      ? `${request.requester.first_name} ${request.requester.last_name}`
                      : 'Unknown'}
                  </span>
                </div>

                <div className="detail-field">
                  <span className="detail-field-label">
                    <Tag size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                    Category
                  </span>
                  <span className="detail-field-value">{request.category?.name || '-'}</span>
                </div>

                <div className="detail-field">
                  <span className="detail-field-label">
                    <AlertCircle size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                    Priority
                  </span>
                  {isAgentOrAdmin ? (
                    <select
                      className="form-select"
                      value={request.priority}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handlePriorityChange(e.target.value as RequestPriority)}
                      style={{ width: 'auto', padding: 'var(--spacing-1) var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}
                    >
                      {priorityOptions.map((p: RequestPriority) => (
                        <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                      ))}
                    </select>
                  ) : (
                    <span className={`badge badge-${request.priority}`}>
                      {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)}
                    </span>
                  )}
                </div>

                <div className="detail-field">
                  <span className="detail-field-label">
                    <User size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                    Assigned To
                  </span>
                  {isAgentOrAdmin ? (
                    <select
                      className="form-select"
                      value={request.assigned_to_id || ''}
                      onChange={(e: React.ChangeEvent<HTMLSelectElement>) => handleAssignmentChange(e.target.value)}
                      style={{ width: 'auto', padding: 'var(--spacing-1) var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}
                    >
                      <option value="">Unassigned</option>
                      {agents.map((a: UserType) => (
                        <option key={a.id} value={a.id}>{a.first_name} {a.last_name}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="detail-field-value">
                      {request.assigned_to
                        ? `${request.assigned_to.first_name} ${request.assigned_to.last_name}`
                        : 'Unassigned'}
                    </span>
                  )}
                </div>

                <div className="detail-field">
                  <span className="detail-field-label">
                    <Calendar size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                    Created
                  </span>
                  <span className="detail-field-value">{formatDate(request.created_at)}</span>
                </div>

                <div className="detail-field">
                  <span className="detail-field-label">
                    <Clock size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                    Last Updated
                  </span>
                  <span className="detail-field-value">{formatDate(request.updated_at)}</span>
                </div>

                {request.due_date && (
                  <div className="detail-field">
                    <span className="detail-field-label">
                      <Calendar size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                      Due Date
                    </span>
                    <span className="detail-field-value">{formatDate(request.due_date)}</span>
                  </div>
                )}

                {request.resolved_at && (
                  <div className="detail-field">
                    <span className="detail-field-label">
                      <Clock size={14} style={{ marginRight: 'var(--spacing-2)', verticalAlign: 'middle' }} />
                      Resolved
                    </span>
                    <span className="detail-field-value">{formatDate(request.resolved_at)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* SLA Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">SLA Status</h3>
              </div>
              <div className="card-body">
                <div style={{ textAlign: 'center' }}>
                  <span
                    className={`badge badge-${request.sla_status}`}
                    style={{ fontSize: 'var(--font-size-base)', padding: 'var(--spacing-2) var(--spacing-4)' }}
                  >
                    {formatStatusLabel(request.sla_status)}
                  </span>
                  {request.sla_breach && (
                    <p style={{ color: 'var(--color-danger-600)', marginTop: 'var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}>
                      <AlertCircle size={14} style={{ marginRight: 'var(--spacing-1)', verticalAlign: 'middle' }} />
                      SLA has been breached
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
