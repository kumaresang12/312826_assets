import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_correction_requests, create_correction_request, approve_correction_request, reject_correction_request, get_attendance_records } from '../api-client';
import type { CorrectionRequestResponse, CorrectionRequestRequest, CorrectionRequestListParams, AttendanceResponse } from '../types';
import { CORRECTION_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';

function CorrectionsPage() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<CorrectionRequestResponse[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CorrectionRequestListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<CorrectionRequestResponse | null>(null);
  const [form, setForm] = useState<CorrectionRequestRequest>({
    attendance_id: '',
    requested_status: 'present',
    reason: '',
    supporting_documents: ''
  });
  const [adminNotes, setAdminNotes] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const loadRequests = async (params: CorrectionRequestListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_correction_requests(params);
      setRequests(response.requests);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadAttendanceRecords = async () => {
    try {
      const response = await get_attendance_records();
      setAttendanceRecords(response.records);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadRequests(filters);
  }, [filters]);

  useEffect(() => {
    loadAttendanceRecords();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newRequest = await create_correction_request(form);
      setRequests(prev => [...prev, newRequest]);
      setShowCreateModal(false);
      setForm({
        attendance_id: '',
        requested_status: 'present',
        reason: '',
        supporting_documents: ''
      });
      setToast('Correction request submitted successfully');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      const updatedRequest = await approve_correction_request(selectedRequest.id, adminNotes);
      setRequests(prev => prev.map(r => r.id === selectedRequest.id ? updatedRequest : r));
      setShowApproveModal(false);
      setSelectedRequest(null);
      setAdminNotes('');
      setToast('Correction request approved');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    try {
      const updatedRequest = await reject_correction_request(selectedRequest.id, adminNotes);
      setRequests(prev => prev.map(r => r.id === selectedRequest.id ? updatedRequest : r));
      setShowRejectModal(false);
      setSelectedRequest(null);
      setAdminNotes('');
      setToast('Correction request rejected');
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const openApproveModal = (request: CorrectionRequestResponse) => {
    setSelectedRequest(request);
    setAdminNotes('');
    setShowApproveModal(true);
  };

  const openRejectModal = (request: CorrectionRequestResponse) => {
    setSelectedRequest(request);
    setAdminNotes('');
    setShowRejectModal(true);
  };

  const columns: Column<CorrectionRequestResponse>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'class_name', header: 'Class' },
    {
      key: 'attendance_date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'original_status',
      header: 'Original Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'requested_status',
      header: 'Requested Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'pending' && (
            <>
              <button className="btn btn-sm btn-success" onClick={() => openApproveModal(row)}>
                Approve
              </button>
              <button className="btn btn-sm btn-danger" onClick={() => openRejectModal(row)}>
                Reject
              </button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Correction Requests</h1>
        <p className="page-subtitle">Manage attendance correction requests</p>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as any || undefined }))}
          >
            <option value="">All Statuses</option>
            {CORRECTION_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Submit Request
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading correction requests...</div>
      ) : (
        <DataTable data={requests} columns={columns} />
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Submit Correction Request</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Attendance Record *</label>
                  <select
                    className="form-select"
                    required
                    value={form.attendance_id}
                    onChange={(e) => setForm(prev => ({ ...prev, attendance_id: e.target.value }))}
                  >
                    <option value="">Select Attendance Record</option>
                    {attendanceRecords.map(record => (
                      <option key={record.id} value={record.id}>
                        {record.student_name} - {record.class_name} - {new Date(record.date).toLocaleDateString()} - {record.status}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Status *</label>
                  <select
                    className="form-select"
                    required
                    value={form.requested_status}
                    onChange={(e) => setForm(prev => ({ ...prev, requested_status: e.target.value as any }))}
                  >
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={form.reason}
                    onChange={(e) => setForm(prev => ({ ...prev, reason: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Supporting Documents</label>
                  <textarea
                    className="form-textarea"
                    value={form.supporting_documents}
                    onChange={(e) => setForm(prev => ({ ...prev, supporting_documents: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showApproveModal && (
        <div className="modal-overlay" onClick={() => setShowApproveModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Approve Request</h2>
              <button className="modal-close" onClick={() => setShowApproveModal(false)}>×</button>
            </div>
            <form onSubmit={handleApprove}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Admin Notes *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Enter approval notes..."
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowApproveModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-success">Approve</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Reject Request</h2>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <form onSubmit={handleReject}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Admin Notes *</label>
                  <textarea
                    className="form-textarea"
                    required
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Enter rejection reason..."
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setShowRejectModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger">Reject</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default CorrectionsPage;