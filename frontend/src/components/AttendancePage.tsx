import { useState, useEffect } from 'react';
import {
  getClasses,
  getClassStudents,
  getClassDateAttendance,
  bulkMarkAttendance,
} from '../api-client';
import type {
  ClassInfo,
  Student,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceRecordInput,
} from '../types';

interface StudentAttendanceState {
  student_id: string;
  status: AttendanceStatus;
  arrival_time: string;
  notes: string;
}

function AttendancePage() {
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceState, setAttendanceState] = useState<Map<string, StudentAttendanceState>>(
    new Map()
  );
  const [existingRecords, setExistingRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      loadClassData();
    }
  }, [selectedClass, selectedDate]);

  async function loadClasses() {
    try {
      setLoading(true);
      const data = await getClasses({ page_size: 100, is_active: true });
      setClasses(data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load classes');
    } finally {
      setLoading(false);
    }
  }

  async function loadClassData() {
    if (!selectedClass) return;

    try {
      setLoading(true);
      const [studentsData, attendanceData] = await Promise.all([
        getClassStudents(selectedClass.id),
        getClassDateAttendance(selectedClass.id, selectedDate),
      ]);

      setStudents(studentsData);
      setExistingRecords(attendanceData.records);

      // Initialize attendance state
      const existingMap = new Map(
        attendanceData.records.map((r) => [r.student_id, r])
      );

      const newState = new Map<string, StudentAttendanceState>();
      studentsData.forEach((student) => {
        const existing = existingMap.get(student.id);
        newState.set(student.id, {
          student_id: student.id,
          status: existing?.status || 'PRESENT',
          arrival_time: existing?.arrival_time || '',
          notes: existing?.notes || '',
        });
      });

      setAttendanceState(newState);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load class data');
    } finally {
      setLoading(false);
    }
  }

  function updateStudentStatus(studentId: string, status: AttendanceStatus) {
    setAttendanceState((prev) => {
      const newState = new Map(prev);
      const current = newState.get(studentId);
      if (current) {
        newState.set(studentId, {
          ...current,
          status,
          arrival_time: status === 'LATE' ? current.arrival_time || '' : '',
        });
      }
      return newState;
    });
  }

  function updateStudentArrivalTime(studentId: string, time: string) {
    setAttendanceState((prev) => {
      const newState = new Map(prev);
      const current = newState.get(studentId);
      if (current) {
        newState.set(studentId, { ...current, arrival_time: time });
      }
      return newState;
    });
  }

  function updateStudentNotes(studentId: string, notes: string) {
    setAttendanceState((prev) => {
      const newState = new Map(prev);
      const current = newState.get(studentId);
      if (current) {
        newState.set(studentId, { ...current, notes });
      }
      return newState;
    });
  }

  function markAllAs(status: AttendanceStatus) {
    setAttendanceState((prev) => {
      const newState = new Map(prev);
      newState.forEach((value, key) => {
        newState.set(key, { ...value, status });
      });
      return newState;
    });
  }

  async function handleSave() {
    if (!selectedClass) return;

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const records: AttendanceRecordInput[] = Array.from(attendanceState.values()).map(
        (state) => ({
          student_id: state.student_id,
          status: state.status,
          arrival_time: state.status === 'LATE' && state.arrival_time ? state.arrival_time : null,
          notes: state.notes || null,
        })
      );

      const result = await bulkMarkAttendance({
        class_id: selectedClass.id,
        date: selectedDate,
        records,
      });

      setSuccess(
        `Attendance saved! Present: ${result.present}, Absent: ${result.absent}, Late: ${result.late}, Excused: ${result.excused}. Attendance rate: ${result.attendance_rate.toFixed(1)}%`
      );

      // Reload to get updated records
      await loadClassData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  }

  const statusCounts = {
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
  };
  attendanceState.forEach((state) => {
    statusCounts[state.status.toLowerCase() as keyof typeof statusCounts]++;
  });

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Record daily attendance for your classes</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {!selectedClass ? (
        <div>
          <h2 style={{ marginBottom: 'var(--spacing-md)' }}>Select a Class</h2>
          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : classes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📝</div>
              <h3 className="empty-state-title">No Classes Available</h3>
              <p>Create classes first to mark attendance.</p>
            </div>
          ) : (
            <div className="class-selector">
              {classes.map((cls) => (
                <div
                  key={cls.id}
                  className="class-card"
                  onClick={() => setSelectedClass(cls)}
                >
                  <div className="class-card-name">{cls.name}</div>
                  <div className="class-card-info">
                    <div>{cls.class_code}</div>
                    <div>{cls.subject || 'No subject'} • {cls.room || 'No room'}</div>
                    <div>Teacher: {cls.teacher_name || 'Not assigned'}</div>
                    <div>{cls.enrolled_count} students enrolled</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          <div className="toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedClass(null)}
              >
                ← Back
              </button>
              <div>
                <strong>{selectedClass.name}</strong>
                <span style={{ color: 'var(--color-text-light)', marginLeft: 'var(--spacing-sm)' }}>
                  ({selectedClass.class_code})
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-sm)' }}>
                <span>Date:</span>
                <input
                  type="date"
                  value={selectedDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </label>
              <button
                className="btn btn-success"
                onClick={handleSave}
                disabled={saving || students.length === 0}
              >
                {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>

          {existingRecords.length > 0 && (
            <div className="alert alert-warning" style={{ marginBottom: 'var(--spacing-md)' }}>
              Attendance already marked for this date. You are now in edit mode.
            </div>
          )}

          <div style={{ marginBottom: 'var(--spacing-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 'var(--spacing-sm)' }}>
              <span>Quick actions:</span>
              <button className="btn btn-sm btn-secondary" onClick={() => markAllAs('PRESENT')}>
                All Present
              </button>
              <button className="btn btn-sm btn-secondary" onClick={() => markAllAs('ABSENT')}>
                All Absent
              </button>
            </div>
            <div style={{ display: 'flex', gap: 'var(--spacing-md)', fontSize: 'var(--font-size-sm)' }}>
              <span>
                <span className="badge badge-present">{statusCounts.present}</span> Present
              </span>
              <span>
                <span className="badge badge-absent">{statusCounts.absent}</span> Absent
              </span>
              <span>
                <span className="badge badge-late">{statusCounts.late}</span> Late
              </span>
              <span>
                <span className="badge badge-excused">{statusCounts.excused}</span> Excused
              </span>
            </div>
          </div>

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : students.length === 0 ? (
            <div className="card">
              <div className="card-body">
                <div className="empty-state">
                  <div className="empty-state-icon">👥</div>
                  <h3 className="empty-state-title">No Students Enrolled</h3>
                  <p>Enroll students in this class to mark attendance.</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="card">
              <div className="card-body">
                <div className="attendance-grid">
                  {students.map((student) => {
                    const state = attendanceState.get(student.id);
                    if (!state) return null;

                    return (
                      <div key={student.id} className="attendance-row">
                        <div className="student-info">
                          <span className="student-name">
                            {student.first_name} {student.last_name}
                          </span>
                          <span className="student-id">{student.student_id}</span>
                        </div>

                        <div className="status-buttons">
                          <button
                            className={`status-btn ${state.status === 'PRESENT' ? 'active-present' : ''}`}
                            onClick={() => updateStudentStatus(student.id, 'PRESENT')}
                          >
                            Present
                          </button>
                          <button
                            className={`status-btn ${state.status === 'ABSENT' ? 'active-absent' : ''}`}
                            onClick={() => updateStudentStatus(student.id, 'ABSENT')}
                          >
                            Absent
                          </button>
                          <button
                            className={`status-btn ${state.status === 'LATE' ? 'active-late' : ''}`}
                            onClick={() => updateStudentStatus(student.id, 'LATE')}
                          >
                            Late
                          </button>
                          <button
                            className={`status-btn ${state.status === 'EXCUSED' ? 'active-excused' : ''}`}
                            onClick={() => updateStudentStatus(student.id, 'EXCUSED')}
                          >
                            Excused
                          </button>
                        </div>

                        <div style={{ display: 'flex', gap: 'var(--spacing-sm)', alignItems: 'center' }}>
                          {state.status === 'LATE' && (
                            <input
                              type="time"
                              value={state.arrival_time}
                              onChange={(e) => updateStudentArrivalTime(student.id, e.target.value)}
                              placeholder="Arrival time"
                              style={{
                                padding: 'var(--spacing-xs) var(--spacing-sm)',
                                border: '1px solid var(--color-border)',
                                borderRadius: 'var(--radius-sm)',
                                fontSize: 'var(--font-size-sm)',
                              }}
                            />
                          )}
                          <input
                            type="text"
                            value={state.notes}
                            onChange={(e) => updateStudentNotes(student.id, e.target.value)}
                            placeholder="Notes (optional)"
                            style={{
                              padding: 'var(--spacing-xs) var(--spacing-sm)',
                              border: '1px solid var(--color-border)',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: 'var(--font-size-sm)',
                              width: '150px',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AttendancePage;
