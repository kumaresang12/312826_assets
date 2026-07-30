import { useState, useEffect, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Calendar,
  User as UserIcon,
  Tag,
  AlertCircle,
  CheckCircle,
  Send,
  Star,
  MessageSquare,
  FileText,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import {
  getRequest,
  getComments,
  addComment,
  updateRequestStatus,
  assignRequest,
  addFeedback,
  getFeedback,
  getUsers,
} from '../api-client';
import type {
  User,
  RequestWithDetails,
  CommentWithUser,
  RequestStatus,
  RequestPriority,
  Feedback,
  CommentCreate,
} from '../types';

interface RequestDetailPageProps {
  user: User;
}

const STATUS_LABELS: Record<RequestStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

const PRIORITY_LABELS: Record<RequestPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

const STATUS_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  open: ['in_progress', 'pending', 'closed'],
  in_progress: ['pending', 'resolved', 'closed'],
  pending: ['in_progress', 'resolved', 'closed'],
  resolved: ['closed'],
  closed: [],
};

const PENDING_REASONS = [
  'Waiting for employee response',
  'Waiting for manager approval',
  'Waiting for external information',
  'Scheduled for later processing',
  'Other',
];

const RESOLUTION_TYPES = [
  'Resolved',
  'Information Provided',
  'Request Completed',
  'Escalated to Management',
  'No Action Required',
  'Duplicate',
];

function getStatusIcon(status: RequestStatus) {
  switch (status) {
    case 'open':
      return <Clock size={16} />;
    case 'in_progress':
      return <AlertTriangle size={16} />;
    case 'pending':
      return <AlertCircle size={16} />;
    case 'resolved':
      return <CheckCircle size={16} />;
    case 'closed':
      return <XCircle size={16} />;
  }
}

function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function RequestDetailPage({ user }: RequestDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [request, setRequest] = useState<RequestWithDetails | null>(null);
  const [comments, setComments] = useState<CommentWithUser[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Comment form
  const [commentContent, setCommentContent] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Status change modal
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState<RequestStatus | ''>('');
  const [statusComment, setStatusComment] = useState('');
  const [pendingReason, setPendingReason] = useState('');
  const [resolutionType, setResolutionType] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Assign modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  // Feedback form
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(0);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const isAgentOrAdmin = user.role === 'agent' || user.role === 'admin';
  const canEditRequest =
    isAgentOrAdmin ||
    (request?.requester_id === user.id && request?.status !== 'closed');

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      setIsLoading(true);
      setError('');

      try {
        const [reqData, commentsData] = await Promise.all([
          getRequest(id),
          getComments(id, isAgentOrAdmin),
        ]);

        setRequest(reqData);
        setComments(commentsData);

        // Load feedback if resolved and user is requester
        if (reqData.status === 'resolved' && reqData.requester_id === user.id) {
          try {
            const fb = await getFeedback(id);
            setFeedback(fb);
          } catch {
            // No feedback yet
          }
        }

        // Load agents if agent/admin
        if (isAgentOrAdmin) {
          const agentsList = await getUsers({ role: 'agent', status: 'active' });
          setAgents(agentsList);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load request');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [id, user.id, isAgentOrAdmin]);

  const handleSubmitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || !commentContent.trim()) return;

    setIsSubmittingComment(true);

    try {
      const data: CommentCreate = {
        content: commentContent.trim(),
        is_internal: isAgentOrAdmin ? isInternalNote : false,
      };

      await addComment(id, user.id, data);

      // Refresh comments
      const updatedComments = await getComments(id, isAgentOrAdmin);
      setComments(updatedComments);
      setCommentContent('');
      setIsInternalNote(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add comment');
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleStatusChange = async () => {
    if (!id || !newStatus || !statusComment.trim()) return;
    if (newStatus === 'pending' && !pendingReason) return;
    if (newStatus === 'resolved' && (!resolutionType || resolutionSummary.length < 20)) return;

    setIsUpdatingStatus(true);

    try {
      await updateRequestStatus(id, {
        status: newStatus,
        comment: statusComment,
        pending_reason: newStatus === 'pending' ? pendingReason : null,
      });

      // Refresh request and comments
      const [reqData, commentsData] = await Promise.all([
        getRequest(id),
        getComments(id, isAgentOrAdmin),
      ]);

      setRequest(reqData);
      setComments(commentsData);
      setShowStatusModal(false);
      resetStatusForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleAssign = async () => {
    if (!id || !selectedAgentId) return;

    setIsAssigning(true);

    try {
      await assignRequest(id, { agent_id: selectedAgentId });

      // Refresh request
      const reqData = await getRequest(id);
      setRequest(reqData);
      setShowAssignModal(false);
      setSelectedAgentId('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to assign request');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleClaim = async () => {
    if (!id) return;

    try {
      await assignRequest(id, { agent_id: user.id });
      const reqData = await getRequest(id);
      setRequest(reqData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to claim request');
    }
  };

  const handleSubmitFeedback = async () => {
    if (!id || feedbackRating === 0) return;

    setIsSubmittingFeedback(true);

    try {
      const fb = await addFeedback(id, user.id, {
        rating: feedbackRating,
        comment: feedbackComment || null,
      });

      setFeedback(fb);
      setShowFeedbackForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit feedback');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const resetStatusForm = () => {
    setNewStatus('');
    setStatusComment('');
    setPendingReason('');
    setResolutionType('');
    setResolutionSummary('');
  };

  const openStatusModal = (status: RequestStatus) => {
    setNewStatus(status);
    setShowStatusModal(true);
  };

  if (isLoading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  if (error && !request) {
    return (
      <div className="page-content">
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div
                className="empty-state-icon"
                style={{ backgroundColor: 'var(--color-danger-50)', color: 'var(--color-danger-600)' }}
              >
                <AlertCircle size={32} />
              </div>
              <h3 className="empty-state-title">Error Loading Request</h3>
              <p className="empty-state-description">{error}</p>
              <button className="btn btn-primary" onClick={() => navigate('/requests')}>
                Back to Requests
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!request) {
    return (
      <div className="page-content">
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <div className="empty-state-icon">
                <FileText size={32} />
              </div>
              <h3 className="empty-state-title">Request Not Found</h3>
              <p className="empty-state-description">
                The request you're looking for doesn't exist or you don't have permission to view it.
              </p>
              <button className="btn btn-primary" onClick={() => navigate('/requests')}>
                Back to Requests
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const availableTransitions = STATUS_TRANSITIONS[request.status];

  return (
    <div className="page-content">
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
          <button
            className="btn btn-secondary"
            onClick={() => navigate('/requests')}
            style={{ padding: 'var(--spacing-2)' }}
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
              {request.ticket_id}
              <span className={`badge badge-${request.status}`}>
                {getStatusIcon(request.status)}
                {STATUS_LABELS[request.status]}
              </span>
            </h1>
            <p className="page-subtitle">{request.subject}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="login-error" style={{ marginBottom: 'var(--spacing-4)' }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: 'var(--spacing-6)' }}>
        {/* Main content */}
        <div>
          {/* Description */}
          <div className="card" style={{ marginBottom: 'var(--spacing-4)' }}>
            <div className="card-header">
              <h3 className="card-title">Description</h3>
            </div>
            <div className="card-body">
              <p style={{ whiteSpace: 'pre-wrap' }}>{request.description}</p>
            </div>
          </div>

          {/* Resolution (if resolved) */}
          {request.resolution_summary && (
            <div className="card" style={{ marginBottom: 'var(--spacing-4)' }}>
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                  <CheckCircle size={18} style={{ color: 'var(--color-success-600)' }} />
                  Resolution
                </h3>
              </div>
              <div className="card-body">
                {request.resolution_type && (
                  <p style={{ marginBottom: 'var(--spacing-2)' }}>
                    <strong>Type:</strong> {request.resolution_type}
                  </p>
                )}
                <p style={{ whiteSpace: 'pre-wrap' }}>{request.resolution_summary}</p>
              </div>
            </div>
          )}

          {/* Feedback form for employees */}
          {request.status === 'resolved' &&
            request.requester_id === user.id &&
            !feedback && (
              <div className="card" style={{ marginBottom: 'var(--spacing-4)' }}>
                <div className="card-header">
                  <h3 className="card-title">Rate This Service</h3>
                </div>
                <div className="card-body">
                  {!showFeedbackForm ? (
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ marginBottom: 'var(--spacing-4)' }}>
                        How would you rate the service you received?
                      </p>
                      <button
                        className="btn btn-primary"
                        onClick={() => setShowFeedbackForm(true)}
                      >
                        Provide Feedback
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--spacing-2)', marginBottom: 'var(--spacing-4)' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRating(star)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              padding: 'var(--spacing-1)',
                            }}
                          >
                            <Star
                              size={32}
                              fill={star <= feedbackRating ? 'var(--color-warning-400)' : 'none'}
                              stroke={star <= feedbackRating ? 'var(--color-warning-400)' : 'var(--color-gray-400)'}
                            />
                          </button>
                        ))}
                      </div>
                      <div className="form-group">
                        <label className="form-label">Additional Comments (Optional)</label>
                        <textarea
                          className="form-textarea"
                          placeholder="Share your experience..."
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          maxLength={500}
                          rows={3}
                        />
                        <p className="form-hint">{feedbackComment.length}/500</p>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--spacing-2)' }}>
                        <button
                          className="btn btn-secondary"
                          onClick={() => setShowFeedbackForm(false)}
                        >
                          Cancel
                        </button>
                        <button
                          className="btn btn-primary"
                          onClick={handleSubmitFeedback}
                          disabled={feedbackRating === 0 || isSubmittingFeedback}
                        >
                          {isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

          {/* Existing feedback display */}
          {feedback && (
            <div className="card" style={{ marginBottom: 'var(--spacing-4)' }}>
              <div className="card-header">
                <h3 className="card-title">Your Feedback</h3>
              </div>
              <div className="card-body">
                <div style={{ display: 'flex', gap: 'var(--spacing-1)', marginBottom: 'var(--spacing-2)' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      size={20}
                      fill={star <= feedback.rating ? 'var(--color-warning-400)' : 'none'}
                      stroke={star <= feedback.rating ? 'var(--color-warning-400)' : 'var(--color-gray-400)'}
                    />
                  ))}
                </div>
                {feedback.comment && <p>{feedback.comment}</p>}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <MessageSquare size={18} style={{ marginRight: 'var(--spacing-2)' }} />
                Activity ({comments.length})
              </h3>
            </div>
            <div className="card-body">
              {comments.length === 0 ? (
                <p className="text-muted" style={{ textAlign: 'center', padding: 'var(--spacing-4)' }}>
                  No comments yet
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
                  {comments.map((comment) => (
                    <div
                      key={comment.id}
                      className={`comment ${comment.is_internal ? 'comment-internal' : ''}`}
                    >
                      <div className="comment-header">
                        <span className="comment-author">
                          {comment.user
                            ? `${comment.user.first_name} ${comment.user.last_name}`
                            : 'Unknown User'}
                          {comment.is_internal && (
                            <span className="badge badge-internal">Internal Note</span>
                          )}
                        </span>
                        <span className="comment-date">
                          {formatDateTime(comment.created_at)}
                        </span>
                      </div>
                      <p className="comment-content">{comment.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Add comment form */}
              {canEditRequest && request.status !== 'closed' && (
                <form
                  onSubmit={handleSubmitComment}
                  style={{ marginTop: 'var(--spacing-4)', borderTop: '1px solid var(--color-gray-200)', paddingTop: 'var(--spacing-4)' }}
                >
                  <div className="form-group">
                    <textarea
                      className="form-textarea"
                      placeholder="Add a comment..."
                      value={commentContent}
                      onChange={(e) => setCommentContent(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {isAgentOrAdmin && (
                      <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={isInternalNote}
                          onChange={(e) => setIsInternalNote(e.target.checked)}
                        />
                        <span className="text-muted">Internal note (not visible to employee)</span>
                      </label>
                    )}
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={!commentContent.trim() || isSubmittingComment}
                      style={{ marginLeft: 'auto' }}
                    >
                      <Send size={16} />
                      {isSubmittingComment ? 'Sending...' : 'Send'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          {/* Actions */}
          {isAgentOrAdmin && request.status !== 'closed' && (
            <div className="card" style={{ marginBottom: 'var(--spacing-4)' }}>
              <div className="card-header">
                <h3 className="card-title">Actions</h3>
              </div>
              <div className="card-body">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                  {!request.assigned_to_id && (
                    <button className="btn btn-primary" onClick={handleClaim}>
                      Claim Request
                    </button>
                  )}
                  <button
                    className="btn btn-secondary"
                    onClick={() => setShowAssignModal(true)}
                  >
                    {request.assigned_to_id ? 'Reassign' : 'Assign'}
                  </button>
                  {availableTransitions.length > 0 && (
                    <div style={{ borderTop: '1px solid var(--color-gray-200)', paddingTop: 'var(--spacing-3)', marginTop: 'var(--spacing-2)' }}>
                      <p className="text-muted" style={{ marginBottom: 'var(--spacing-2)', fontSize: 'var(--font-size-sm)' }}>
                        Change Status:
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-2)' }}>
                        {availableTransitions.map((status) => (
                          <button
                            key={status}
                            className={`btn btn-sm btn-${status === 'resolved' ? 'success' : 'secondary'}`}
                            onClick={() => openStatusModal(status)}
                          >
                            {STATUS_LABELS[status]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Details */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Details</h3>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div className="detail-item">
                  <span className="detail-label">
                    <Tag size={14} />
                    Category
                  </span>
                  <span className="detail-value">
                    {request.category?.name || 'Unknown'}
                    {request.subcategory && (
                      <span className="text-muted"> / {request.subcategory.name}</span>
                    )}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">
                    <AlertTriangle size={14} />
                    Priority
                  </span>
                  <span className={`badge badge-priority-${request.priority}`}>
                    {PRIORITY_LABELS[request.priority]}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">
                    <UserIcon size={14} />
                    Requester
                  </span>
                  <span className="detail-value">
                    {request.requester
                      ? `${request.requester.first_name} ${request.requester.last_name}`
                      : 'Unknown'}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">
                    <UserIcon size={14} />
                    Assigned To
                  </span>
                  <span className="detail-value">
                    {request.assigned_to
                      ? `${request.assigned_to.first_name} ${request.assigned_to.last_name}`
                      : 'Unassigned'}
                  </span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">
                    <Calendar size={14} />
                    Created
                  </span>
                  <span className="detail-value">{formatDateTime(request.created_at)}</span>
                </div>

                <div className="detail-item">
                  <span className="detail-label">
                    <Clock size={14} />
                    Last Updated
                  </span>
                  <span className="detail-value">{formatDateTime(request.updated_at)}</span>
                </div>

                {request.resolved_at && (
                  <div className="detail-item">
                    <span className="detail-label">
                      <CheckCircle size={14} />
                      Resolved
                    </span>
                    <span className="detail-value">{formatDateTime(request.resolved_at)}</span>
                  </div>
                )}

                {isAgentOrAdmin && (
                  <>
                    <div className="detail-item">
                      <span className="detail-label">
                        <Clock size={14} />
                        Response Due
                      </span>
                      <span className="detail-value">{formatDate(request.sla_response_due)}</span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">
                        <Clock size={14} />
                        Resolution Due
                      </span>
                      <span className="detail-value">{formatDate(request.sla_resolution_due)}</span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">
                        <AlertCircle size={14} />
                        SLA Status
                      </span>
                      <span className={`sla-indicator sla-${request.sla_status.replace('_', '-')}`}>
                        {request.sla_status === 'on_track' && 'On Track'}
                        {request.sla_status === 'at_risk' && 'At Risk'}
                        {request.sla_status === 'breached' && 'Breached'}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Status Change Modal */}
      {showStatusModal && (
        <div className="modal-overlay" onClick={() => setShowStatusModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                Change Status to {newStatus && STATUS_LABELS[newStatus]}
              </h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowStatusModal(false);
                  resetStatusForm();
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              {newStatus === 'pending' && (
                <div className="form-group">
                  <label className="form-label required">Pending Reason</label>
                  <select
                    className="form-select"
                    value={pendingReason}
                    onChange={(e) => setPendingReason(e.target.value)}
                  >
                    <option value="">Select a reason</option>
                    {PENDING_REASONS.map((reason) => (
                      <option key={reason} value={reason}>
                        {reason}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {newStatus === 'resolved' && (
                <>
                  <div className="form-group">
                    <label className="form-label required">Resolution Type</label>
                    <select
                      className="form-select"
                      value={resolutionType}
                      onChange={(e) => setResolutionType(e.target.value)}
                    >
                      <option value="">Select a type</option>
                      {RESOLUTION_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Resolution Summary</label>
                    <textarea
                      className="form-textarea"
                      placeholder="Describe how the request was resolved (min 20 characters)..."
                      value={resolutionSummary}
                      onChange={(e) => setResolutionSummary(e.target.value)}
                      rows={4}
                    />
                    <p className="form-hint">{resolutionSummary.length}/2000 (min 20)</p>
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label required">Comment</label>
                <textarea
                  className="form-textarea"
                  placeholder="Explain why you're changing the status..."
                  value={statusComment}
                  onChange={(e) => setStatusComment(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowStatusModal(false);
                  resetStatusForm();
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleStatusChange}
                disabled={
                  isUpdatingStatus ||
                  !statusComment.trim() ||
                  (newStatus === 'pending' && !pendingReason) ||
                  (newStatus === 'resolved' && (!resolutionType || resolutionSummary.length < 20))
                }
              >
                {isUpdatingStatus ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Assign Request</h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedAgentId('');
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select Agent</label>
                <select
                  className="form-select"
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                >
                  <option value="">Select an agent</option>
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.first_name} {agent.last_name} ({agent.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedAgentId('');
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleAssign}
                disabled={!selectedAgentId || isAssigning}
              >
                {isAssigning ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
