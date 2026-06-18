import { useState, useEffect } from 'react';
import { get_attendance_summary, list_leave_requests, list_employees, approve_leave_request, reject_leave_request } from '../api-client';
import type { AttendanceSummary, LeaveRequestResponse, EmployeeResponse, LeaveDecisionRequest } from '../types';

function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [pendingLeaves, setPendingLeaves] = useState<LeaveRequestResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDecision, setShowDecision] = useState<{ id: string; action: 'approve' | 'reject' } | null>(null);
  const [decisionForm, setDecisionForm] = useState<LeaveDecisionRequest>({ reviewer_id: '', comment: null });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [summaryRes, leavesRes, empsRes] = await Promise.all([
        get_attendance_summary(),
        list_leave_requests({ status: 'pending', page_size: 10 }),
        list_employees({ page_size: 100, role: 'manager' })
      ]);
      setSummary(summaryRes);
      setPendingLeaves(leavesRes.items);
      setEmployees(empsRes.items);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleDecision = async () => {
    if (!showDecision) return;
    setSubmitting(true);
    try {
      if (showDecision.action === 'approve') {
        await approve_leave_request(showDecision.id, decisionForm);
        showToast('Leave request approved', 'success');
      } else {
        await reject_leave_request(showDecision.id, decisionForm);
        showToast('Leave request rejected', 'success');
      }
      setShowDecision(null);
      setDecisionForm({ reviewer_id: '', comment: null });
      loadData();
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openDecision = (id: string, action: 'approve' | 'reject') => {
    setShowDecision({ id, action });
    setDecisionForm({ reviewer_id: employees[0]?.id || '', comment: null });
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <span>{formatDate(new Date().toISOString())}</span>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Employees</div>
          <div className="stat-value">{summary?.total_employees ?? 0}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Checked In</div>
          <div className="stat-value">{summary?.checked_in ?? 0}</div>
        </div>
        <div className="stat-card info">
          <div className="stat-label">Checked Out</div>
          <div className="stat-value">{summary?.checked_out ?? 0}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">Absent</div>
          <div className="stat-value">{summary?.absent ?? 0}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">On Leave</div>
          <div className="stat-value">{summary?.on_leave ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Hours Worked</div>
          <div className="stat-value">{summary?.average_hours_worked?.toFixed(1) ?? '-'}</div>
        </div>
      </div>
      <div className="card">
        <h2 className="card-title">Pending Leave Requests</h2>
        {pendingLeaves.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">✅</div>
            <p>No pending leave requests</p>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingLeaves.map(leave => (
                  <tr key={leave.id}>
                    <td>{leave.employee_name}</td>
                    <td><span className={`pill pill-${leave.leave_type === 'annual' ? 'info' : leave.leave_type === 'sick' ? 'orange' : leave.leave_type === 'personal' ? 'teal' : 'gray'}`}>{leave.leave_type}</span></td>
                    <td>{formatDate(leave.start_date)} - {formatDate(leave.end_date)}</td>
                    <td>{leave.total_days}</td>
                    <td>{leave.reason.slice(0, 50)}{leave.reason.length > 50 ? '...' : ''}</td>
                    <td>
                      <div className="inline-actions">
                        <button className="btn btn-sm btn-success" onClick={() => openDecision(leave.id, 'approve')}>Approve</button>
                        <button className="btn btn-sm btn-danger" onClick={() => openDecision(leave.id, 'reject')}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showDecision && (
        <div className="modal-overlay" onClick={() => setShowDecision(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{showDecision.action === 'approve' ? 'Approve' : 'Reject'} Leave Request</span>
              <button className="modal-close" onClick={() => setShowDecision(null)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Reviewer</label>
                <select className="form-select" value={decisionForm.reviewer_id} onChange={e => setDecisionForm(f => ({ ...f, reviewer_id: e.target.value }))}>
                  <option value="">Select reviewer</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Comment</label>
                <textarea className="form-textarea" value={decisionForm.comment || ''} onChange={e => setDecisionForm(f => ({ ...f, comment: e.target.value || null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDecision(null)}>Cancel</button>
              <button className={`btn ${showDecision.action === 'approve' ? 'btn-success' : 'btn-danger'}`} disabled={submitting || !decisionForm.reviewer_id} onClick={handleDecision}>
                {submitting ? 'Processing...' : showDecision.action === 'approve' ? 'Approve' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}