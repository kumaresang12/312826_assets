import { useState, useEffect } from 'react';
import {
  Calendar,
  Check,
  Clock,
  AlertCircle,
  ClipboardCheck,
  Save,
} from 'lucide-react';
import { Class, EnrolledStudent, AttendanceStatus, AttendanceRecordInput } from '../types';
import { getClasses, getClassStudents, getClassAttendance, bulkCreateAttendance } from '../api-client';

interface AttendanceEntry extends AttendanceRecordInput {
  student_name: string;
  student_code: string;
}

function MarkAttendance() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [attendance, setAttendance] = useState<AttendanceEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fetch classes
  useEffect(() => {
    async function fetchClasses() {
      try {
        setLoading(true);
        const result = await getClasses({ is_active: true, page_size: 100 });
        setClasses(result.items);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load classes');
      } finally {
        setLoading(false);
      }
    }
    fetchClasses();
  }, []);

  // Fetch students when class is selected
  useEffect(() => {
    if (!selectedClass) {
      setStudents([]);
      setAttendance([]);
      return;
    }

    const classId = selectedClass.id;

    async function fetchStudentsAndAttendance() {
      setLoadingStudents(true);
      try {
        const [enrolledStudents, existingAttendance] = await Promise.all([
          getClassStudents(classId),
          getClassAttendance(classId, { date: selectedDate }),
        ]);

        setStudents(enrolledStudents);

        // Initialize attendance entries
        const entries: AttendanceEntry[] = enrolledStudents.map((student) => {
          const existing = existingAttendance.items.find(
            (r) => r.student_id === student.student_id
          );

          return {
            student_id: student.student_id,
            student_name: `${student.first_name} ${student.last_name}`,
            student_code: student.student_code,
            status: existing?.status || ('PRESENT' as AttendanceStatus),
            arrival_time: existing?.arrival_time || undefined,
            notes: existing?.notes || undefined,
          };
        });

        setAttendance(entries);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load students');
      } finally {
        setLoadingStudents(false);
      }
    }

    fetchStudentsAndAttendance();
  }, [selectedClass, selectedDate]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendance((prev) =>
      prev.map((entry) =>
        entry.student_id === studentId
          ? { ...entry, status, arrival_time: status === 'LATE' ? entry.arrival_time : undefined }
          : entry
      )
    );
  };

  const handleArrivalTimeChange = (studentId: string, arrivalTime: string) => {
    setAttendance((prev) =>
      prev.map((entry) =>
        entry.student_id === studentId ? { ...entry, arrival_time: arrivalTime } : entry
      )
    );
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setAttendance((prev) =>
      prev.map((entry) =>
        entry.student_id === studentId ? { ...entry, notes } : entry
      )
    );
  };

  const handleMarkAllPresent = () => {
    setAttendance((prev) =>
      prev.map((entry) => ({ ...entry, status: 'PRESENT' as AttendanceStatus }))
    );
  };

  const handleSubmit = async () => {
    if (!selectedClass) return;

    try {
      setSubmitting(true);
      setError(null);

      const records: AttendanceRecordInput[] = attendance.map((entry) => ({
        student_id: entry.student_id,
        status: entry.status,
        arrival_time: entry.status === 'LATE' ? entry.arrival_time : undefined,
        notes: entry.notes || undefined,
      }));

      const result = await bulkCreateAttendance({
        class_id: selectedClass.id,
        date: selectedDate,
        records,
      });

      setSuccess(
        `Attendance saved! Present: ${result.present}, Absent: ${result.absent}, Late: ${result.late}, Excused: ${result.excused}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSubmitting(false);
    }
  };

  // Clear messages after 5 seconds
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  const statusButtons: { status: AttendanceStatus; label: string; icon: typeof Check }[] = [
    { status: 'PRESENT', label: 'Present', icon: Check },
    { status: 'ABSENT', label: 'Absent', icon: AlertCircle },
    { status: 'LATE', label: 'Late', icon: Clock },
    { status: 'EXCUSED', label: 'Excused', icon: Calendar },
  ];

  const getSummary = () => {
    const present = attendance.filter((a) => a.status === 'PRESENT').length;
    const absent = attendance.filter((a) => a.status === 'ABSENT').length;
    const late = attendance.filter((a) => a.status === 'LATE').length;
    const excused = attendance.filter((a) => a.status === 'EXCUSED').length;
    return { present, absent, late, excused };
  };

  const summary = getSummary();

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Record daily attendance for your classes</p>
      </div>
      <div className="page-content">
        {error && <div className="alert error">{error}</div>}
        {success && <div className="alert success">{success}</div>}

        {/* Class and Date Selection */}
        <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 'var(--spacing-4)', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
                <label className="form-label">Select Class</label>
                <select
                  className="form-select"
                  value={selectedClass?.id || ''}
                  onChange={(e) => {
                    const cls = classes.find((c) => c.id === e.target.value);
                    setSelectedClass(cls || null);
                  }}
                >
                  <option value="">Choose a class...</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.class_code} - {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ minWidth: '180px', marginBottom: 0 }}>
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>
              {selectedClass && (
                <button className="btn btn-secondary" onClick={handleMarkAllPresent}>
                  <Check size={18} />
                  Mark All Present
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Loading State */}
        {(loading || loadingStudents) && (
          <div className="card">
            <div className="loading-container">
              <div className="loading-spinner" />
              <p className="loading-text">Loading...</p>
            </div>
          </div>
        )}

        {/* No Class Selected */}
        {!loading && !selectedClass && (
          <div className="card">
            <div className="empty-state">
              <ClipboardCheck className="empty-state-icon" />
              <h3 className="empty-state-title">Select a Class</h3>
              <p className="empty-state-text">Choose a class from the dropdown above to start marking attendance</p>
            </div>
          </div>
        )}

        {/* Attendance Form */}
        {selectedClass && !loadingStudents && (
          <>
            {/* Summary Bar */}
            {attendance.length > 0 && (
              <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--spacing-4)' }}>
                    <div style={{ display: 'flex', gap: 'var(--spacing-6)' }}>
                      <div>
                        <span style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-success-600)' }}>
                          {summary.present}
                        </span>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', marginLeft: 'var(--spacing-2)' }}>
                          Present
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-error-600)' }}>
                          {summary.absent}
                        </span>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', marginLeft: 'var(--spacing-2)' }}>
                          Absent
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-warning-600)' }}>
                          {summary.late}
                        </span>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', marginLeft: 'var(--spacing-2)' }}>
                          Late
                        </span>
                      </div>
                      <div>
                        <span style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-info-600)' }}>
                          {summary.excused}
                        </span>
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', marginLeft: 'var(--spacing-2)' }}>
                          Excused
                        </span>
                      </div>
                    </div>
                    <button
                      className="btn btn-success btn-lg"
                      onClick={handleSubmit}
                      disabled={submitting}
                    >
                      <Save size={20} />
                      {submitting ? 'Saving...' : 'Save Attendance'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Student List */}
            {students.length === 0 ? (
              <div className="card">
                <div className="empty-state">
                  <ClipboardCheck className="empty-state-icon" />
                  <h3 className="empty-state-title">No Students Enrolled</h3>
                  <p className="empty-state-text">This class has no students enrolled yet</p>
                </div>
              </div>
            ) : (
              <div className="attendance-grid">
                {attendance.map((entry) => (
                  <div key={entry.student_id} className="attendance-row">
                    <div className="attendance-student">
                      <div className="attendance-student-name">{entry.student_name}</div>
                      <div className="attendance-student-id">{entry.student_code}</div>
                    </div>
                    <div className="attendance-status-group">
                      {statusButtons.map(({ status, label }) => (
                        <button
                          key={status}
                          className={`attendance-status-btn ${entry.status === status ? `selected ${status.toLowerCase()}` : ''}`}
                          onClick={() => handleStatusChange(entry.student_id, status)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {entry.status === 'LATE' && (
                      <div className="attendance-notes">
                        <input
                          type="time"
                          className="form-input"
                          value={entry.arrival_time || ''}
                          onChange={(e) => handleArrivalTimeChange(entry.student_id, e.target.value)}
                          placeholder="Arrival time"
                        />
                      </div>
                    )}
                    <div className="attendance-notes" style={{ flex: 1 }}>
                      <input
                        type="text"
                        className="form-input"
                        value={entry.notes || ''}
                        onChange={(e) => handleNotesChange(entry.student_id, e.target.value)}
                        placeholder="Notes (optional)"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Bottom Save Button */}
            {attendance.length > 0 && (
              <div style={{ marginTop: 'var(--spacing-6)', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-success btn-lg"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  <Save size={20} />
                  {submitting ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export default MarkAttendance;
