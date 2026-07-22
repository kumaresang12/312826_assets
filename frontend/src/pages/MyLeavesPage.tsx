import { useState, useEffect } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  Clock4,
  Ban,
  AlertCircle,
  X,
} from 'lucide-react';
import type { User, LeaveRequest, LeaveBalance, LeaveStatus } from '../types';
import { getLeaveRequests, getLeaveBalances, cancelLeaveRequest } from '../api-client';

interface MyLeavesPageProps {
  user: User;
}

export function MyLeavesPage({ user }: MyLeavesPageProps) {
  const [requests, setRequests] = useState<LeaveRequest[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedStatus, setSelectedStatus] = useState<LeaveStatus | ''>('');
  const [selectedType, setSelectedType] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const itemsPerPage = 10;
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear - 1, currentYear - 2];

  useEffect(() => {
    loadData();
  }, [user.id, selectedYear]);

  useEffect(() => {
    filterRequests();
  }, [requests, selectedStatus, selectedType, searchQuery]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [requestsData, balancesData] = await Promise.all([
        getLeaveRequests({ user_id: user.id, year: selectedYear }),
        getLeaveBalances(user.id, selectedYear),
      ]);

      setRequests(requestsData);
      setBalances(balancesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterRequests = () => {
    let filtered = [...requests];

    if (selectedStatus) {
      filtered = filtered.filter((r) => r.status === selectedStatus);
    }

    if (selectedType) {
      filtered = filtered.filter((r) => r.leave_type_id === selectedType);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.id.toLowerCase().includes(query) ||
          r.leave_type_name.toLowerCase().includes(query) ||
          r.reason.toLowerCase().includes(query)
      );
    }

    setFilteredRequests(filtered);
    setCurrentPage(1);
  };

  const handleCancelRequest = async () => {
    if (!selectedRequest) return;

    setIsCancelling(true);
    try {
      await cancelLeaveRequest(selectedRequest.id, user.id);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === selectedRequest.id ? { ...r, status: 'cancelled' as LeaveStatus } : r
        )
      );
      setShowCancelModal(false);
      setSelectedRequest(null);
    } catch (error) {
      console.error('Failed to cancel request:', error);
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle size={16} />;
      case 'rejected':
        return <XCircle size={16} />;
      case 'cancelled':
        return <Ban size={16} />;
      default:
        return <Clock4 size={16} />;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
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

  const getBalanceColor = (used: number, total: number) => {
    const percentage = (used / total) * 100;
    if (percentage >= 90) return 'danger';
    if (percentage >= 70) return 'warning';
    return '';
  };

  // Pagination
  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedRequests = filteredRequests.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const uniqueLeaveTypes = Array.from(
    new Set(requests.map((r) => JSON.stringify({ id: r.leave_type_id, name: r.leave_type_name })))
  ).map((s) => JSON.parse(s));

  if (isLoading) {
    return (
      <div className="loading-overlay" style={{ position: 'relative', minHeight: '400px' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }} />
      </div>
    );
  }

  return (
    <div>
      {/* Leave Balances */}
      <div className="section">
        <h3 className="section-title mb-4">Leave Balances ({selectedYear})</h3>
        <div className="balance-grid">
          {balances
            .filter((b) => b.total_entitlement < 999)
            .map((balance) => (
              <div key={balance.id} className="balance-card">
                <div className="balance-header">
                  <span className="balance-title">{balance.leave_type_name}</span>
                  <span className="balance-value">
                    {balance.used}/{balance.total_entitlement}
                  </span>
                </div>
                <div className="balance-bar">
                  <div
                    className={`balance-bar-fill ${getBalanceColor(
                      balance.used,
                      balance.total_entitlement
                    )}`}
                    style={{
                      width: `${Math.min(
                        (balance.used / balance.total_entitlement) * 100,
                        100
                      )}%`,
                    }}
                  />
                </div>
                <div className="balance-remaining">
                  {balance.remaining} days remaining
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Leave Requests */}
      <div className="section">
        <h3 className="section-title mb-4">My Leave Requests</h3>
        <div className="card">
          {/* Filters */}
          <div className="card-body" style={{ borderBottom: '1px solid var(--border-light)' }}>
            <div className="filters">
              <select
                className="form-input form-select filter-select"
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>

              <select
                className="form-input form-select filter-select"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
              >
                <option value="">All Types</option>
                {uniqueLeaveTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>

              <select
                className="form-input form-select filter-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as LeaveStatus | '')}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>

              <div className="search-input-wrapper">
                <Search size={20} className="search-icon" />
                <input
                  type="text"
                  className="form-input search-input"
                  placeholder="Search by ID, type, or reason..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Table */}
          {filteredRequests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <AlertCircle size={32} />
              </div>
              <h3 className="empty-state-title">No leave requests found</h3>
              <p className="empty-state-description">
                {requests.length === 0
                  ? 'You haven\'t applied for any leave yet.'
                  : 'Try adjusting your filters.'}
              </p>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Request ID</th>
                      <th>Type</th>
                      <th>Dates</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th>Submitted</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRequests.map((request) => (
                      <tr key={request.id}>
                        <td>
                          <span style={{ fontWeight: 500 }}>{request.id}</span>
                        </td>
                        <td>{request.leave_type_name}</td>
                        <td>{formatDateRange(request.start_date, request.end_date)}</td>
                        <td>{request.days}</td>
                        <td>
                          <span className={`badge badge-${request.status}`}>
                            {getStatusIcon(request.status)}
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </span>
                        </td>
                        <td>{formatDate(request.created_at)}</td>
                        <td>
                          {request.status === 'pending' && (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setShowCancelModal(true);
                              }}
                            >
                              Cancel
                            </button>
                          )}
                          {request.status !== 'pending' && request.approver_comment && (
                            <span
                              className="text-secondary"
                              style={{ fontSize: '12px' }}
                              title={request.approver_comment}
                            >
                              View comment
                            </span>
                          )}
                        </td>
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
      </div>

      {/* Cancel Confirmation Modal */}
      {showCancelModal && selectedRequest && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Cancel Leave Request</h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCancelModal(false);
                  setSelectedRequest(null);
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to cancel this leave request?</p>
              <div
                style={{
                  marginTop: '16px',
                  padding: '12px',
                  backgroundColor: 'var(--bg-secondary)',
                  borderRadius: '8px',
                }}
              >
                <p>
                  <strong>Request ID:</strong> {selectedRequest.id}
                </p>
                <p>
                  <strong>Type:</strong> {selectedRequest.leave_type_name}
                </p>
                <p>
                  <strong>Dates:</strong>{' '}
                  {formatDateRange(selectedRequest.start_date, selectedRequest.end_date)}
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowCancelModal(false);
                  setSelectedRequest(null);
                }}
                disabled={isCancelling}
              >
                Keep Request
              </button>
              <button
                className="btn btn-danger"
                onClick={handleCancelRequest}
                disabled={isCancelling}
              >
                {isCancelling ? (
                  <>
                    <span className="spinner" />
                    Cancelling...
                  </>
                ) : (
                  'Yes, Cancel Request'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
