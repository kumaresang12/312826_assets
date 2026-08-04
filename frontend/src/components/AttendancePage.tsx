import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Users,
  UserCheck,
  UserX,
  HelpCircle,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { getClassroom, getAttendance, submitAttendance, updateAttendance } from '../api-client';
import type {
  ClassroomDetail,
  AttendanceRecordDetail,
  AttendanceEntryWithStudent,
  AttendanceEntryStatus,
} from '../types';

interface LocalEntry extends AttendanceEntryWithStudent {
  localStatus: AttendanceEntryStatus;
}

export default function AttendancePage() {
  const { classroomId } = useParams<{ classroomId: string }>();
  const [classroom, setClassroom] = useState<ClassroomDetail | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecordDetail | null>(null);
  const [entries, setEntries] = useState<LocalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const displayDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const fetchData = useCallback(async () => {
    if (!classroomId) return;

    try {
      const [classroomData, attendanceData] = await Promise.all([
        getClassroom(classroomId),
        getAttendance(classroomId, today),
      ]);

      setClassroom(classroomData);
      setAttendance(attendanceData);

      // Initialize local entries with current status
      const localEntries: LocalEntry[] = attendanceData.entries.map((entry) => ({
        ...entry,
        localStatus: entry.status,
      }));
      setEntries(localEntries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  }, [classroomId, today]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStatusChange = (studentId: string, status: AttendanceEntryStatus) => {
    setEntries((prev) =>
      prev.map((entry) =>
        entry.studentId === studentId ? { ...entry, localStatus: status } : entry
      )
    );
    setSuccessMessage(null);
  };

  const handleMarkAllPresent = () => {
    setEntries((prev) =>
      prev.map((entry) =>
        entry.localStatus === 'UNMARKED' ? { ...entry, localStatus: 'PRESENT' } : entry
      )
    );
    setSuccessMessage('All unmarked students marked as present');
    setTimeout(() => setSuccessMessage(null), 3000);
  };

  const unmarkedCount = entries.filter((e) => e.localStatus === 'UNMARKED').length;
  const presentCount = entries.filter((e) => e.localStatus === 'PRESENT').length;
  const absentCount = entries.filter((e) => e.localStatus === 'ABSENT').length;

  const canSubmit = unmarkedCount === 0 && entries.length > 0;

  const handleSubmitClick = () => {
    if (unmarkedCount > 0) {
      setError(`Please mark attendance for all students. ${unmarkedCount} student(s) remaining.`);
      setTimeout(() => setError(null), 5000);
      return;
    }
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    if (!classroomId) return;

    setShowConfirmModal(false);
    setSubmitting(true);
    setError(null);

    try {
      const records = entries.map((entry) => ({
        studentId: entry.studentId,
        status: entry.localStatus,
      }));

      if (attendance?.attendanceId && attendance.status === 'SUBMITTED') {
        // Update existing attendance
        await updateAttendance(classroomId, attendance.attendanceId, {
          date: today,
          records,
        });
      } else {
        // Submit new attendance
        await submitAttendance(classroomId, {
          date: today,
          records,
        });
      }

      setSuccessMessage('Attendance submitted successfully!');
      // Refresh data to get updated status
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit attendance');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="empty-state">
        <AlertCircle size={64} className="empty-state-icon" />
        <div className="empty-state-title">Classroom Not Found</div>
        <p className="empty-state-description">
          The classroom you're looking for doesn't exist or you don't have access to it.
        </p>
        <Link to="/" className="btn btn-primary mt-4">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="page-header-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-4)' }}>
            <Link to="/" className="btn btn-ghost btn-icon">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="page-title">{classroom.name}</h1>
              <p className="page-subtitle">{displayDate}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--spacing-3)' }}>
            <Link
              to={`/classrooms/${classroomId}/history`}
              className="btn btn-secondary"
            >
              View History
            </Link>
            <button
              className="btn btn-secondary"
              onClick={handleMarkAllPresent}
              disabled={unmarkedCount === 0 || submitting}
            >
              Mark All Present
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSubmitClick}
              disabled={!canSubmit || submitting}
            >
              {submitting ? (
                <>
                  <span className="loading-spinner" style={{ width: '16px', height: '16px' }} />
                  Submitting...
                </>
              ) : attendance?.status === 'SUBMITTED' ? (
                'Update Attendance'
              ) : (
                'Submit Attendance'
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="page-body">
        {/* Messages */}
        {error && (
          <div className="login-alert error" style={{ marginBottom: 'var(--spacing-4)' }}>
            <AlertCircle size={16} style={{ marginRight: '8px', display: 'inline' }} />
            {error}
          </div>
        )}

        {successMessage && (
          <div
            className="login-alert"
            style={{
              marginBottom: 'var(--spacing-4)',
              backgroundColor: 'var(--color-success-50)',
              color: 'var(--color-success-700)',
              border: '1px solid var(--color-success-200)',
            }}
          >
            <CheckCircle size={16} style={{ marginRight: '8px', display: 'inline' }} />
            {successMessage}
          </div>
        )}

        {/* Attendance Summary */}
        <div className="attendance-summary">
          <div className="attendance-summary-item">
            <div className="attendance-summary-icon total">
              <Users size={20} />
            </div>
            <div>
              <div className="attendance-summary-value">{entries.length}</div>
              <div className="attendance-summary-label">Total Students</div>
            </div>
          </div>
          <div className="attendance-summary-item">
            <div className="attendance-summary-icon present">
              <UserCheck size={20} />
            </div>
            <div>
              <div className="attendance-summary-value">{presentCount}</div>
              <div className="attendance-summary-label">Present</div>
            </div>
          </div>
          <div className="attendance-summary-item">
            <div className="attendance-summary-icon absent">
              <UserX size={20} />
            </div>
            <div>
              <div className="attendance-summary-value">{absentCount}</div>
              <div className="attendance-summary-label">Absent</div>
            </div>
          </div>
          <div className="attendance-summary-item">
            <div className="attendance-summary-icon unmarked">
              <HelpCircle size={20} />
            </div>
            <div>
              <div className="attendance-summary-value">{unmarkedCount}</div>
              <div className="attendance-summary-label">Unmarked</div>
            </div>
          </div>
        </div>

        {/* Student List */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Student Roster</h2>
            {attendance?.status === 'SUBMITTED' && (
              <span className="badge badge-success">
                <CheckCircle size={12} style={{ marginRight: '4px' }} />
                Submitted at{' '}
                {attendance.submittedAt
                  ? new Date(attendance.submittedAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'N/A'}
              </span>
            )}
          </div>
          <div className="table-container">
            {entries.length === 0 ? (
              <div className="empty-state">
                <Users size={48} className="empty-state-icon" />
                <div className="empty-state-title">No Students Enrolled</div>
                <p className="empty-state-description">
                  There are no students enrolled in this class yet.
                </p>
              </div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>#</th>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th style={{ width: '220px' }}>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry, index) => (
                    <tr key={entry.studentId}>
                      <td>{index + 1}</td>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontSize: 'var(--font-size-sm)' }}>
                          {entry.studentCode}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {entry.lastName}, {entry.firstName}
                        </span>
                      </td>
                      <td>
                        <div className="attendance-toggle-group">
                          <button
                            className={`attendance-toggle ${
                              entry.localStatus === 'PRESENT' ? 'present' : ''
                            }`}
                            onClick={() => handleStatusChange(entry.studentId, 'PRESENT')}
                            disabled={submitting}
                          >
                            Present
                          </button>
                          <button
                            className={`attendance-toggle ${
                              entry.localStatus === 'ABSENT' ? 'absent' : ''
                            }`}
                            onClick={() => handleStatusChange(entry.studentId, 'ABSENT')}
                            disabled={submitting}
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="modal-overlay" onClick={() => setShowConfirmModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Confirm Attendance Submission</h3>
            </div>
            <div className="modal-body">
              <p style={{ marginBottom: 'var(--spacing-4)' }}>
                You are about to submit attendance for <strong>{classroom.name}</strong> on{' '}
                <strong>{displayDate}</strong>.
              </p>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 'var(--spacing-4)',
                }}
              >
                <div
                  style={{
                    padding: 'var(--spacing-3)',
                    backgroundColor: 'var(--color-success-50)',
                    borderRadius: 'var(--radius-lg)',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      fontSize: 'var(--font-size-2xl)',
                      fontWeight: 'var(--font-weight-bold)',
                      color: 'var(--color-success-600)',
                    }}
                  >
                    {presentCount}
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-success-700)' }}>
                    Present
                  </div>
                </div>
                <div
                  style={{
                    padding: 'var(--spacing-3)',
                    backgroundColor: 'var(--color-error-50)',
                    borderRadius: 'var(--radius-lg)',
                    textAlign: 'center',
                  }}
                >
                  <div
                    style={{
                      fontSize: 'var(--font-size-2xl)',
                      fontWeight: 'var(--font-weight-bold)',
                      color: 'var(--color-error-600)',
                    }}
                  >
                    {absentCount}
                  </div>
                  <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-error-700)' }}>
                    Absent
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowConfirmModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleConfirmSubmit}>
                Confirm & Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
