import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  MessageSquare,
  FileText,
  Activity,
  Send,
  Paperclip,
} from 'lucide-react';
import { getRequestDetail, updateRequest, addComment, getAgents } from '../api-client';
import type {
  RequestDetail as RequestDetailType,
  User,
  RequestStatus,
  RequestPriority,
  CommentType,
} from '../types';

interface RequestDetailProps {
  user: User;
}

const statusLabels: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

const priorityLabels: Record<RequestPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export default function RequestDetail({ user }: RequestDetailProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<RequestDetailType | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'comments' | 'activity'>('comments');

  // Comment form
  const [commentText, setCommentText] = useState('');
  const [commentType, setCommentType] = useState<CommentType>('public');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Edit mode
  const [editingStatus, setEditingStatus] = useState(false);
  const [editingAssignee, setEditingAssignee] = useState(false);
  const [editingPriority, setEditingPriority] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [requestData, agentsData] = await Promise.all([
          getRequestDetail(id, user.role),
          getAgents(),
        ]);
        setRequest(requestData);
        setAgents(agentsData);
      } catch (error) {
        console.error('Failed to fetch request:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, user.role]);

  const handleStatusChange = async (newStatus: RequestStatus) => {
    if (!request) return;
    try {
      const updated = await updateRequest(request.id, { status: newStatus }, user.id);
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
      setEditingStatus(false);
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleAssigneeChange = async (assigneeId: string) => {
    if (!request) return;
    try {
      const updated = await updateRequest(
        request.id,
        { assignee_id: assigneeId || undefined },
        user.id
      );
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
      setEditingAssignee(false);
    } catch (error) {
      console.error('Failed to update assignee:', error);
    }
  };

  const handlePriorityChange = async (newPriority: RequestPriority) => {
    if (!request) return;
    try {
      const updated = await updateRequest(request.id, { priority: newPriority }, user.id);
      setRequest((prev) => (prev ? { ...prev, ...updated } : null));
      setEditingPriority(false);
    } catch (error) {
      console.error('Failed to update priority:', error);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request || !commentText.trim()) return;

    setSubmittingComment(true);
    try {
      const newComment = await addComment(
        request.id,
        { content: commentText, comment_type: commentType },
        user.id
      );
      setRequest((prev) =>
        prev ? { ...prev, comments: [...prev.comments, newComment] } : null
      );
      setCommentText('');
    } catch (error) {
      console.error('Failed to add comment:', error);
    } finally {
      setSubmittingComment(false);
    }
  };

  const getSLAStatus = () => {
    if (!request?.sla_resolution_due) return null;

    const now = new Date();
    const due = new Date(request.sla_resolution_due);
    const total = due.getTime() - new Date(request.created_at).getTime();
    const remaining = due.getTime() - now.getTime();
    const percentRemaining = (remaining / total) * 100;

    if (remaining <= 0) return { status: 'breached', label: 'SLA Breached', icon: XCircle };
    if (percentRemaining <= 25) return { status: 'breaching', label: 'SLA Breaching', icon: AlertTriangle };
    if (percentRemaining <= 50) return { status: 'at-risk', label: 'At Risk', icon: Clock };
    return { status: 'on-track', label: 'On Track', icon: CheckCircle };
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatTimeAgo = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <span className="spinner" style={{ width: 40, height: 40 }} />
      </div>
    );
  }

  if (!request) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Request not found</div>
        <button className="btn btn-primary" onClick={() => navigate('/all-requests')}>
          Back to Requests
        </button>
      </div>
    );
  }

  const sla = getSLAStatus();
  const canEdit = user.role === 'agent' || user.role === 'admin';
  const canAddInternalNote = user.role === 'agent' || user.role === 'admin';

  return (
    <div>
      {/* Header */}
      <div className="request-detail-header">
        <div className="request-detail-title">
          <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} />
            Back
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <h2 style={{ margin: 0 }}>{request.title}</h2>
          </div>
          <div className="request-detail-id">{request.ticket_id}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 'var(--space-6)' }}>
        {/* Main Content */}
        <div>
          {/* Info Card */}
          <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="card-body">
              <div className="request-info-grid">
                <div className="request-info-item">
                  <div className="request-info-label">Status</div>
                  {editingStatus && canEdit ? (
                    <select
                      className="form-select"
                      value={request.status}
                      onChange={(e) => handleStatusChange(e.target.value as RequestStatus)}
                      onBlur={() => setEditingStatus(false)}
                      autoFocus
                    >
                      {Object.entries(statusLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div
                      onClick={() => canEdit && setEditingStatus(true)}
                      style={{ cursor: canEdit ? 'pointer' : 'default' }}
                    >
                      <span className={`status-badge ${request.status}`}>
                        {statusLabels[request.status]}
                      </span>
                    </div>
                  )}
                </div>

                <div className="request-info-item">
                  <div className="request-info-label">Priority</div>
                  {editingPriority && canEdit ? (
                    <select
                      className="form-select"
                      value={request.priority}
                      onChange={(e) => handlePriorityChange(e.target.value as RequestPriority)}
                      onBlur={() => setEditingPriority(false)}
                      autoFocus
                    >
                      {Object.entries(priorityLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div
                      onClick={() => canEdit && setEditingPriority(true)}
                      style={{ cursor: canEdit ? 'pointer' : 'default' }}
                    >
                      <span className={`priority-badge ${request.priority}`}>
                        {priorityLabels[request.priority]}
                      </span>
                    </div>
                  )}
                </div>

                {sla && (
                  <div className="request-info-item">
                    <div className="request-info-label">SLA Status</div>
                    <div className={`sla-indicator ${sla.status}`}>
                      <sla.icon size={16} />
                      {sla.label}
                    </div>
                  </div>
                )}

                <div className="request-info-item">
                  <div className="request-info-label">Category</div>
                  <div className="request-info-value">
                    {request.category_name}
                    {request.sub_category_name && ` > ${request.sub_category_name}`}
                  </div>
                </div>

                <div className="request-info-item">
                  <div className="request-info-label">Requester</div>
                  <div className="request-info-value">
                    {request.requester_name}
                    <br />
                    <span className="text-xs text-tertiary">{request.requester_email}</span>
                  </div>
                </div>

                <div className="request-info-item">
                  <div className="request-info-label">Assignee</div>
                  {editingAssignee && canEdit ? (
                    <select
                      className="form-select"
                      value={request.assignee_id || ''}
                      onChange={(e) => handleAssigneeChange(e.target.value)}
                      onBlur={() => setEditingAssignee(false)}
                      autoFocus
                    >
                      <option value="">Unassigned</option>
                      {agents.map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div
                      onClick={() => canEdit && setEditingAssignee(true)}
                      style={{ cursor: canEdit ? 'pointer' : 'default' }}
                      className="request-info-value"
                    >
                      {request.assignee_name || 'Unassigned'}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <div className="card-body">
              <div className="description-content">{request.description}</div>
            </div>
          </div>

          {/* Comments & Activity */}
          <div className="card">
            <div className="tabs" style={{ padding: '0 var(--space-5)', marginBottom: 0 }}>
              <button
                className={`tab ${activeTab === 'comments' ? 'active' : ''}`}
                onClick={() => setActiveTab('comments')}
              >
                <MessageSquare size={16} />
                Comments
                <span className="tab-count">{request.comments.length}</span>
              </button>
              <button
                className={`tab ${activeTab === 'activity' ? 'active' : ''}`}
                onClick={() => setActiveTab('activity')}
              >
                <Activity size={16} />
                Activity
                <span className="tab-count">{request.activity_log.length}</span>
              </button>
            </div>

            <div className="card-body">
              {activeTab === 'comments' ? (
                <div className="comments-section">
                  <div className="comments-list">
                    {request.comments.length === 0 ? (
                      <div className="text-center text-secondary" style={{ padding: 'var(--space-6)' }}>
                        No comments yet
                      </div>
                    ) : (
                      request.comments.map((comment) => (
                        <div key={comment.id} className="comment-item">
                          <div className="comment-avatar">{getInitials(comment.author_name)}</div>
                          <div className="comment-content">
                            <div className="comment-header">
                              <span className="comment-author">{comment.author_name}</span>
                              <span className="comment-time">{formatTimeAgo(comment.created_at)}</span>
                              {comment.comment_type === 'internal' && (
                                <span className="comment-badge">Internal</span>
                              )}
                            </div>
                            <div
                              className={`comment-text ${
                                comment.comment_type === 'internal' ? 'internal' : ''
                              }`}
                            >
                              {comment.content}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Comment Form */}
                  <form className="comment-form" onSubmit={handleCommentSubmit}>
                    {canAddInternalNote && (
                      <div className="comment-type-toggle">
                        <label className="form-check">
                          <input
                            type="radio"
                            className="form-check-input"
                            checked={commentType === 'public'}
                            onChange={() => setCommentType('public')}
                          />
                          <span className="form-check-label">Public Reply</span>
                        </label>
                        <label className="form-check">
                          <input
                            type="radio"
                            className="form-check-input"
                            checked={commentType === 'internal'}
                            onChange={() => setCommentType('internal')}
                          />
                          <span className="form-check-label">Internal Note</span>
                        </label>
                      </div>
                    )}
                    <textarea
                      className="form-textarea"
                      placeholder="Write a comment..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      rows={3}
                    />
                    <div className="comment-form-actions">
                      <button type="button" className="btn btn-ghost btn-sm">
                        <Paperclip size={16} />
                        Attach
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={!commentText.trim() || submittingComment}
                      >
                        {submittingComment ? (
                          <span className="spinner" />
                        ) : (
                          <Send size={16} />
                        )}
                        Send
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="activity-log">
                  <div className="activity-list">
                    {request.activity_log.map((log) => (
                      <div key={log.id} className="activity-item">
                        <div className="activity-icon">
                          <Activity size={16} />
                        </div>
                        <div className="activity-content">
                          <div className="activity-text">
                            <strong>{log.user_name}</strong> {log.details || log.action}
                          </div>
                          <div className="activity-time">{formatDate(log.created_at)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Timestamps */}
          <div className="card" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                <div>
                  <div className="text-xs text-tertiary">Created</div>
                  <div className="text-sm">{formatDate(request.created_at)}</div>
                </div>
                <div>
                  <div className="text-xs text-tertiary">Last Updated</div>
                  <div className="text-sm">{formatDate(request.updated_at)}</div>
                </div>
                {request.resolved_at && (
                  <div>
                    <div className="text-xs text-tertiary">Resolved</div>
                    <div className="text-sm">{formatDate(request.resolved_at)}</div>
                  </div>
                )}
                {request.sla_resolution_due && (
                  <div>
                    <div className="text-xs text-tertiary">Resolution Due</div>
                    <div className="text-sm">{formatDate(request.sla_resolution_due)}</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Attachments */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Attachments</h3>
            </div>
            <div className="card-body">
              {request.attachments.length === 0 ? (
                <div className="text-center text-secondary text-sm">
                  No attachments
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {request.attachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)',
                        padding: 'var(--space-2)',
                        background: 'var(--color-surface-secondary)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <FileText size={16} />
                      <span className="text-sm truncate" style={{ flex: 1 }}>
                        {attachment.filename}
                      </span>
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
