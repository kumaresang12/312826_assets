/**
 * Attendance Page - Mark and view attendance
 */

import { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Users,
  CheckCircle,
  AlertCircle,
  UserCheck,
  RotateCcw,
} from 'lucide-react';
import type { Student, Attendance, AttendanceStatus, AttendanceSummary } from '../types';
import {
  getStudents,
  getAttendanceByDate,
  createAttendance,
  bulkUpdateAttendance,
} from '../api-client';

interface Toast {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Map<string, AttendanceStatus>>(
    new Map()
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [showConfirmBulk, setShowConfirmBulk] = useState<'present' | 'clear' | null>(null);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const formatDateForApi = (date: Date): string => {
    return date.toISOString().split('T')[0];
  };

  const isEditable = useCallback((date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDay = new Date(date);
    selectedDay.setHours(0, 0, 0, 0);

    // Cannot edit future dates
    if (selectedDay > today) return false;

    // Can edit current date and past 7 days
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return selectedDay >= sevenDaysAgo;
  }, []);

  const isFutureDate = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const selectedDay = new Date(date);
    selectedDay.setHours(0, 0, 0, 0);
    return selectedDay > today;
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [studentsRes, attendanceRes] = await Promise.all([
        getStudents(),
        getAttendanceByDate(formatDateForApi(selectedDate)),
      ]);

      if (studentsRes.success && studentsRes.data) {
        // Filter students who were enrolled by the selected date
        const enrolledStudents = studentsRes.data.filter(s => {
          const enrollmentDate = new Date(s.enrollment_date);
          enrollmentDate.setHours(0, 0, 0, 0);
          const selected = new Date(selectedDate);
          selected.setHours(0, 0, 0, 0);
          return enrollmentDate <= selected;
        });
        setStudents(enrolledStudents);
      }

      if (attendanceRes.success && attendanceRes.data) {
        const recordMap = new Map<string, AttendanceStatus>();
        attendanceRes.data.forEach((record: Attendance) => {
          recordMap.set(record.student_id, record.status);
        });
        setAttendanceRecords(recordMap);
      }
    } catch (error) {
      showToast('error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDateChange = (days: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);

    // Don't allow future dates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (newDate > today) return;

    setSelectedDate(newDate);
  };

  const handleStatusChange = async (studentId: string, status: AttendanceStatus) => {
    if (!isEditable(selectedDate)) {
      showToast('error', 'Past records are locked (older than 7 days)');
      return;
    }

    setSaving(studentId);
    try {
      const response = await createAttendance({
        student_id: studentId,
        date: formatDateForApi(selectedDate),
        status,
      });

      if (response.success) {
        setAttendanceRecords(prev => {
          const newMap = new Map(prev);
          newMap.set(studentId, status);
          return newMap;
        });
      } else if (response.error) {
        showToast('error', response.error.message);
      }
    } catch (error) {
      showToast('error', 'Failed to save attendance');
    } finally {
      setSaving(null);
    }
  };

  const handleBulkAction = async (action: 'present' | 'clear') => {
    if (!isEditable(selectedDate)) {
      showToast('error', 'Past records are locked (older than 7 days)');
      return;
    }

    setShowConfirmBulk(null);
    setSaving('bulk');

    try {
      const status: AttendanceStatus = action === 'present' ? 'PRESENT' : 'UNMARKED';
      const records = students.map(s => ({
        student_id: s.id,
        status,
      }));

      const response = await bulkUpdateAttendance({
        date: formatDateForApi(selectedDate),
        records,
      });

      if (response.success) {
        const newMap = new Map<string, AttendanceStatus>();
        students.forEach(s => {
          newMap.set(s.id, status);
        });
        setAttendanceRecords(newMap);
        showToast(
          'success',
          action === 'present' ? 'All students marked present' : 'All statuses cleared'
        );
      } else if (response.error) {
        showToast('error', response.error.message);
      }
    } catch (error) {
      showToast('error', 'Failed to update attendance');
    } finally {
      setSaving(null);
    }
  };

  const getSummary = (): AttendanceSummary => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let unmarked = 0;

    students.forEach(student => {
      const status = attendanceRecords.get(student.id) || 'UNMARKED';
      switch (status) {
        case 'PRESENT':
          present++;
          break;
        case 'ABSENT':
          absent++;
          break;
        case 'LATE':
          late++;
          break;
        default:
          unmarked++;
      }
    });

    return { present, absent, late, unmarked };
  };

  const formatDisplayDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const summary = getSummary();
  const editable = isEditable(selectedDate);
  const future = isFutureDate(selectedDate);

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      {/* Toast notifications */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            {toast.type === 'success' ? (
              <CheckCircle size={20} />
            ) : (
              <AlertCircle size={20} />
            )}
            {toast.message}
          </div>
        ))}
      </div>

      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <p className="page-subtitle">
            {editable
              ? 'Mark attendance for your class'
              : future
              ? 'Cannot mark attendance for future dates'
              : 'View-only (records older than 7 days are locked)'}
          </p>
        </div>
        {editable && students.length > 0 && (
          <div className="bulk-actions">
            <button
              className="btn btn-success"
              onClick={() => setShowConfirmBulk('present')}
              disabled={saving === 'bulk'}
            >
              <UserCheck size={18} />
              Mark All Present
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setShowConfirmBulk('clear')}
              disabled={saving === 'bulk'}
            >
              <RotateCcw size={18} />
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Date Picker */}
      <div className="date-picker-wrapper">
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => handleDateChange(-1)}
        >
          <ChevronLeft size={20} />
        </button>
        <div className="date-display">
          <Calendar size={20} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }} />
          {formatDisplayDate(selectedDate)}
        </div>
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => handleDateChange(1)}
          disabled={future || isFutureDate(new Date(selectedDate.getTime() + 86400000))}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Summary Cards */}
      <div className="attendance-summary">
        <div className="summary-card present">
          <div className="summary-card-value">{summary.present}</div>
          <div className="summary-card-label">Present</div>
        </div>
        <div className="summary-card absent">
          <div className="summary-card-value">{summary.absent}</div>
          <div className="summary-card-label">Absent</div>
        </div>
        <div className="summary-card late">
          <div className="summary-card-value">{summary.late}</div>
          <div className="summary-card-label">Late</div>
        </div>
        <div className="summary-card unmarked">
          <div className="summary-card-value">{summary.unmarked}</div>
          <div className="summary-card-label">Unmarked</div>
        </div>
      </div>

      {/* Attendance List */}
      <div className="card">
        {students.length === 0 ? (
          <div className="empty-state">
            <Users className="empty-state-icon" size={64} />
            <h3 className="empty-state-title">No students to show</h3>
            <p className="empty-state-text">
              Add students first to mark attendance, or select a date when students were enrolled.
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map(student => {
                  const status = attendanceRecords.get(student.id) || 'UNMARKED';
                  const isSaving = saving === student.id;

                  return (
                    <tr key={student.id}>
                      <td>
                        <div className="student-name">
                          {student.last_name}, {student.first_name}
                        </div>
                        <div className="student-email">{student.student_id}</div>
                      </td>
                      <td>
                        {editable ? (
                          <div className="status-buttons">
                            <button
                              className={`status-btn present ${status === 'PRESENT' ? 'active' : ''}`}
                              onClick={() => handleStatusChange(student.id, 'PRESENT')}
                              disabled={isSaving}
                            >
                              {isSaving && status !== 'PRESENT' ? '...' : 'Present'}
                            </button>
                            <button
                              className={`status-btn absent ${status === 'ABSENT' ? 'active' : ''}`}
                              onClick={() => handleStatusChange(student.id, 'ABSENT')}
                              disabled={isSaving}
                            >
                              {isSaving && status !== 'ABSENT' ? '...' : 'Absent'}
                            </button>
                            <button
                              className={`status-btn late ${status === 'LATE' ? 'active' : ''}`}
                              onClick={() => handleStatusChange(student.id, 'LATE')}
                              disabled={isSaving}
                            >
                              {isSaving && status !== 'LATE' ? '...' : 'Late'}
                            </button>
                          </div>
                        ) : (
                          <span className={`status-badge ${status.toLowerCase()}`}>
                            {status === 'UNMARKED' ? '-' : status.charAt(0) + status.slice(1).toLowerCase()}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bulk Action Confirmation Modal */}
      {showConfirmBulk && (
        <div className="modal-overlay" onClick={() => setShowConfirmBulk(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {showConfirmBulk === 'present' ? 'Mark All Present' : 'Clear All'}
              </h2>
            </div>
            <div className="modal-body">
              <p className="confirm-dialog-text">
                {showConfirmBulk === 'present'
                  ? 'This will mark all students as Present. Continue?'
                  : 'This will reset all attendance statuses to Unmarked. Continue?'}
              </p>
            </div>
            <div className="modal-footer">
              <button
                className="btn btn-secondary"
                onClick={() => setShowConfirmBulk(null)}
              >
                Cancel
              </button>
              <button
                className={`btn ${showConfirmBulk === 'present' ? 'btn-success' : 'btn-primary'}`}
                onClick={() => handleBulkAction(showConfirmBulk)}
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
