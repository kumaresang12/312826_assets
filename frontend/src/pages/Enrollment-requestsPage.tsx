import React, { useState, useEffect } from 'react';
import { get_enrollment_requests, update_enrollment_request_status } from '../api-client';
import DataTable from '../components/DataTable';
import type { EnrollmentRequestResponse, EnrollmentRequestListParams } from '../types';
import { ENROLLMENT_REQUEST_STATUS_OPTIONS } from '../types';

export default function EnrollmentRequestsPage() {
  const [requests, setRequests] = useState<EnrollmentRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<EnrollmentRequestListParams>({});
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<EnrollmentRequestResponse | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    loadRequests();
  }, [filters]);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const response = await get_enrollment_requests(filters);
      setRequests(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (request: EnrollmentRequestResponse) => {
    setSelectedRequest(request);
    setAdminNotes('');
    setShowApproveModal(true);
  };

  const handleReject = async (request: EnrollmentRequestResponse) => {
    setSelectedRequest(request);
    setAdminNotes('');
    setShowRejectModal(true);
  };

  const submitApproval = async () => {
    if (!selectedRequest) return;
    
    try {
      const updatedRequest = await update_enrollment_request_status(selectedRequest.id, {
        status: 'approved',
        admin_notes: adminNotes,
      });
      setRequests(requests.map(r => r.id === updatedRequest.id ? updatedRequest : r));
      setShowApproveModal(false);
      setSelectedRequest(null);
      setAdminNotes('');
      setToast('Request approved successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const submitRejection = async () => {
    if (!selectedRequest) return;
    
    try {
      const updatedRequest = await update_enrollment_request_status(selectedRequest.id, {
        status: 'rejected',
        admin_notes: adminNotes,
      });
      setRequests(requests.map(r => r.id === updatedRequest.id ? updatedRequest : r));
      setShowRejectModal(false);
      setSelectedRequest(null);
      setAdminNotes('');
      setToast('Request rejected');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const columns = [
    { key: 'student_name' as keyof EnrollmentRequestResponse, header: 'Student' },
    { key: 'course_code' as keyof EnrollmentRequestResponse, header: 'Course Code' },
    { key: 'course_title' as keyof EnrollmentRequestResponse, header: 'Course Title' },
    {
      key: 'status' as keyof EnrollmentRequestResponse,
      header: 'Status',
      render: (value: string) => <span className={`badge badge-${value}`}>{value}</span>,
    },
    { key: 'created_at' as keyof EnrollmentRequestResponse, header: 'Created' },
    { key: 'reviewed_at' as keyof EnrollmentRequestResponse, header: 'Reviewed' },
    {
      key: 'id' as keyof EnrollmentRequestResponse,
      header: 'Actions',
      render: (_: string, row: EnrollmentRequestResponse) => (
        <div className="actions">
          {row.status === 'pending' && (
            <>
              <button className="btn btn-sm btn-primary" onClick={() => handleApprove(row)}>
                Approve
              </button>
              <button className="btn btn-sm btn-danger" onClick={() => handleReject(row)}>
                Reject
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Enrollment Requests</h1>
      </div>

      {error && <div className="error">{error}</div>}
      {toast && (
        <div className="toast">
          {toast}
          <button className="modal-close" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Status</label>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {ENROLLMENT_REQUEST_STATUS_OPTIONS.map(status => (
                  <div key={status} className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={filters.status?.includes(status) || false}
                      onChange={(e) => {
                        const currentStatuses = filters.status || [];
                        const newStatuses = e.target.checked
                          ? [...currentStatuses, status]
                          : currentStatuses.filter(s => s !== status);
                        setFilters({ ...filters, status: newStatuses.length > 0 ? newStatuses : undefined });
                      }}
                    />
                    <label>{status}</label>
                  </div>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Semester</label>
              <input
                type="text"
                className="form-input"
                value={filters.semester || ''}
                onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
                placeholder="Filter by semester..."
              />
            </div>
          </div>

          <DataTable
            data={requests}
            columns={columns}
            loading={loading}
            emptyMessage="No enrollment requests found"
          />
        </div>
      </div>

      {showApproveModal && selectedRequest && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Approve Request</h3>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form">
                <p>Approve enrollment request for {selectedRequest.student_name} in {selectedRequest.course_code}?</p>
                <div className="form-group">
                  <label className="form-label">Admin Notes</label>
                  <textarea
                    className="form-input"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Optional notes for the student..."
                    rows={3}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowApproveModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={submitApproval}>
                Approve Request
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectModal && selectedRequest && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Reject Request</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form">
                <p>Reject enrollment request for {selectedRequest.student_name} in {selectedRequest.course_code}?</p>
                <div className="form-group">
                  <label className="form-label">Reason for Rejection</label>
                  <textarea
                    className="form-input"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Please provide a reason for rejection..."
                    rows={3}
                    required
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={submitRejection} disabled={!adminNotes.trim()}>
                Reject Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}