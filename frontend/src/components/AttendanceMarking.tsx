import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  Check,
  X,
  Clock,
  FileText,
  Save,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import {
  getClasses,
  getClassStudents,
  getClassAttendance,
  bulkCreateAttendance,
} from '../api-client';
import {
  ClassWithTeacher,
  Student,
  AttendanceStatus,
  AttendanceRecordInput,
  AttendanceWithStudent,
} from '../types';

interface AttendanceEntry {
  student: Student;
  status: AttendanceStatus;
  arrival_time?: string;
  notes?: string;
}

export default function AttendanceMarking() {
  const [searchParams] = useSearchParams();
  const preselectedClassId = searchParams.get('class');

  const [classes, setClasses] = useState<ClassWithTeacher[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>(preselectedClassId || '');
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [attendanceEntries, setAttendanceEntries] = useState<AttendanceEntry[]>([]);
  const [existingAttendance, setExistingAttendance] = useState<AttendanceWithStudent[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showNotesFor, setShowNotesFor] = useState<string | null>(null);

  useEffect(() => {
    async function loadClasses() {
      try {
        const classesData = await getClasses({ is_active: true });
        setClasses(classesData);
        if (preselectedClassId && classesData.some((c) => c.id === preselectedClassId)) {
          setSelectedClassId(preselectedClassId);
        }
      } catch (error) {
        console.error('Failed to load classes:', error);
      }
    }
    loadClasses();
  }, [preselectedClassId]);

  useEffect(() => {
    if (selectedClassId && selectedDate) {
      loadAttendanceData();
    }
  }, [selectedClassId, selectedDate]);

  async function loadAttendanceData() {
    setLoading(true);
    try {
      const [students, attendance] = await Promise.all([
        getClassStudents(selectedClassId),
        getClassAttendance(selectedClassId, selectedDate, selectedDate),
      ]);

      setExistingAttendance(attendance);

      // Create attendance entries for each student
      const entries: AttendanceEntry[] = students.map((student) => {
        const existingRecord = attendance.find((a) => a.student_id === student.id);
        return {
          student,
          status: existingRecord?.status || 'PRESENT',
          arrival_time: existingRecord?.arrival_time || undefined,
          notes: existingRecord?.notes || undefined,
        };
      });

      setAttendanceEntries(entries);
    } catch (error) {
      console.error('Failed to load attendance data:', error);
      setMessage({ type: 'error', text: 'Failed to load attendance data' });
    } finally {
      setLoading(false);
    }
  }

  function updateStudentStatus(studentId: string, status: AttendanceStatus) {
    setAttendanceEntries((prev) =>
      prev.map((entry) => {
        if (entry.student.id === studentId) {
          return {
            ...entry,
            status,
            arrival_time: status === 'LATE' ? entry.arrival_time || '' : undefined,
          };
        }
        return entry;
      })
    );
  }

  function updateStudentArrivalTime(studentId: string, arrivalTime: string) {
    setAttendanceEntries((prev) =>
      prev.map((entry) => {
        if (entry.student.id === studentId) {
          return { ...entry, arrival_time: arrivalTime };
        }
        return entry;
      })
    );
  }

  function updateStudentNotes(studentId: string, notes: string) {
    setAttendanceEntries((prev) =>
      prev.map((entry) => {
        if (entry.student.id === studentId) {
          return { ...entry, notes: notes || undefined };
        }
        return entry;
      })
    );
  }

  async function handleSaveAttendance() {
    if (!selectedClassId || !selectedDate) {
      setMessage({ type: 'error', text: 'Please select a class and date' });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const records: AttendanceRecordInput[] = attendanceEntries.map((entry) => ({
        student_id: entry.student.id,
        status: entry.status,
        arrival_time: entry.status === 'LATE' ? entry.arrival_time : undefined,
        notes: entry.notes,
      }));

      const result = await bulkCreateAttendance({
        class_id: selectedClassId,
        date: selectedDate,
        records,
      });

      setMessage({
        type: 'success',
        text: `Attendance saved! ${result.present} present, ${result.absent} absent, ${result.late} late, ${result.excused} excused.`,
      });

      // Reload to get updated data
      loadAttendanceData();
    } catch (error) {
      console.error('Failed to save attendance:', error);
      setMessage({ type: 'error', text: 'Failed to save attendance. Please try again.' });
    } finally {
      setSaving(false);
    }
  }

  function markAllAs(status: AttendanceStatus) {
    setAttendanceEntries((prev) =>
      prev.map((entry) => ({
        ...entry,
        status,
        arrival_time: status === 'LATE' ? entry.arrival_time || '' : undefined,
      }))
    );
  }

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  const summary = {
    present: attendanceEntries.filter((e) => e.status === 'PRESENT').length,
    absent: attendanceEntries.filter((e) => e.status === 'ABSENT').length,
    late: attendanceEntries.filter((e) => e.status === 'LATE').length,
    excused: attendanceEntries.filter((e) => e.status === 'EXCUSED').length,
  };

  const isEditing = existingAttendance.length > 0;

  return (
    <div>
      {/* Filters */}
      <div className="card mb-6">
        <div className="card-body">
          <div className="form-row">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Select Class</label>
              <select
                className="form-select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                <option value="">Choose a class...</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.class_code})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Date</label>
              <input
                type="date"
                className="form-input date-input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Message Alert */}
      {message && (
        <div className={`alert alert-${message.type}`}>
          {message.type === 'success' ? (
            <CheckCircle size={20} />
          ) : (
            <AlertCircle size={20} />
          )}
          {message.text}
        </div>
      )}

      {/* Attendance Panel */}
      {selectedClassId && selectedDate && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                {selectedClass?.name || 'Class'} Attendance
              </h3>
              <p className="text-sm text-gray-500" style={{ marginTop: 'var(--spacing-1)' }}>
                {new Date(selectedDate).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
                {isEditing && (
                  <span
                    style={{ marginLeft: 'var(--spacing-2)', color: 'var(--color-warning-600)' }}
                  >
                    (Editing existing attendance)
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">Quick Mark:</span>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => markAllAs('PRESENT')}
                >
                  All Present
                </button>
              </div>
              <button
                className="btn btn-primary"
                onClick={handleSaveAttendance}
                disabled={saving || attendanceEntries.length === 0}
              >
                <Save size={18} />
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : attendanceEntries.length === 0 ? (
            <div className="card-body">
              <div className="empty-state">
                <Calendar className="empty-state-icon" />
                <div className="empty-state-title">No students enrolled</div>
                <div className="empty-state-text">
                  There are no students enrolled in this class yet.
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Summary Bar */}
              <div
                style={{
                  display: 'flex',
                  gap: 'var(--spacing-6)',
                  padding: 'var(--spacing-4) var(--spacing-6)',
                  backgroundColor: 'var(--color-gray-50)',
                  borderBottom: '1px solid var(--color-gray-200)',
                }}
              >
                <div className="flex items-center gap-2">
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--color-success-500)',
                    }}
                  ></div>
                  <span className="text-sm">
                    Present: <strong>{summary.present}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--color-error-500)',
                    }}
                  ></div>
                  <span className="text-sm">
                    Absent: <strong>{summary.absent}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--color-warning-500)',
                    }}
                  ></div>
                  <span className="text-sm">
                    Late: <strong>{summary.late}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--color-info-500)',
                    }}
                  ></div>
                  <span className="text-sm">
                    Excused: <strong>{summary.excused}</strong>
                  </span>
                </div>
              </div>

              {/* Student List */}
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Student ID</th>
                      <th>Status</th>
                      <th>Arrival Time</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendanceEntries.map((entry) => (
                      <tr key={entry.student.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="avatar avatar-sm">
                              {entry.student.first_name[0]}
                              {entry.student.last_name[0]}
                            </div>
                            <div>
                              <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                {entry.student.first_name} {entry.student.last_name}
                              </div>
                              <div className="text-sm text-gray-500">
                                {entry.student.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{entry.student.student_id}</td>
                        <td>
                          <div className="status-btn-group">
                            <button
                              className={`status-btn present ${
                                entry.status === 'PRESENT' ? 'selected' : ''
                              }`}
                              onClick={() => updateStudentStatus(entry.student.id, 'PRESENT')}
                              title="Present"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              className={`status-btn absent ${
                                entry.status === 'ABSENT' ? 'selected' : ''
                              }`}
                              onClick={() => updateStudentStatus(entry.student.id, 'ABSENT')}
                              title="Absent"
                            >
                              <X size={16} />
                            </button>
                            <button
                              className={`status-btn late ${
                                entry.status === 'LATE' ? 'selected' : ''
                              }`}
                              onClick={() => updateStudentStatus(entry.student.id, 'LATE')}
                              title="Late"
                            >
                              <Clock size={16} />
                            </button>
                            <button
                              className={`status-btn excused ${
                                entry.status === 'EXCUSED' ? 'selected' : ''
                              }`}
                              onClick={() => updateStudentStatus(entry.student.id, 'EXCUSED')}
                              title="Excused"
                            >
                              E
                            </button>
                          </div>
                        </td>
                        <td>
                          {entry.status === 'LATE' && (
                            <input
                              type="time"
                              className="form-input"
                              style={{ width: '120px' }}
                              value={entry.arrival_time || ''}
                              onChange={(e) =>
                                updateStudentArrivalTime(entry.student.id, e.target.value)
                              }
                              placeholder="HH:MM"
                            />
                          )}
                        </td>
                        <td>
                          {showNotesFor === entry.student.id ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                className="form-input"
                                style={{ width: '200px' }}
                                value={entry.notes || ''}
                                onChange={(e) =>
                                  updateStudentNotes(entry.student.id, e.target.value)
                                }
                                placeholder="Add notes..."
                                autoFocus
                              />
                              <button
                                className="btn btn-sm btn-secondary"
                                onClick={() => setShowNotesFor(null)}
                              >
                                Done
                              </button>
                            </div>
                          ) : (
                            <button
                              className="btn btn-sm btn-icon btn-secondary"
                              onClick={() => setShowNotesFor(entry.student.id)}
                              title={entry.notes || 'Add notes'}
                            >
                              <FileText size={16} />
                              {entry.notes && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: '-2px',
                                    right: '-2px',
                                    width: '8px',
                                    height: '8px',
                                    backgroundColor: 'var(--color-primary-500)',
                                    borderRadius: 'var(--radius-full)',
                                  }}
                                ></span>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
