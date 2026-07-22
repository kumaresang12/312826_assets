/**
 * Request Detail Screen Component
 * Shows full request details, comments, activity log, and allows status updates
 */

import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  User as UserIcon,
  Tag,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  MessageSquare,
  Activity,
  Paperclip,
  Send,
} from 'lucide-react';
import type { ServiceRequest, Agent, User, RequestStatus, Priority } from '../types';
import { getRequest, getAgents, updateRequest, addComment } from '../api-client';

interface RequestDetailProps {
  user: User;
}

const priorityBadgeClass: Record<string, string> = {
  'Low': 'badge-low',
  'Medium': 'badge-medium',
  'High': 'badge-high',
  'Critical': 'badge-critical',
};

const statusBadgeClass: Record<string, string> = {
  'New': 'badge-new',
  'In Progress': 'badge-in-progress',
  'Pending': 'badge-pending',
  'Resolved': 'badge-resolved',
  'Closed': 'badge-closed',
};

const slaBadgeClass: Record<string, string> = {
  'On Track': 'badge-sla-on-track',
  'At Risk': 'badge-sla-at-risk',
  'Breached': 'badge-sla-breached',
};

const slaIcons: Record<string, typeof CheckCircle> = {
  'On Track': CheckCircle,
  'At Risk': AlertCircle,
  'Breached': XCircle,
};

export default function RequestDetail({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  
  // Comment form
  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (id) {
      loadRequest();
      loadAgents();
    }
  }, [id]);

  const loadRequest = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getRequest(id);
      setRequest(data);
    } catch (error) {
      console.error('Failed to load request:', error);
    } finally {
      setLoading(false);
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

  const handleStatusChange = async (status: RequestStatus) => {
    if (!id || !request) return;
    setUpdating(true);
    try {
      const updated = await updateRequest(id, { status }, user.id);
      setRequest(updated);
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handlePriorityChange = async (priority: Priority) => {
    if (!id || !request) return;
    setUpdating(true);
    try {
      const updated = await updateRequest(id, { priority }, user.id);
      setRequest(updated);
    } catch (error) {
      console.error('Failed to update priority:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handleAssigneeChange = async (assigneeId: string) => {
    if (!id || !request) return;
    setUpdating(true);
    try {
      const updated = await updateRequest(id, { assignee_id: assigneeId || null }, user.id);
      setRequest(updated);
    } catch (error) {
      console.error('Failed to update assignee:', error);
    } finally {
      setUpdating(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !commentText.trim()) return;
    
    setSubmittingComment(true);
    try {
      await addComment(id, { content: commentText, is_internal: isInternal }, user.id);
      setCommentText('');
      setIsInternal(false);
      loadRequest(); // Reload to get updated comments
    } catch (error) {
      console.error('Failed to add comment:', error);
    } finally {
      setSubmittingComment(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatShortDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const canEdit = user.role === 'agent' || user.role === 'admin';
  const canSeeInternal = user.role === 'agent' || user.role === 'admin';

  // Filter comments for employees
  const visibleComments = canSeeInternal 
    ? request?.comments || []
    : (request?.comments || []).filter(c => !c.is_internal);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '400px' }}>
        <div className="loading-spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="card">
        <div className="empty-state">
          <h2 className="empty-state-title">Request not found</h2>
          <p className="empty-state-message">The request you're looking for doesn't exist or has been deleted.</p>
          <Link to={user.role === 'employee' ? '/my-requests' : '/requests'} className="btn btn-primary">
            Go Back
          </Link>
        </div>
      </div>
    );
  }

  const SLAIcon = slaIcons[request.sla_status];

  return (
    <div>
      <Link 
        to={user.role === 'employee' ? '/my-requests' : '/requests'} 
        className="back-link"
      >
        <ArrowLeft size={18} />
        Back to {user.role === 'employee' ? 'My Requests' : 'All Requests'}
      </Link>

      <div className="detail-layout">
        {/* Main Content */}
        <div className="detail-main">
          {/* Request Header */}
          <div className="detail-section">
            <div className="detail-section-body">
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
                <div>
                  <span style={{ 
                    fontSize: 'var(--font-size-sm)', 
                    color: 'var(--color-primary-600)', 
                    fontWeight: 600,
                    marginBottom: 'var(--space-2)',
                    display: 'block',
                  }}>
                    {request.id}
                  </span>
                  <h1 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, marginBottom: 'var(--space-3)' }}>
                    {request.title}
                  </h1>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <UserIcon size={14} />
                      {request.requester_name}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <Calendar size={14} />
                      {formatDate(request.created_at)}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                      <Tag size={14} />
                      {request.category} &gt; {request.sub_category}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <span className={`badge ${statusBadgeClass[request.status]}`}>{request.status}</span>
                  <span className={`badge ${priorityBadgeClass[request.priority]}`}>{request.priority}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="detail-section">
            <div className="detail-section-header">Description</div>
            <div className="detail-section-body">
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 'var(--line-height-relaxed)' }}>
                {request.description}
              </p>
            </div>
          </div>

          {/* Attachments */}
          {request.attachments.length > 0 && (
            <div className="detail-section">
              <div className="detail-section-header">
                Attachments ({request.attachments.length})
              </div>
              <div className="detail-section-body">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                  {request.attachments.map(att => (
                    <div 
                      key={att.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        padding: 'var(--space-2) var(--space-3)',
                        background: 'var(--color-gray-50)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--font-size-sm)',
                      }}
                    >
                      <Paperclip size={14} />
                      <span>{att.filename}</span>
                      <span style={{ color: 'var(--color-text-muted)' }}>({att.size})</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="detail-section">
            <div className="detail-section-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <MessageSquare size={18} />
                Comments ({visibleComments.length})
              </span>
            </div>
            <div className="detail-section-body">
              {visibleComments.length > 0 ? (
                <div className="comment-list">
                  {visibleComments.map(comment => (
                    <div key={comment.id} className={`comment-item ${comment.is_internal ? 'internal' : ''}`}>
                      <div className="comment-header">
                        <div className="comment-author">
                          <div className="comment-avatar">
                            {getInitials(comment.author_name)}
                          </div>
                          <span className="comment-author-name">{comment.author_name}</span>
                          {comment.is_internal && (
                            <span className="badge badge-pending" style={{ marginLeft: 'var(--space-2)' }}>
                              Internal Note
                            </span>
                          )}
                        </div>
                        <span className="comment-time">{formatDate(comment.created_at)}</span>
                      </div>
                      <div className="comment-content">
                        {comment.content}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 'var(--space-6)' }}>
                  No comments yet
                </p>
              )}

              {/* Comment Form */}
              <form onSubmit={handleAddComment} className="comment-form">
                <div className="form-group">
                  <label className="form-label">Add Comment</label>
                  <textarea
                    className="form-textarea"
                    placeholder="Type your comment here..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    disabled={submittingComment}
                    style={{ minHeight: '100px' }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  {canSeeInternal && (
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        className="checkbox-input"
                        checked={isInternal}
                        onChange={(e) => setIsInternal(e.target.checked)}
                        disabled={submittingComment}
                      />
                      Mark as Internal Note (visible to agents only)
                    </label>
                  )}
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submittingComment || !commentText.trim()}
                    style={{ marginLeft: 'auto' }}
                  >
                    {submittingComment ? (
                      <span className="loading-spinner" />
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
          </div>

          {/* Activity Log */}
          <div className="detail-section">
            <div className="detail-section-header">
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <Activity size={18} />
                Activity Log
              </span>
            </div>
            <div className="detail-section-body">
              <div className="activity-list">
                {request.activity_log
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .map(activity => (
                    <div key={activity.id} className="activity-item">
                      <div className="activity-icon">
                        <Clock size={16} />
                      </div>
                      <div className="activity-content">
                        <div className="activity-description">{activity.description}</div>
                        <div className="activity-time">{formatDate(activity.created_at)}</div>
                      </div>
                    </div>
                  ))
                }
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="detail-sidebar">
          {/* Status */}
          <div className="detail-section">
            <div className="detail-section-body">
              <div className="detail-field">
                <div className="detail-field-label">Status</div>
                {canEdit ? (
                  <select
                    className="form-select"
                    value={request.status}
                    onChange={(e) => handleStatusChange(e.target.value as RequestStatus)}
                    disabled={updating}
                  >
                    <option value="New">New</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Pending">Pending</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                ) : (
                  <span className={`badge ${statusBadgeClass[request.status]}`}>{request.status}</span>
                )}
              </div>

              <div className="detail-field">
                <div className="detail-field-label">Priority</div>
                {canEdit ? (
                  <select
                    className="form-select"
                    value={request.priority}
                    onChange={(e) => handlePriorityChange(e.target.value as Priority)}
                    disabled={updating}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                ) : (
                  <span className={`badge ${priorityBadgeClass[request.priority]}`}>{request.priority}</span>
                )}
              </div>

              <div className="detail-field">
                <div className="detail-field-label">Assignee</div>
                {canEdit ? (
                  <select
                    className="form-select"
                    value={request.assignee_id || ''}
                    onChange={(e) => handleAssigneeChange(e.target.value)}
                    disabled={updating}
                  >
                    <option value="">Unassigned</option>
                    {agents.map(agent => (
                      <option key={agent.id} value={agent.id}>{agent.name}</option>
                    ))}
                  </select>
                ) : (
                  <div className="detail-field-value">
                    {request.assignee_name || 'Unassigned'}
                  </div>
                )}
              </div>

              {request.due_date && (
                <div className="detail-field">
                  <div className="detail-field-label">Due Date</div>
                  <div className="detail-field-value">{formatShortDate(request.due_date)}</div>
                </div>
              )}

              <div className="detail-field">
                <div className="detail-field-label">SLA Status</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <span className={`badge ${slaBadgeClass[request.sla_status]}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
                    <SLAIcon size={12} />
                    {request.sla_status}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Request Info */}
          <div className="detail-section">
            <div className="detail-section-body">
              <div className="detail-field">
                <div className="detail-field-label">Requester</div>
                <div className="detail-field-value">{request.requester_name}</div>
              </div>

              <div className="detail-field">
                <div className="detail-field-label">Created</div>
                <div className="detail-field-value">{formatShortDate(request.created_at)}</div>
              </div>

              <div className="detail-field">
                <div className="detail-field-label">Last Updated</div>
                <div className="detail-field-value">{formatShortDate(request.updated_at)}</div>
              </div>

              <div className="detail-field">
                <div className="detail-field-label">Category</div>
                <div className="detail-field-value">{request.category}</div>
              </div>

              <div className="detail-field">
                <div className="detail-field-label">Sub-Category</div>
                <div className="detail-field-value">{request.sub_category}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
