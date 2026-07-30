import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../App';
import {
  ArrowLeft,
  Clock,
  AlertCircle,
  CheckCircle,
  MessageSquare,
  Activity,
  Send,
  Eye,
  EyeOff,
  UserPlus,
  RefreshCw
} from 'lucide-react';
import {
  getRequest,
  getComments,
  getRequestActivity,
  createComment,
  changeRequestStatus,
  assignRequest,
  getUsers
} from '../api-client';
import type {
  ServiceRequest,
  Comment,
  ActivityLogEntry,
  User as UserType,
  RequestStatus
} from '../types';

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'pending-info', label: 'Pending Info' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
  { value: 'cancelled', label: 'Cancelled' },
];

function formatTimeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
}

function formatTimeRemaining(seconds: number | null): string {
  if (seconds === null || seconds < 0) return 'Breached';
  
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days}d ${hours % 24}h`;
  }
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
}

function getActivityIcon(action: string) {
  switch (action) {
    case 'created': return <CheckCircle size={16} />;
    case 'status_changed': return <RefreshCw size={16} />;
    case 'assigned': return <UserPlus size={16} />;
    case 'comment_added': return <MessageSquare size={16} />;
    case 'resolved': return <CheckCircle size={16} />;
    case 'closed': return <CheckCircle size={16} />;
    default: return <Activity size={16} />;
  }
}

function getActivityText(entry: ActivityLogEntry): string {
  const actorName = entry.actor ? `${entry.actor.first_name} ${entry.actor.last_name}` : 'System';
  
  switch (entry.action) {
    case 'created':
      return `${actorName} created this request`;
    case 'status_changed':
      return `${actorName} changed status to ${entry.details.new_status || 'unknown'}`;
    case 'priority_changed':
      return `${actorName} changed priority to ${entry.details.new_priority || 'unknown'}`;
    case 'assigned':
      return `${actorName} assigned to ${entry.details.assignee_name || 'someone'}`;
    case 'unassigned':
      return `${actorName} removed assignee`;
    case 'comment_added':
      return `${actorName} added a ${entry.details.comment_type || 'public'} comment`;
    case 'resolved':
      return `${actorName} resolved this request`;
    case 'closed':
      return `${actorName} closed this request`;
    case 'reopened':
      return `${actorName} reopened this request`;
    default:
      return `${actorName} performed ${entry.action}`;
  }
}

export default function RequestDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activity, setActivity] = useState<ActivityLogEntry[]>([]);
  const [agents, setAgents] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState<'comments' | 'activity'>('comments');
  const [commentType, setCommentType] = useState<'public' | 'internal'>('public');
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [newStatus, setNewStatus] = useState<RequestStatus | ''>('');
  const [newAssignee, setNewAssignee] = useState('');

  useEffect(() => {
    if (id) {
      loadRequest();
      loadAgents();
    }
  }, [id]);

  async function loadRequest() {
    if (!id) return;
    
    setLoading(true);
    try {
      const [reqData, commentsData, activityData] = await Promise.all([
        getRequest(id),
        getComments(id),
        getRequestActivity(id),
      ]);
      setRequest(reqData);
      setComments(commentsData);
      setActivity(activityData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load request');
    } finally {
      setLoading(false);
    }
  }

  async function loadAgents() {
    try {
      const data = await getUsers('agent');
      setAgents(data);
    } catch (err) {
      console.error('Failed to load agents:', err);
    }
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !commentText.trim()) return;

    setSubmittingComment(true);
    try {
      await createComment(id, {
        content: commentText.trim(),
        comment_type: commentType,
      });
      setCommentText('');
      await loadRequest();
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setSubmittingComment(false);
    }
  }

  async function handleStatusChange() {
    if (!id || !newStatus) return;

    try {
      await changeRequestStatus(id, newStatus);
      setShowStatusModal(false);
      setNewStatus('');
      await loadRequest();
    } catch (err) {
      console.error('Failed to change status:', err);
    }
  }

  async function handleAssign() {
    if (!id || !newAssignee) return;

    try {
      await assignRequest(id, newAssignee);
      setShowAssignModal(false);
      setNewAssignee('');
      await loadRequest();
    } catch (err) {
      console.error('Failed to assign request:', err);
    }
  }

  const canManage = user && (user.role === 'admin' || user.role === 'agent');
  const canViewInternal = user && (user.role === 'admin' || user.role === 'agent');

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
        <AlertCircle size={64} />
        <p className="empty-state-title">Request Not Found</p>
        <p className="empty-state-description">{error || 'The request you are looking for does not exist.'}</p>
        <Link to="/requests" className="btn btn-primary">Back to Requests</Link>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button className="btn btn-ghost" onClick={() => navigate(-1)}>
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="page-title">{request.title}</h1>
              <p className="page-subtitle">Request ID: {request.id.substring(0, 8)}</p>
            </div>
          </div>
          {canManage && (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(true)}>
                <UserPlus size={18} />
                Assign
              </button>
              <button className="btn btn-secondary" onClick={() => setShowStatusModal(true)}>
                <RefreshCw size={18} />
                Change Status
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="request-detail-layout">
        {/* Main Content */}
        <div className="request-main">
          {/* Description Card */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <div className="card-body">
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 'var(--line-height-relaxed)' }}>
                {request.description}
              </p>
            </div>
          </div>

          {/* Comments/Activity Tabs */}
          <div className="card">
            <div className="tabs" style={{ padding: '0 20px', marginBottom: 0 }}>
              <button
                className={`tab ${activeTab === 'comments' ? 'active' : ''}`}
                onClick={() => setActiveTab('comments')}
              >
                <MessageSquare size={16} style={{ marginRight: '6px' }} />
                Comments ({comments.length})
              </button>
              <button
                className={`tab ${activeTab === 'activity' ? 'active' : ''}`}
                onClick={() => setActiveTab('activity')}
              >
                <Activity size={16} style={{ marginRight: '6px' }} />
                Activity ({activity.length})
              </button>
            </div>

            <div className="card-body">
              {activeTab === 'comments' ? (
                <>
                  {/* Comment Form */}
                  {(canManage || user?.id === request.requester_id) && (
                    <form onSubmit={handleAddComment} className="comment-form" style={{ marginBottom: '24px' }}>
                      {canManage && (
                        <div className="comment-type-toggle">
                          <button
                            type="button"
                            className={`comment-type-btn ${commentType === 'public' ? 'active' : ''}`}
                            onClick={() => setCommentType('public')}
                          >
                            <Eye size={16} style={{ marginRight: '6px' }} />
                            Public Reply
                          </button>
                          <button
                            type="button"
                            className={`comment-type-btn ${commentType === 'internal' ? 'active' : ''}`}
                            onClick={() => setCommentType('internal')}
                          >
                            <EyeOff size={16} style={{ marginRight: '6px' }} />
                            Internal Note
                          </button>
                        </div>
                      )}
                      <textarea
                        className="form-textarea"
                        placeholder={commentType === 'internal' ? 'Add an internal note (only visible to agents)...' : 'Add a reply...'}
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        rows={3}
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={!commentText.trim() || submittingComment}
                        >
                          {submittingComment ? <div className="spinner" /> : <><Send size={16} /> Send</>}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Comments List */}
                  <div className="comment-thread">
                    {comments.length === 0 ? (
                      <div className="empty-state" style={{ padding: '40px' }}>
                        <MessageSquare size={48} />
                        <p className="empty-state-title">No comments yet</p>
                        <p className="empty-state-description">Be the first to add a comment.</p>
                      </div>
                    ) : (
                      comments
                        .filter(c => canViewInternal || c.comment_type === 'public')
                        .map(comment => {
                          const authorName = comment.author 
                            ? `${comment.author.first_name} ${comment.author.last_name}`
                            : 'Unknown';
                          const initials = comment.author
                            ? `${comment.author.first_name[0]}${comment.author.last_name[0]}`
                            : '?';

                          return (
                            <div key={comment.id} className="comment-card">
                              <div className="comment-avatar">{initials}</div>
                              <div className={`comment-body ${comment.comment_type === 'internal' ? 'internal' : ''}`}>
                                <div className="comment-header">
                                  <span className="comment-author">{authorName}</span>
                                  <span className="comment-time">{formatTimeAgo(comment.created_at)}</span>
                                  {comment.comment_type === 'internal' && (
                                    <span className="comment-badge">Internal</span>
                                  )}
                                </div>
                                <div className="comment-content">{comment.content}</div>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </>
              ) : (
                <div className="activity-list">
                  {activity.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px' }}>
                      <Activity size={48} />
                      <p className="empty-state-title">No activity yet</p>
                    </div>
                  ) : (
                    activity.map(entry => (
                      <div key={entry.id} className="activity-item">
                        <div className="activity-icon">{getActivityIcon(entry.action)}</div>
                        <div className="activity-content">
                          <span className="activity-text">{getActivityText(entry)}</span>
                          <span className="activity-time">{formatTimeAgo(entry.timestamp)}</span>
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
        <div className="request-sidebar">
          {/* Status & Priority */}
          <div className="request-info-card">
            <div className="request-info-header">
              <span className="request-info-title">Request Details</span>
            </div>
            <div className="request-info-body">
              <div className="info-row">
                <span className="info-label">Status</span>
                <span className={`status-badge ${request.status}`}>
                  {request.status.replace(/-/g, ' ')}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Priority</span>
                <span className={`priority-badge ${request.priority}`}>
                  {request.priority}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Category</span>
                <span className="info-value">{request.category?.name || '-'}</span>
              </div>
              {request.subcategory && (
                <div className="info-row">
                  <span className="info-label">Subcategory</span>
                  <span className="info-value">{request.subcategory.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* People */}
          <div className="request-info-card">
            <div className="request-info-header">
              <span className="request-info-title">People</span>
            </div>
            <div className="request-info-body">
              <div className="info-row">
                <span className="info-label">Requester</span>
                <span className="info-value">
                  {request.requester ? `${request.requester.first_name} ${request.requester.last_name}` : '-'}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Assignee</span>
                <span className="info-value">
                  {request.assignee ? `${request.assignee.first_name} ${request.assignee.last_name}` : (
                    <span style={{ color: 'var(--color-text-tertiary)' }}>Unassigned</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* SLA Info */}
          {request.sla && (
            <div className="request-info-card">
              <div className="request-info-header">
                <span className="request-info-title">SLA Status</span>
              </div>
              <div className="sla-info-card">
                <div className={`sla-time-remaining ${request.sla.resolution_status}`}>
                  {formatTimeRemaining(request.sla.time_remaining_seconds)}
                </div>
                <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
                  Time remaining
                </span>
                <div style={{ marginTop: '16px' }}>
                  <span className={`sla-badge ${request.sla.resolution_status}`}>
                    {request.sla.resolution_status.replace(/-/g, ' ')}
                  </span>
                </div>
                {request.sla.resolution_deadline && (
                  <div className="sla-deadline" style={{ marginTop: '12px' }}>
                    <Clock size={14} />
                    <span>Due: {new Date(request.sla.resolution_deadline).toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="request-info-card">
            <div className="request-info-header">
              <span className="request-info-title">Dates</span>
            </div>
            <div className="request-info-body">
              <div className="info-row">
                <span className="info-label">Created</span>
                <span className="info-value">{new Date(request.created_at).toLocaleString()}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Updated</span>
                <span className="info-value">{new Date(request.updated_at).toLocaleString()}</span>
              </div>
              {request.resolved_at && (
                <div className="info-row">
                  <span className="info-label">Resolved</span>
                  <span className="info-value">{new Date(request.resolved_at).toLocaleString()}</span>
                </div>
              )}
              {request.closed_at && (
                <div className="info-row">
                  <span className="info-label">Closed</span>
                  <span className="info-value">{new Date(request.closed_at).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Status Change Modal */}
      {showStatusModal && (
        <div className="modal-overlay open" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Change Status</h3>
              <button className="modal-close" onClick={() => setShowStatusModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <select
                className="form-select"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as RequestStatus)}
              >
                <option value="">Select new status...</option>
                {STATUS_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleStatusChange} disabled={!newStatus}>
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal-overlay open" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign Request</h3>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <select
                className="form-select"
                value={newAssignee}
                onChange={(e) => setNewAssignee(e.target.value)}
              >
                <option value="">Select assignee...</option>
                {agents.map(agent => (
                  <option key={agent.id} value={agent.id}>
                    {agent.first_name} {agent.last_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAssign} disabled={!newAssignee}>
                Assign
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
