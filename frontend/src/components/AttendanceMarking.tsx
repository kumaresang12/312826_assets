import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, X, Clock, AlertCircle, Save, CheckCircle } from 'lucide-react';
import { getClassAttendance, submitAttendance, getAbsenceReasons } from '../api-client';
import type { ClassAttendanceResponse, AttendanceStatus, ReasonCode, AbsenceReason, AttendanceRecordCreate } from '../types';

interface AttendanceEntry {
  student_id: string;
  student_name: string;
  status: AttendanceStatus;
  reason_code: ReasonCode | null;
  reason_notes: string;
}

export default function AttendanceMarking() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const [attendanceData, setAttendanceData] = useState<ClassAttendanceResponse | null>(null);
  const [entries, setEntries] = useState<AttendanceEntry[]>([]);
  const [reasons, setReasons] = useState<AbsenceReason[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reasonModal, setReasonModal] = useState<{ studentId: string; status: AttendanceStatus } | null>(null);
  const [selectedReason, setSelectedReason] = useState<ReasonCode | null>(null);
  const [reasonNotes, setReasonNotes] = useState('');

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (classId) {
      loadData();
    }
  }, [classId]);

  const loadData = async () => {
    try {
      const [attendance, absenceReasons] = await Promise.all([
        getClassAttendance(classId!, today),
        getAbsenceReasons(),
      ]);
      setAttendanceData(attendance);
      setReasons(absenceReasons);

      // Initialize entries from attendance data
      const initialEntries: AttendanceEntry[] = attendance.entries.map((entry) => ({
        student_id: entry.student.id,
        student_name: `${entry.student.first_name} ${entry.student.last_name}`,
        status: entry.attendance?.status || 'PRESENT',
        reason_code: entry.attendance?.reason_code || null,
        reason_notes: entry.attendance?.reason_notes || '',
      }));
      setEntries(initialEntries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (studentId: string, newStatus: AttendanceStatus) => {
    if (newStatus !== 'PRESENT') {
      // Show reason modal for non-present statuses
      setReasonModal({ studentId, status: newStatus });
      setSelectedReason(null);
      setReasonNotes('');
    } else {
      // Directly set to present
      setEntries((prev) =>
        prev.map((entry) =>
          entry.student_id === studentId
            ? { ...entry, status: newStatus, reason_code: null, reason_notes: '' }
            : entry
        )
      );
    }
  };

  const handleReasonSubmit = () => {
    if (!reasonModal) return;

    if (!selectedReason) {
      return;
    }

    if (selectedReason === 'OTHER' && !reasonNotes.trim()) {
      return;
    }

    setEntries((prev) =>
      prev.map((entry) =>
        entry.student_id === reasonModal.studentId
          ? {
              ...entry,
              status: reasonModal.status,
              reason_code: selectedReason,
              reason_notes: reasonNotes,
            }
          : entry
      )
    );
    setReasonModal(null);
  };

  const handleReasonCancel = () => {
    setReasonModal(null);
  };

  const handleMarkAllPresent = () => {
    setEntries((prev) =>
      prev.map((entry) => ({
        ...entry,
        status: 'PRESENT' as AttendanceStatus,
        reason_code: null,
        reason_notes: '',
      }))
    );
  };

  const handleSubmit = async () => {
    if (!classId) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const records: AttendanceRecordCreate[] = entries.map((entry) => ({
        student_id: entry.student_id,
        status: entry.status,
        reason_code: entry.reason_code,
        reason_notes: entry.reason_notes || null,
      }));

      await submitAttendance({
        class_id: classId,
        date: today,
        records,
      });

      setSuccess('Attendance submitted successfully!');
      setTimeout(() => {
        navigate('/teacher');
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit attendance');
    } finally {
      setSaving(false);
    }
  };

  const getStatusIcon = (status: AttendanceStatus) => {
    switch (status) {
      case 'PRESENT':
        return <Check size={14} />;
      case 'ABSENT':
        return <X size={14} />;
      case 'LATE':
        return <Clock size={14} />;
      case 'EXCUSED':
        return <AlertCircle size={14} />;
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  const presentCount = entries.filter((e) => e.status === 'PRESENT').length;
  const absentCount = entries.filter((e) => e.status === 'ABSENT').length;
  const lateCount = entries.filter((e) => e.status === 'LATE').length;
  const excusedCount = entries.filter((e) => e.status === 'EXCUSED').length;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
          <button
            className="btn btn-outline"
            onClick={() => navigate('/teacher')}
          >
            <ArrowLeft size={18} />
            Back
          </button>
          <div>
            <h1 className="page-title">{attendanceData?.class_info.name}</h1>
            <p className="page-subtitle">
              {attendanceData?.class_info.grade_level} • {new Date(today).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error">
            <AlertCircle size={20} />
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success">
            <CheckCircle size={20} />
            {success}
          </div>
        )}

        {/* Summary Stats */}
        <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon success">
                <Check size={24} />
              </div>
            </div>
            <div className="stat-value">{presentCount}</div>
            <div className="stat-label">Present</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon danger">
                <X size={24} />
              </div>
            </div>
            <div className="stat-value">{absentCount}</div>
            <div className="stat-label">Absent</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon warning">
                <Clock size={24} />
              </div>
            </div>
            <div className="stat-value">{lateCount}</div>
            <div className="stat-label">Late</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-header">
              <div className="stat-icon primary">
                <AlertCircle size={24} />
              </div>
            </div>
            <div className="stat-value">{excusedCount}</div>
            <div className="stat-label">Excused</div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ marginBottom: 'var(--spacing-6)', display: 'flex', gap: 'var(--spacing-3)' }}>
          <button className="btn btn-secondary" onClick={handleMarkAllPresent}>
            <Check size={16} />
            Mark All Present
          </button>
        </div>

        {/* Student List */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Student Roster ({entries.length} students)</h2>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Status</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.student_id}>
                    <td style={{ fontWeight: 'var(--font-weight-medium)' }}>
                      {entry.student_name}
                    </td>
                    <td>
                      <div className="status-btn-group">
                        <button
                          className={`status-btn present ${entry.status === 'PRESENT' ? 'selected' : ''}`}
                          onClick={() => handleStatusChange(entry.student_id, 'PRESENT')}
                        >
                          {getStatusIcon('PRESENT')} Present
                        </button>
                        <button
                          className={`status-btn absent ${entry.status === 'ABSENT' ? 'selected' : ''}`}
                          onClick={() => handleStatusChange(entry.student_id, 'ABSENT')}
                        >
                          {getStatusIcon('ABSENT')} Absent
                        </button>
                        <button
                          className={`status-btn late ${entry.status === 'LATE' ? 'selected' : ''}`}
                          onClick={() => handleStatusChange(entry.student_id, 'LATE')}
                        >
                          {getStatusIcon('LATE')} Late
                        </button>
                        <button
                          className={`status-btn excused ${entry.status === 'EXCUSED' ? 'selected' : ''}`}
                          onClick={() => handleStatusChange(entry.student_id, 'EXCUSED')}
                        >
                          {getStatusIcon('EXCUSED')} Excused
                        </button>
                      </div>
                    </td>
                    <td>
                      {entry.reason_code && (
                        <span className="badge badge-pending">
                          {reasons.find((r) => r.code === entry.reason_code)?.display_name}
                          {entry.reason_notes && `: ${entry.reason_notes}`}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card-footer" style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleSubmit}
              disabled={saving}
            >
              <Save size={18} />
              {saving ? 'Submitting...' : 'Submit Attendance'}
            </button>
          </div>
        </div>
      </div>

      {/* Reason Modal */}
      {reasonModal && (
        <div className="reason-modal-overlay" onClick={handleReasonCancel}>
          <div className="reason-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="reason-modal-title">
              Select Reason for {reasonModal.status.toLowerCase()}
            </h3>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--spacing-4)' }}>
              Student: {entries.find((e) => e.student_id === reasonModal.studentId)?.student_name}
            </p>

            <div className="form-group">
              <label className="form-label">Reason</label>
              <select
                className="form-select"
                value={selectedReason || ''}
                onChange={(e) => setSelectedReason(e.target.value as ReasonCode)}
              >
                <option value="">Select a reason...</option>
                {reasons.map((reason) => (
                  <option key={reason.code} value={reason.code}>
                    {reason.display_name}
                  </option>
                ))}
              </select>
            </div>

            {selectedReason === 'OTHER' && (
              <div className="form-group">
                <label className="form-label">Notes (required)</label>
                <textarea
                  className="form-textarea"
                  placeholder="Please provide details..."
                  value={reasonNotes}
                  onChange={(e) => setReasonNotes(e.target.value)}
                />
              </div>
            )}

            <div className="reason-modal-actions">
              <button className="btn btn-secondary" onClick={handleReasonCancel}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleReasonSubmit}
                disabled={!selectedReason || (selectedReason === 'OTHER' && !reasonNotes.trim())}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
