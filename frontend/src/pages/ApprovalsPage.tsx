import { useState, useEffect } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock4,
  AlertCircle,
  X,
  Check,
} from 'lucide-react';
import type { User, LeaveRequest, LeaveStatus } from '../types';
import { getTeamRequests, getLeaveRequests, updateLeaveRequest } from '../api-client';

interface ApprovalsPageProps {
  user: User;
}

type TabType = 'pending' | 'approved' | 'rejected';

export function ApprovalsPage({ user }: ApprovalsPageProps) {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState<TabType>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRequests, setSelectedRequests] = useState<Set<string>>(new Set());
  const [showActionModal, setShowActionModal] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [comment, setComment] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [singleRequest, setSingleRequest] = useState<LeaveRequest | null>(null);

  const itemsPerPage = 10;

  useEffect(() => {
    loadRequests();
  }, [user.id, user.role]);

  useEffect(() => {
    filterRequests();
  }, [requests, activeTab, searchQuery]);

  const loadRequests = async () => {
    setIsLoading(true);
    try {
      let data: LeaveRequest[];
      if (user.role === 'hr_admin') {
        // HR can see all requests
        data = await getLeaveRequests({});
      } else {
        // Manager sees team requests
        data = await getTeamRequests(user.id);
      }
      setRequests(data);
    } catch (error) {
      console.error('Failed to load requests:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterRequests = () => {
    let filtered = [...requests];

    // Filter by tab status
    if (activeTab === 'pending') {
      filtered = filtered.filter((r) => r.status === 'pending');
    } else if (activeTab === 'approved') {
      filtered = filtered.filter((r) => r.status === 'approved');
    } else if (activeTab === 'rejected') {
      filtered = filtered.filter((r) => r.status === 'rejected');
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.id.toLowerCase().includes(query) ||
          r.user_name.toLowerCase().includes(query) ||
          r.leave_type_name.toLowerCase().includes(query)
      );
    }

    setFilteredRequests(filtered);
    setCurrentPage(1);
    setSelectedRequests(new Set());
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const ids = new Set(paginatedRequests.map((r) => r.id));
      setSelectedRequests(ids);
    } else {
      setSelectedRequests(new Set());
    }
  };

  const handleSelectRequest = (requestId: string) => {
    const newSelected = new Set(selectedRequests);
    if (newSelected.has(requestId)) {
      newSelected.delete(requestId);
    } else {
      newSelected.add(requestId);
    }
    setSelectedRequests(newSelected);
  };

  const handleSingleAction = (request: LeaveRequest, action: 'approve' | 'reject') => {
    setSingleRequest(request);
    setActionType(action);
    setComment('');
    setShowActionModal(true);
  };

  const handleBulkAction = (action: 'approve' | 'reject') => {
    setSingleRequest(null);
    setActionType(action);
    setComment('');
    setShowActionModal(true);
  };

  const processAction = async () => {
    if (actionType === 'reject' && !comment.trim()) {
      return; // Require comment for rejection
    }

    setIsProcessing(true);

    try {
      const requestIds = singleRequest
        ? [singleRequest.id]
        : Array.from(selectedRequests);

      const status: LeaveStatus = actionType === 'approve' ? 'approved' : 'rejected';

      await Promise.all(
        requestIds.map((id) =>
          updateLeaveRequest(id, { status, approver_comment: comment || undefined }, user.id)
        )
      );

      // Update local state
      setRequests((prev) =>
        prev.map((r) =>
          requestIds.includes(r.id)
            ? { ...r, status, approver_id: user.id, approver_comment: comment || null }
            : r
        )
      );

      setShowActionModal(false);
      setSingleRequest(null);
      setSelectedRequests(new Set());
      setComment('');
    } catch (error) {
      console.error('Failed to process action:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const getTimeSinceSubmission = (createdAt: string) => {
    const created = new Date(createdAt);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) return `${diffDays}d ago`;
    return `${diffHours}h ago`;
  };

  const isOverdue = (createdAt: string) => {
    const created = new Date(createdAt);
    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    return diffHours >= 48;
  };

  const formatDateRange = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };

    if (start.getTime() === end.getTime()) {
      return start.toLocaleDateString('en-US', { ...options, year: 'numeric' });
    }
    return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', { ...options, year: 'numeric' })}`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle size={16} />;
      case 'rejected':
        return <XCircle size={16} />;
      default:
        return <Clock4 size={16} />;
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Pagination
  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRequests = filteredRequests.slice(startIndex, startIndex + itemsPerPage);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const approvedCount = requests.filter((r) => r.status === 'approved').length;
  const rejectedCount = requests.filter((r) => r.status === 'rejected').length;

  if (isLoading) {
    return (
      <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        {/* Tabs */}
        <div className="tabs" style={{ padding: '0 16px' }}>
          <button
            className={`tab ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            Pending ({pendingCount})
          </button>
          <button
            className={`tab ${activeTab === 'approved' ? 'active' : ''}`}
            onClick={() => setActiveTab('approved')}
          >
            Approved ({approvedCount})
          </button>
          <button
            className={`tab ${activeTab === 'rejected' ? 'active' : ''}`}
            onClick={() => setActiveTab('rejected')}
          >
            Rejected ({rejectedCount})
          </button>
        </div>

        {/* Filters & Bulk Actions */}
        <div className="card-body" style={{ borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div className="search-input-wrapper" style={{ minWidth: '250px', flex: 1, maxWidth: '400px' }}>
              <Search size={20} className="search-icon" />
              <input
                type="text"
                className="form-input search-input"
                placeholder="Search by name, ID, or type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {activeTab === 'pending' && selectedRequests.size > 0 && (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => handleBulkAction('approve')}
                >
                  <Check size={16} />
                  Approve ({selectedRequests.size})
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => handleBulkAction('reject')}
                >
                  <X size={16} />
                  Reject ({selectedRequests.size})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Table */}
        {filteredRequests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertCircle size={32} />
            </div>
            <h3 className="empty-state-title">No {activeTab} requests</h3>
            <p className="empty-state-description">
              {activeTab === 'pending'
                ? 'All caught up! No requests waiting for your approval.'
                : `No ${activeTab} requests to display.`}
            </p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    {activeTab === 'pending' && (
                      <th style={{ width: '40px' }}>
                        <input
                          type="checkbox"
                          checked={selectedRequests.size === paginatedRequests.length && paginatedRequests.length > 0}
                          onChange={handleSelectAll}
                        />
                      </th>
                    )}
                    <th>Employee</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Days</th>
                    <th>Reason</th>
                    {activeTab === 'pending' ? (
                      <>
                        <th>Waiting</th>
                        <th>Actions</th>
                      </>
                    ) : (
                      <th>Status</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {paginatedRequests.map((request) => (
                    <tr key={request.id}>
                      {activeTab === 'pending' && (
                        <td>
                          <input
                            type="checkbox"
                            checked={selectedRequests.has(request.id)}
                            onChange={() => handleSelectRequest(request.id)}
                          />
                        </td>
                      )}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div className="on-leave-avatar" style={{ width: '32px', height: '32px', fontSize: '12px' }}>
                            {getInitials(request.user_name)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 500 }}>{request.user_name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
                              {request.user_department}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{request.leave_type_name}</td>
                      <td>{formatDateRange(request.start_date, request.end_date)}</td>
                      <td>{request.days}</td>
                      <td>
                        <span
                          style={{
                            display: 'block',
                            maxWidth: '200px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={request.reason}
                        >
                          {request.reason}
                        </span>
                      </td>
                      {activeTab === 'pending' ? (
                        <>
                          <td>
                            <span
                              style={{
                                color: isOverdue(request.created_at) ? 'var(--color-error-500)' : 'var(--text-secondary)',
                                fontWeight: isOverdue(request.created_at) ? 500 : 400,
                              }}
                            >
                              {getTimeSinceSubmission(request.created_at)}
                              {isOverdue(request.created_at) && ' ⚠️'}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="btn btn-success btn-sm"
                                onClick={() => handleSingleAction(request, 'approve')}
                              >
                                <Check size={14} />
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => handleSingleAction(request, 'reject')}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <td>
                          <span className={`badge badge-${request.status}`}>
                            {getStatusIcon(request.status)}
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <span className="pagination-info">
                  Showing {startIndex + 1} to{' '}
                  {Math.min(startIndex + itemsPerPage, filteredRequests.length)} of{' '}
                  {filteredRequests.length} requests
                </span>
                <div className="pagination-controls">
                  <button
                    className="pagination-btn"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        className={`pagination-btn ${currentPage === pageNum ? 'active' : ''}`}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    className="pagination-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(currentPage + 1)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Action Modal */}
      {showActionModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">
                {actionType === 'approve' ? 'Approve' : 'Reject'} Leave Request
                {!singleRequest && selectedRequests.size > 1 && `s (${selectedRequests.size})`}
              </h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowActionModal(false);
                  setSingleRequest(null);
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {singleRequest && (
                <div
                  style={{
                    marginBottom: '16px',
                    padding: '12px',
                    backgroundColor: 'var(--bg-secondary)',
                    borderRadius: '8px',
                  }}
                >
                  <p><strong>Employee:</strong> {singleRequest.user_name}</p>
                  <p><strong>Type:</strong> {singleRequest.leave_type_name}</p>
                  <p><strong>Dates:</strong> {formatDateRange(singleRequest.start_date, singleRequest.end_date)}</p>
                  <p><strong>Days:</strong> {singleRequest.days}</p>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">
                  Comment {actionType === 'reject' && <span style={{ color: 'var(--color-error-500)' }}>*</span>}
                </label>
                <textarea
                  className="form-input form-textarea"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    actionType === 'approve'
                      ? 'Add an optional comment...'
                      : 'Please provide a reason for rejection...'
                  }
                  rows={3}
                />
                {actionType === 'reject' && !comment.trim() && (
                  <span className="form-error">
                    <AlertCircle size={14} />
                    Comment is required for rejection
                  </span>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowActionModal(false);
                  setSingleRequest(null);
                }}
                disabled={isProcessing}
              >
                Cancel
              </button>
              <button
                className={`btn ${actionType === 'approve' ? 'btn-success' : 'btn-danger'}`}
                onClick={processAction}
                disabled={isProcessing || (actionType === 'reject' && !comment.trim())}
              >
                {isProcessing ? (
                  <>
                    <span className="spinner" />
                    Processing...
                  </>
                ) : (
                  <>
                    {actionType === 'approve' ? <Check size={16} /> : <X size={16} />}
                    {actionType === 'approve' ? 'Approve' : 'Reject'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
