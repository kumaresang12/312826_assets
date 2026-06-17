import { useState, useEffect } from 'react';
import { get_corrections, get_employees, create_correction, approve_correction, reject_correction, get_correction } from '../api-client';
import type { Correction, Employee, CorrectionListParams, CorrectionCreateRequest, CorrectionStatus, CorrectionType, CorrectionReviewRequest } from '../types';
import { CORRECTION_STATUS_OPTIONS, CORRECTION_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function CorrectionsPage() {
  const [corrections, setCorrections] = useState<Correction[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CorrectionListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedCorrection, setSelectedCorrection] = useState<Correction | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [form, setForm] = useState<CorrectionCreateRequest>({
    employee_id: '',
    correction_date: new Date().toISOString().split('T')[0],
    correction_type: 'missed_check_in',
    reason: ''
  });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const employee = JSON.parse(localStorage.getItem('employee') || '{}');
  const isManager = ['manager', 'hr_admin', 'system_admin'].includes(employee.role);
  useEffect(() => {
    loadData();
    if (isManager) loadEmployees();
  }, [filters]);
  const loadData = async () => {
    try {
      const res = await get_corrections(filters);
      setCorrections(res.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadEmployees = async () => {
    try {
      const res = await get_employees({ page_size: 100 });
      setEmployees(res.items);
    } catch {
      // ignore
    }
  };
  const handleCreate = () => {
    setForm({
      employee_id: employee.id,
      correction_date: new Date().toISOString().split('T')[0],
      correction_type: 'missed_check_in',
      reason: ''
    });
    setShowModal(true);
  };
  const handleViewDetails = async (corr: Correction) => {
    try {
      const detail = await get_correction(corr.id);
      setSelectedCorrection(detail);
      setShowDetailModal(true);
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const handleApprove = async (corr: Correction) => {
    setActionLoading(corr.id);
    try {
      await approve_correction(corr.id);
      setToast('Correction approved');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(null);
    }
  };
  const handleRejectClick = (corr: Correction) => {
    setSelectedCorrection(corr);
    setRejectNotes('');
    setShowRejectModal(true);
  };
  const handleRejectSubmit = async () => {
    if (!selectedCorrection || !rejectNotes.trim()) {
      setToast('Please provide rejection notes');
      return;
    }
    setSubmitting(true);
    try {
      const data: CorrectionReviewRequest = { review_notes: rejectNotes };
      await reject_correction(selectedCorrection.id, data);
      setToast('Correction rejected');
      setShowRejectModal(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await create_correction(form);
      setToast('Correction request submitted');
      setShowModal(false);
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (dt: string) => new Date(dt).toLocaleDateString();
  const getStatusPill = (status: CorrectionStatus) => {
    const colors: Record<CorrectionStatus, string> = { pending: 'yellow', approved: 'green', rejected: 'red' };
    return <span className={`pill pill-${colors[status]}`}>{status}</span>;
  };
  const columns: Column<Correction>[] = [
    { key: 'correction_date', header: 'Date' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'correction_type', header: 'Type', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as CorrectionStatus) },
    { key: 'created_at', header: 'Submitted', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="action-buttons">
        <button className="btn btn-sm btn-secondary" onClick={() => handleViewDetails(row)}>View</button>
        {isManager && row.status === 'pending' && (
          <>
            <button className="btn btn-sm btn-success" onClick={() => handleApprove(row)} disabled={actionLoading === row.id}>
              {actionLoading === row.id ? '...' : 'Approve'}
            </button>
            <button className="btn btn-sm btn-danger" onClick={() => handleRejectClick(row)}>Reject</button>
          </>
        )}
      </div>
    )}
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Corrections</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Correction</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Status</label>
            <select value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as CorrectionStatus) || undefined })}>
              <option value="">All Status</option>
              {CORRECTION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {isManager && (
            <div className="filter-group">
              <label className="filter-label">Employee</label>
              <select value={filters.employee_id || ''} onChange={(e) => setFilters({ ...filters, employee_id: e.target.value || undefined })}>
                <option value="">All Employees</option>
                {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
              </select>
            </div>
          )}
        </div>
        <DataTable data={corrections} columns={columns} keyField="id" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Correction Request</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input type="date" className="form-input" value={form.correction_date} onChange={(e) => setForm({ ...form, correction_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-input" value={form.correction_type} onChange={(e) => setForm({ ...form, correction_type: e.target.value as CorrectionType })} required>
                    {CORRECTION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Check In</label>
                  <input type="datetime-local" className="form-input" value={form.requested_check_in || ''} onChange={(e) => setForm({ ...form, requested_check_in: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Check Out</label>
                  <input type="datetime-local" className="form-input" value={form.requested_check_out || ''} onChange={(e) => setForm({ ...form, requested_check_out: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Reason</label>
                  <textarea className="form-input" rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showDetailModal && selectedCorrection && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Correction Details</h3>
              <button className="modal-close" onClick={() => setShowDetailModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p><strong>Employee:</strong> {selectedCorrection.employee_name}</p>
              <p><strong>Date:</strong> {selectedCorrection.correction_date}</p>
              <p><strong>Type:</strong> {selectedCorrection.correction_type.replace(/_/g, ' ')}</p>
              <p><strong>Status:</strong> {getStatusPill(selectedCorrection.status)}</p>
              <p><strong>Reason:</strong> {selectedCorrection.reason}</p>
              {selectedCorrection.requested_check_in && <p><strong>Requested Check In:</strong> {new Date(selectedCorrection.requested_check_in).toLocaleString()}</p>}
              {selectedCorrection.requested_check_out && <p><strong>Requested Check Out:</strong> {new Date(selectedCorrection.requested_check_out).toLocaleString()}</p>}
              {selectedCorrection.reviewed_by_name && <p><strong>Reviewed By:</strong> {selectedCorrection.reviewed_by_name}</p>}
              {selectedCorrection.review_notes && <p><strong>Review Notes:</strong> {selectedCorrection.review_notes}</p>}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {showRejectModal && selectedCorrection && (
        <div className="modal-overlay" onClick={() => setShowRejectModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Reject Correction</h3>
              <button className="modal-close" onClick={() => setShowRejectModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <p>Rejecting correction for <strong>{selectedCorrection.employee_name}</strong> on <strong>{selectedCorrection.correction_date}</strong></p>
              <div className="form-group" style={{ marginTop: '1rem' }}>
                <label className="form-label required">Rejection Notes</label>
                <textarea className="form-input" rows={3} value={rejectNotes} onChange={(e) => setRejectNotes(e.target.value)} required />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleRejectSubmit} disabled={submitting}>{submitting ? 'Rejecting...' : 'Reject'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}