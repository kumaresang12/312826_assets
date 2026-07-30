import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  FileText,
  Send,
  ChevronDown,
  User as UserIcon,
  Calendar,
  Download,
} from 'lucide-react';
import type { 
  User, 
  ServiceRequest, 
  Comment, 
  ActivityLog, 
  RequestStatus 
} from '../types';
import {
  getRequest,
  getComments,
  getActivityLogs,
  updateRequest,
  createComment,
  getUsers,
} from '../api-client';

interface RequestDetailProps {
  user: User;
}

const STATUS_OPTIONS: { value: RequestStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'pending', label: 'Pending' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

const STATUS_LABELS: Record<string, string> = {
  new: 'New',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function RequestDetail({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [commentText, setCommentText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [assigneeDropdownOpen, setAssigneeDropdownOpen] = useState(false);
  const [commentFilter, setCommentFilter] = useState<'all' | 'public' | 'internal'>('all');

  const canEdit = user.role === 'agent' || user.role === 'admin';

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        const [reqData, commentsData, logsData, usersData] = await Promise.all([
          getRequest(id),
          getComments(id),
          getActivityLogs(id),
          canEdit ? getUsers('agent') : Promise.resolve([]),
        ]);
        
        setRequest(reqData);
        setComments(commentsData);
        setActivityLogs(logsData);
        setAgents(usersData);
      } catch (err) {
        setError('Failed to load request details');
        console.error('Error loading request:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id, canEdit]);

  const handleStatusChange = async (newStatus: RequestStatus) => {
    if (!request || !canEdit) return;
    
    try {
      const updated = await updateRequest(request.id, { status: newStatus });
      setRequest(updated);
      setStatusDropdownOpen(false);
      
      // Refresh activity logs
      const logs = await getActivityLogs(request.id);
      setActivityLogs(logs);
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleAssigneeChange = async (assigneeId: string | null) => {
    if (!request || !canEdit) return;
    
    try {
      const updated = await updateRequest(request.id, { 
        assignee_id: assigneeId,
        status: assigneeId ? 'assigned' : request.status,
      });
      setRequest(updated);
      setAssigneeDropdownOpen(false);
      
      // Refresh activity logs
      const logs = await getActivityLogs(request.id);
      setActivityLogs(logs);
    } catch (err) {
      console.error('Failed to update assignee:', err);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request || !commentText.trim()) return;

    setIsSubmittingComment(true);
    try {
      const newComment = await createComment(request.id, {
        content: commentText.trim(),
        is_internal: isInternalNote,
      });
      setComments(prev => [newComment, ...prev]);
      setCommentText('');
      setIsInternalNote(false);
      
      // Refresh activity logs
      const logs = await getActivityLogs(request.id);
      setActivityLogs(logs);
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return formatDate(dateString);
  };

  const getSLAIndicator = () => {
    if (!request) return null;
    
    const slaStatus = request.sla_status;
    
    if (slaStatus === 'on_track') {
      return (
        <span className="badge badge-sla-on_track" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <CheckCircle size={14} />
          On Track
        </span>
      );
    } else if (slaStatus === 'at_risk') {
      return (
        <span className="badge badge-sla-at_risk" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <AlertTriangle size={14} />
          At Risk
        </span>
      );
    } else {
      return (
        <span className="badge badge-sla-breached" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <XCircle size={14} />
          Breached
        </span>
      );
    }
  };

  const filteredComments = comments.filter(comment => {
    if (commentFilter === 'all') return true;
    if (commentFilter === 'public') return !comment.is_internal;
    if (commentFilter === 'internal') return comment.is_internal;
    return true;
  }).filter(comment => {
    // Hide internal notes from employees
    if (comment.is_internal && user.role === 'employee') return false;
    return true;
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4rem' }}>
        <div className="spinner" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
        <XCircle size={48} style={{ color: 'var(--color-error)', marginBottom: 'var(--space-4)' }} />
        <h2 style={{ marginBottom: 'var(--space-2)' }}>Request Not Found</h2>
        <p style={{ color: 'var(--color-gray-500)', marginBottom: 'var(--space-6)' }}>
          {error || 'The request you are looking for does not exist.'}
        </p>
        <Link to="/requests" className="btn btn-primary">
          Back to All Requests
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="detail-header">
        <button className="detail-back" onClick={() => navigate('/requests')}>
          <ArrowLeft size={18} />
          Back to All Requests
        </button>
        <span className="detail-id">{request.id}</span>
      </div>

      {/* Title & Meta */}
      <h1 className="detail-title">{request.title}</h1>
      
      <div className="detail-meta">
        {/* Status Dropdown */}
        <div className="dropdown">
          <button
            className={`badge badge-status-${request.status}`}
            style={{ 
              cursor: canEdit ? 'pointer' : 'default',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
            onClick={() => canEdit && setStatusDropdownOpen(!statusDropdownOpen)}
          >
            {STATUS_LABELS[request.status] || request.status}
            {canEdit && <ChevronDown size={14} />}
          </button>
          
          {statusDropdownOpen && canEdit && (
            <>
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                onClick={() => setStatusDropdownOpen(false)}
              />
              <div className="dropdown-menu">
                {STATUS_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    className="dropdown-item"
                    onClick={() => handleStatusChange(opt.value)}
                  >
                    <span className={`badge badge-status-${opt.value}`}>
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <span className={`badge badge-priority-${request.priority}`}>
          {request.priority}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Clock size={16} style={{ color: 'var(--color-gray-500)' }} />
          {getSLAIndicator()}
        </div>
      </div>

      {/* Main Content */}
      <div className="detail-layout">
        {/* Left Column - Details */}
        <div className="detail-main">
          {/* Description */}
          <div className="detail-section">
            <h3 className="detail-section-title">Description</h3>
            <p className="detail-description">{request.description}</p>
          </div>

          {/* Category Info */}
          <div className="detail-section">
            <h3 className="detail-section-title">Category</h3>
            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
              <div>
                <div style={{ color: 'var(--color-gray-500)', fontSize: 'var(--font-size-sm)', marginBottom: '4px' }}>
                  Category
                </div>
                <div style={{ fontWeight: 500 }}>{request.category}</div>
              </div>
              <div>
                <div style={{ color: 'var(--color-gray-500)', fontSize: 'var(--font-size-sm)', marginBottom: '4px' }}>
                  Sub-category
                </div>
                <div style={{ fontWeight: 500 }}>{request.sub_category}</div>
              </div>
            </div>
          </div>

          {/* Attachments */}
          {request.attachments && request.attachments.length > 0 && (
            <div className="detail-section">
              <h3 className="detail-section-title">Attachments ({request.attachments.length})</h3>
              <div className="attachments-list">
                {request.attachments.map(attachment => (
                  <div key={attachment.id} className="attachment-item">
                    <div className="attachment-icon">
                      <FileText size={18} />
                    </div>
                    <div className="attachment-info">
                      <div className="attachment-name">{attachment.filename}</div>
                      <div className="attachment-size">
                        {(attachment.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                    <button className="btn btn-ghost btn-sm">
                      <Download size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="detail-section">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
              <h3 className="detail-section-title" style={{ marginBottom: 0 }}>
                Comments ({filteredComments.length})
              </h3>
              
              {canEdit && (
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  {['all', 'public', 'internal'].map(filter => (
                    <button
                      key={filter}
                      className={`btn btn-sm ${commentFilter === filter ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => setCommentFilter(filter as typeof commentFilter)}
                    >
                      {filter.charAt(0).toUpperCase() + filter.slice(1)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Comment Form */}
            <form onSubmit={handleSubmitComment} className="comment-form">
              <textarea
                className="comment-input"
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                disabled={isSubmittingComment}
              />
              <div className="comment-form-actions">
                {canEdit && (
                  <label className="comment-checkbox">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                    />
                    Internal note
                  </label>
                )}
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!commentText.trim() || isSubmittingComment}
                >
                  {isSubmittingComment ? (
                    <div className="spinner" />
                  ) : (
                    <>
                      <Send size={16} />
                      Post
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Comments List */}
            <div className="comments-list" style={{ marginTop: 'var(--space-4)' }}>
              {filteredComments.length === 0 ? (
                <p style={{ color: 'var(--color-gray-500)', textAlign: 'center', padding: 'var(--space-4)' }}>
                  No comments yet
                </p>
              ) : (
                filteredComments.map(comment => (
                  <div
                    key={comment.id}
                    className={`comment-item ${comment.is_internal ? 'internal' : ''}`}
                  >
                    <div className="comment-header">
                      <div className="comment-author">
                        <div className="user-avatar" style={{ width: 28, height: 28, fontSize: '11px' }}>
                          {comment.author.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <span className="comment-author-name">{comment.author.name}</span>
                        {comment.is_internal && (
                          <span className="comment-badge">Internal</span>
                        )}
                      </div>
                      <span className="comment-time">{formatRelativeTime(comment.created_at)}</span>
                    </div>
                    <div className="comment-content">{comment.content}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Sidebar */}
        <div className="detail-sidebar">
          {/* Request Info */}
          <div className="detail-section">
            <h3 className="detail-section-title">Details</h3>
            
            {/* Assignee */}
            <div className="detail-field">
              <span className="detail-field-label">Assignee</span>
              {canEdit ? (
                <div className="dropdown" style={{ position: 'relative' }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 8px' }}
                    onClick={() => setAssigneeDropdownOpen(!assigneeDropdownOpen)}
                  >
                    {request.assignee ? request.assignee.name : 'Unassigned'}
                    <ChevronDown size={14} />
                  </button>
                  
                  {assigneeDropdownOpen && (
                    <>
                      <div
                        style={{ position: 'fixed', inset: 0, zIndex: 99 }}
                        onClick={() => setAssigneeDropdownOpen(false)}
                      />
                      <div className="dropdown-menu" style={{ right: 0, left: 'auto' }}>
                        <button
                          className="dropdown-item"
                          onClick={() => handleAssigneeChange(null)}
                        >
                          Unassigned
                        </button>
                        {agents.map(agent => (
                          <button
                            key={agent.id}
                            className="dropdown-item"
                            onClick={() => handleAssigneeChange(agent.id)}
                          >
                            <div className="user-avatar" style={{ width: 24, height: 24, fontSize: '10px' }}>
                              {agent.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                            </div>
                            {agent.name}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <span className="detail-field-value">
                  {request.assignee ? request.assignee.name : 'Unassigned'}
                </span>
              )}
            </div>

            <div className="detail-field">
              <span className="detail-field-label">
                <UserIcon size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                Submitter
              </span>
              <span className="detail-field-value">{request.submitter.name}</span>
            </div>

            <div className="detail-field">
              <span className="detail-field-label">
                <Calendar size={14} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                Created
              </span>
              <span className="detail-field-value">{formatDateTime(request.created_at)}</span>
            </div>

            <div className="detail-field">
              <span className="detail-field-label">Updated</span>
              <span className="detail-field-value">{formatRelativeTime(request.updated_at)}</span>
            </div>

            {request.due_date && (
              <div className="detail-field">
                <span className="detail-field-label">Due Date</span>
                <span className="detail-field-value">{formatDate(request.due_date)}</span>
              </div>
            )}

            {request.resolved_at && (
              <div className="detail-field">
                <span className="detail-field-label">Resolved</span>
                <span className="detail-field-value">{formatDateTime(request.resolved_at)}</span>
              </div>
            )}
          </div>

          {/* SLA Info */}
          <div className="detail-section">
            <h3 className="detail-section-title">SLA</h3>
            <div className="detail-field">
              <span className="detail-field-label">Response Deadline</span>
              <span className="detail-field-value">
                {formatDateTime(request.sla_response_deadline)}
              </span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Resolution Deadline</span>
              <span className="detail-field-value">
                {formatDateTime(request.sla_resolution_deadline)}
              </span>
            </div>
          </div>

          {/* Activity Log */}
          <div className="detail-section">
            <h3 className="detail-section-title">Activity Log</h3>
            <div className="activity-list">
              {activityLogs.map(log => (
                <div key={log.id} className="activity-item">
                  <div className="activity-dot">
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-primary-500)' }} />
                  </div>
                  <div className="activity-content">
                    <div className="activity-text">
                      <span className="activity-actor">{log.actor.name}</span>
                      {' '}{log.action}
                    </div>
                    <div className="activity-time">{formatRelativeTime(log.created_at)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
