import { useState, useEffect } from 'react';
import { get_correction_requests, get_attendance_records, create_correction_request, update_correction_request } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { CorrectionRequestResponse, CorrectionRequestListParams, CorrectionRequestCreateRequest, CorrectionRequestUpdateRequest, AttendanceRecordResponse, CorrectionStatus, CorrectionType, CorrectionUpdateStatus } from '../types';
import { CORRECTION_STATUS_OPTIONS, CORRECTION_TYPE_OPTIONS, CORRECTION_UPDATE_STATUS_OPTIONS } from '../types';
function getStatusPillClass(status: CorrectionStatus): string {
  switch (status) {
    case 'pending': return 'pill pill-warning';
    case 'approved': return 'pill pill-success';
    case 'rejected': return 'pill pill-danger';
    default: return 'pill pill-gray';
  }
}
function formatTime(dateStr: string | null): string {
  if (!dateStr) return '--:--';
  return new Date(dateStr).toLocaleString();
}
export default function CorrectionRequestsPage() {
  const [requests, setRequests] = useState<CorrectionRequestResponse[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecordResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CorrectionRequestListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<CorrectionRequestResponse | null>(null);
  const [createForm, setCreateForm] = useState<Partial<CorrectionRequestCreateRequest>>({
    correction_type: 'check_in', reason: ''
  });
  const [reviewForm, setReviewForm] = useState<CorrectionRequestUpdateRequest>({ status: 'approved' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const employeeId = localStorage.getItem('employee_id');
  const role = localStorage.getItem('role') || 'employee';
  const canReview = role === 'manager' || role === 'hr_admin' || role === 'system_admin';
  const loadData = async (params: CorrectionRequestListParams) => {
    try {
      setLoading(true);
      const [reqRes, attRes] = await Promise.all([
        get_correction_requests({ ...params, page }),
        get_attendance_records({ employee_id: employeeId || undefined, page_size: 100 })
      ]);
      setRequests(reqRes.items);
      setTotal(reqRes.total);
      setTotalPages(reqRes.total_pages);
      setAttendanceRecords(attRes.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeId || !createForm.attendance_record_id) return;
    setSaving(true);
    try {
      await create_correction_request({
        employee_id: employeeId,
        attendance_record_id: createForm.attendance_record_id,
        correction_type: createForm.correction_type as CorrectionType,
        requested_time: createForm.requested_time || new Date().toISOString(),
        reason: createForm.reason || ''
      });
      setShowCreateModal(false);
      setCreateForm({ correction_type: 'check_in', reason: '' });
      loadData(filters);
      setToast({ type: 'success', message: 'Correction request created!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const handleApprove = async (req: CorrectionRequestResponse) => {
    if (!window.confirm('Approve this correction request?')) return;
    try {
      await update_correction_request(req.id, { status: 'approved' });
      loadData(filters);
      setToast({ type: 'success', message: 'Request approved!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
    setTimeout(() => setToast(null), 3000);
  };
  const openRejectModal = (req: CorrectionRequestResponse) => {
    setSelectedRequest(req);
    setReviewForm({ status: 'rejected', reviewer_notes: '' });
    setShowReviewModal(true);
  };
  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;
    setSaving(true);
    try {
      await update_correction_request(selectedRequest.id, reviewForm);
      setShowReviewModal(false);
      loadData(filters);
      setToast({ type: 'success', message: 'Request rejected!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };
  const columns: Column<CorrectionRequestResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'correction_type', header: 'Type', render: (v) => (v as string).replace('_', ' ') },
    { key: 'requested_check_in_time', header: 'Requested Time', render: (_, row) => formatTime(row.requested_check_in_time || row.requested_check_out_time) },
    { key: 'reason', header: 'Reason', render: (v) => <span title={v as string}>{((v as string) || '').slice(0, 30)}{((v as string) || '').length > 30 ? '...' : ''}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={getStatusPillClass(v as CorrectionStatus)}>{v as string}</span> },
    {
      key: 'id', header: 'Actions', render: (_, row) => {
        if (row.status !== 'pending' || !canReview) return '-';
        return (
          <div className="actions">
            <button className="btn btn-sm btn-success" onClick={() => handleApprove(row)}>Approve</button>
            <button className="btn btn-sm btn-danger" onClick={() => openRejectModal(row)}>Reject</button>
          </div>
        );
      }
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1>Correction Requests ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Request</button>
      </div>
      <div className="filters">
        <div className="form-group">
          <label>Status</label>
          <select
            value={filters.status || ''}
            onChange={(e) => { setFilters({ ...filters, status: e.target.value || undefined }); setPage(1); }}
          >
            <option value="">All</option>
            {CORRECTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : <DataTable data={requests} columns={columns} keyField="id" />}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Correction Request</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Attendance Record *</label>
                <select
                  required
                  value={createForm.attendance_record_id || ''}
                  onChange={(e) => setCreateForm({ ...createForm, attendance_record_id: e.target.value })}
                >
                  <option value="">Select...</option>
                  {attendanceRecords.map((r) => <option key={r.id} value={r.id}>{r.date} - {r.status}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Correction Type *</label>
                <select
                  required
                  value={createForm.correction_type || ''}
                  onChange={(e) => setCreateForm({ ...createForm, correction_type: e.target.value as CorrectionType })}
                >
                  {CORRECTION_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Requested Time *</label>
                <input
                  type="datetime-local"
                  required
                  value={createForm.requested_time || ''}
                  onChange={(e) => setCreateForm({ ...createForm, requested_time: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Reason *</label>
                <textarea
                  required
                  rows={3}
                  value={createForm.reason || ''}
                  onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Submitting...' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showReviewModal && selectedRequest && (
        <div className="modal-overlay" onClick={() => setShowReviewModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Reject Correction Request</h2>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleReject}>
              <div className="form-group">
                <label>Reviewer Notes</label>
                <textarea
                  rows={3}
                  value={reviewForm.reviewer_notes || ''}
                  onChange={(e) => setReviewForm({ ...reviewForm, reviewer_notes: e.target.value || null })}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger" disabled={saving}>{saving ? 'Rejecting...' : 'Reject'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}