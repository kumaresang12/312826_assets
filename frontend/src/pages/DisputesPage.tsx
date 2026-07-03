import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { AttendanceDispute, CreateDisputeRequest, DisputesListParams, DISPUTE_STATUS_OPTIONS, ATTENDANCE_STATUS_OPTIONS } from '../types';
import { get_disputes, create_dispute, update_dispute } from '../api-client';

function DisputesPage() {
  const [disputes, setDisputes] = useState<AttendanceDispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DisputesListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectingDispute, setRejectingDispute] = useState<AttendanceDispute | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resolving, setResolving] = useState<string | null>(null);
  const [form, setForm] = useState<CreateDisputeRequest>({
    attendance_record_id: '',
    student_id: '',
    dispute_reason: ''
  });
  const [rejectNotes, setRejectNotes] = useState('');

  useEffect(() => {
    loadDisputes();
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadDisputes = async () => {
    try {
      setLoading(true);
      const response = await get_disputes(filters);
      setDisputes(response.disputes);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const newDispute = await create_dispute(form);
      setDisputes(prev => [newDispute, ...prev]);
      setShowCreateModal(false);
      setForm({
        attendance_record_id: '',
        student_id: '',
        dispute_reason: ''
      });
      setToast('Dispute created successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async (dispute: AttendanceDispute) => {
    if (!window.confirm('Are you sure you want to approve this dispute?')) return;
    try {
      setResolving(dispute.id);
      const updated = await update_dispute(dispute.id, {
        status: 'approved',
        resolved_by: 'System Admin'
      });
      setDisputes(prev => prev.map(d => d.id === updated.id ? updated : d));
      setToast('Dispute approved successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setResolving(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingDispute) return;
    try {
      setSaving(true);
      const updated = await update_dispute(rejectingDispute.id, {
        status: 'rejected',
        resolution_notes: rejectNotes,
        resolved_by: 'System Admin'
      });
      setDisputes(prev => prev.map(d => d.id === updated.id ? updated : d));
      setShowRejectModal(false);
      setRejectingDispute(null);
      setRejectNotes('');
      setToast('Dispute rejected');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const openRejectModal = (dispute: AttendanceDispute) => {
    setRejectingDispute(dispute);
    setShowRejectModal(true);
  };

  const columns: Column<AttendanceDispute>[] = [
    { key: 'created_at', header: 'Date', render: (value) => new Date(String(value)).toLocaleDateString() },
    { key: 'student_id', header: 'Student ID' },
    { key: 'dispute_reason', header: 'Reason' },
    {
      key: 'status',
      header: 'Status',
      render: (value) => <span className={`status-pill status-${value}`}>{String(value)}</span>
    },
    { key: 'created_at', header: 'Submitted', render: (value) => new Date(String(value)).toLocaleDateString() },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'pending' && (
            <>
              <button
                className="btn btn-sm btn-success"
                onClick={() => handleApprove(row)}
                disabled={resolving === row.id}
              >
                {resolving === row.id ? 'Approving...' : 'Approve'}
              </button>
              <button
                className="btn btn-sm btn-error"
                onClick={() => openRejectModal(row)}
              >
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
        <h1 className="page-title">Attendance Disputes</h1>
        <p className="page-subtitle">Review and resolve attendance disputes</p>
      </div>

      {error && (
        <div className="error-message">
          Error loading disputes: {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dispute Management</h2>
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            + Create Dispute
          </button>
        </div>
        <div className="card-body">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                value={filters.status || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, status: (e.target.value || undefined) as any }))}
              >
                <option value="">All Status</option>
                {DISPUTE_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Student ID</label>
              <input
                type="text"
                placeholder="Search by student ID..."
                value={filters.student_id || ''}
                onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value || undefined }))}
              />
            </div>
          </div>

          <DataTable
            data={disputes}
            columns={columns}
            loading={loading}
            emptyMessage="No disputes found"
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Create Dispute</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Attendance Record ID <span className="form-required">*</span></label>
                  <input
                    type="text"
                    value={form.attendance_record_id}
                    onChange={(e) => setForm(prev => ({ ...prev, attendance_record_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Student ID <span className="form-required">*</span></label>
                  <input
                    type="text"
                    value={form.student_id}
                    onChange={(e) => setForm(prev => ({ ...prev, student_id: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Status</label>
                  <select
                    value={form.requested_status || ''}
                    onChange={(e) => setForm(prev => ({ ...prev, requested_status: e.target.value as any }))}
                  >
                    <option value="">Select Status</option>
                    {ATTENDANCE_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Dispute Reason <span className="form-required">*</span></label>
                  <textarea
                    rows={4}
                    value={form.dispute_reason}
                    onChange={(e) => setForm(prev => ({ ...prev, dispute_reason: e.target.value }))}
                    placeholder="Explain why this attendance record should be changed..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Dispute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRejectModal && rejectingDispute && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Reject Dispute</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>×</button>
            </div>
            <form onSubmit={handleRejectSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Rejection Notes</label>
                  <textarea
                    rows={4}
                    value={rejectNotes}
                    onChange={(e) => setRejectNotes(e.target.value)}
                    placeholder="Provide reason for rejection..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-error" disabled={saving}>
                  {saving ? 'Rejecting...' : 'Reject Dispute'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}

export default DisputesPage;