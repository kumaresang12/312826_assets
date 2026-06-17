import { useState, useEffect } from 'react';
import { get_today_status, get_my_attendance_records, check_in, check_out, create_correction } from '../api-client';
import type { TodayStatusResponse, AttendanceRecord, CorrectionCreateRequest, CorrectionType } from '../types';
import { CORRECTION_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function TodayStatusPage() {
  const [status, setStatus] = useState<TodayStatusResponse | null>(null);
  const [recentRecords, setRecentRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [correctionForm, setCorrectionForm] = useState<CorrectionCreateRequest>({
    employee_id: '',
    correction_date: new Date().toISOString().split('T')[0],
    correction_type: 'missed_check_in',
    reason: ''
  });
  const employee = JSON.parse(localStorage.getItem('employee') || '{}');
  useEffect(() => {
    loadData();
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const loadData = async () => {
    try {
      const [statusRes, recordsRes] = await Promise.all([
        get_today_status(),
        get_my_attendance_records({ page_size: 7 })
      ]);
      setStatus(statusRes);
      setRecentRecords(recordsRes.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleCheckIn = async () => {
    if (!employee.id) return;
    setActionLoading(true);
    try {
      await check_in({ employee_id: employee.id });
      setToast('Checked in successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };
  const handleCheckOut = async () => {
    if (!employee.id) return;
    setActionLoading(true);
    try {
      await check_out({ employee_id: employee.id });
      setToast('Checked out successfully');
      loadData();
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setActionLoading(false);
    }
  };
  const handleCorrectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_correction({ ...correctionForm, employee_id: employee.id });
      setToast('Correction request submitted');
      setShowCorrectionModal(false);
      setCorrectionForm({ employee_id: '', correction_date: new Date().toISOString().split('T')[0], correction_type: 'missed_check_in', reason: '' });
    } catch (err) {
      setToast((err as Error).message);
    }
  };
  const formatTime = (dt: string | null) => {
    if (!dt) return '-';
    return new Date(dt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };
  const columns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date' },
    { key: 'check_in_time', header: 'Check In', render: (v) => formatTime(v as string | null) },
    { key: 'check_out_time', header: 'Check Out', render: (v) => formatTime(v as string | null) },
    { key: 'total_hours', header: 'Hours', render: (v) => v ? `${Number(v).toFixed(2)}h` : '-' },
    { key: 'status', header: 'Status', render: (v) => {
      const colors: Record<string, string> = { present: 'green', absent: 'red', late: 'yellow', half_day: 'orange', on_leave: 'blue' };
      return <span className={`pill pill-${colors[String(v)] || 'gray'}`}>{String(v).replace('_', ' ')}</span>;
    }}
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <button className="btn btn-secondary btn-icon" onClick={loadData} title="Refresh">🔄</button>
      </div>
      <div className="card checkin-section">
        <div className="time-display">{currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="date-display">{currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
        <div className="checkin-status" style={{ marginTop: '1.5rem' }}>
          {status?.has_checked_in && (
            <p style={{ color: 'var(--color-success)' }}>✓ Checked in at {formatTime(status.check_in_time)}</p>
          )}
          {status?.has_checked_out && (
            <p style={{ color: 'var(--color-primary)' }}>✓ Checked out at {formatTime(status.check_out_time)} • Total: {status.total_hours?.toFixed(2)}h</p>
          )}
        </div>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
          {!status?.has_checked_in && (
            <button className="btn btn-success btn-lg checkin-btn" onClick={handleCheckIn} disabled={actionLoading}>
              {actionLoading ? 'Processing...' : '✓ Check In'}
            </button>
          )}
          {status?.has_checked_in && !status?.has_checked_out && (
            <button className="btn btn-primary btn-lg checkin-btn" onClick={handleCheckOut} disabled={actionLoading}>
              {actionLoading ? 'Processing...' : '✓ Check Out'}
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => setShowCorrectionModal(true)}>Request Correction</button>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Recent Attendance</h3>
        </div>
        {recentRecords.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>No attendance records found</p>
          </div>
        ) : (
          <DataTable data={recentRecords} columns={columns} keyField="id" />
        )}
      </div>
      {showCorrectionModal && (
        <div className="modal-overlay" onClick={() => setShowCorrectionModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Request Correction</h3>
              <button className="modal-close" onClick={() => setShowCorrectionModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleCorrectionSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Date</label>
                  <input type="date" className="form-input" value={correctionForm.correction_date} onChange={(e) => setCorrectionForm({ ...correctionForm, correction_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select className="form-input" value={correctionForm.correction_type} onChange={(e) => setCorrectionForm({ ...correctionForm, correction_type: e.target.value as CorrectionType })} required>
                    {CORRECTION_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Check In</label>
                  <input type="datetime-local" className="form-input" value={correctionForm.requested_check_in || ''} onChange={(e) => setCorrectionForm({ ...correctionForm, requested_check_in: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Requested Check Out</label>
                  <input type="datetime-local" className="form-input" value={correctionForm.requested_check_out || ''} onChange={(e) => setCorrectionForm({ ...correctionForm, requested_check_out: e.target.value || null })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Reason</label>
                  <textarea className="form-input" rows={3} value={correctionForm.reason} onChange={(e) => setCorrectionForm({ ...correctionForm, reason: e.target.value })} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCorrectionModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.includes('Error') || toast.includes('error') ? 'toast-error' : 'toast-success'}`} onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}