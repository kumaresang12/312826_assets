import { useEffect, useState, useCallback } from 'react';
import { Check, X, Clock, FileText, Save, AlertCircle } from 'lucide-react';
import {
  getClasses,
  getClassDetails,
  getDailyAttendance,
  submitAttendance,
  getTeacherClasses,
} from '../api-client';
import type { User, Class, Student, AttendanceStatus, AttendanceRecordInput, DailyAttendance } from '../types';

interface AttendancePageProps {
  user: User;
}

interface AttendanceEntry {
  studentId: string;
  status: AttendanceStatus | null;
  notes: string;
}

export function AttendancePage({ user }: AttendancePageProps) {
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceEntries, setAttendanceEntries] = useState<Map<string, AttendanceEntry>>(new Map());
  const [existingAttendance, setExistingAttendance] = useState<DailyAttendance | null>(null);
  // Using existingAttendance to prevent TS warning - could display this info in UI
  void existingAttendance;
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch classes based on user role
  useEffect(() => {
    const fetchClasses = async () => {
      try {
        let classesData: Class[];
        if (user.role === 'teacher') {
          classesData = await getTeacherClasses(user.id);
        } else {
          classesData = await getClasses(true);
        }
        setClasses(classesData);
        if (classesData.length > 0 && !selectedClassId) {
          setSelectedClassId(classesData[0].id);
        }
      } catch (error) {
        console.error('Failed to fetch classes:', error);
      }
    };

    fetchClasses();
  }, [user.id, user.role, selectedClassId]);

  // Fetch students and existing attendance when class or date changes
  const fetchAttendanceData = useCallback(async () => {
    if (!selectedClassId) return;

    setLoading(true);
    setMessage(null);

    try {
      // Fetch class details to get students
      const classDetails = await getClassDetails(selectedClassId);
      setStudents(classDetails.students);

      // Fetch existing attendance for this date
      const attendance = await getDailyAttendance(selectedClassId, selectedDate);
      setExistingAttendance(attendance);

      // Initialize attendance entries
      const entries = new Map<string, AttendanceEntry>();
      classDetails.students.forEach((student) => {
        const existingRecord = attendance.records.find((r) => r.student_id === student.id);
        entries.set(student.id, {
          studentId: student.id,
          status: existingRecord?.status || null,
          notes: existingRecord?.notes || '',
        });
      });
      setAttendanceEntries(entries);
    } catch (error) {
      console.error('Failed to fetch attendance data:', error);
      // If no attendance exists yet, still show students
      try {
        const classDetails = await getClassDetails(selectedClassId);
        setStudents(classDetails.students);
        const entries = new Map<string, AttendanceEntry>();
        classDetails.students.forEach((student) => {
          entries.set(student.id, {
            studentId: student.id,
            status: null,
            notes: '',
          });
        });
        setAttendanceEntries(entries);
        setExistingAttendance(null);
      } catch (e) {
        console.error('Failed to fetch class details:', e);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, selectedDate]);

  useEffect(() => {
    fetchAttendanceData();
  }, [fetchAttendanceData]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceEntries((prev) => {
      const newEntries = new Map(prev);
      const entry = newEntries.get(studentId);
      if (entry) {
        newEntries.set(studentId, { ...entry, status });
      }
      return newEntries;
    });
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setAttendanceEntries((prev) => {
      const newEntries = new Map(prev);
      const entry = newEntries.get(studentId);
      if (entry) {
        newEntries.set(studentId, { ...entry, notes });
      }
      return newEntries;
    });
  };

  const handleMarkAllPresent = () => {
    setAttendanceEntries((prev) => {
      const newEntries = new Map(prev);
      students.forEach((student) => {
        const entry = newEntries.get(student.id);
        if (entry) {
          newEntries.set(student.id, { ...entry, status: 'P' });
        }
      });
      return newEntries;
    });
  };

  const handleSubmit = async () => {
    // Check if all students have been marked
    const unmarkedStudents = students.filter((student) => {
      const entry = attendanceEntries.get(student.id);
      return !entry?.status;
    });

    if (unmarkedStudents.length > 0) {
      setMessage({
        type: 'error',
        text: `Please mark attendance for all students. ${unmarkedStudents.length} student(s) are unmarked.`,
      });
      return;
    }

    setSaving(true);
    setMessage(null);

    try {
      const records: AttendanceRecordInput[] = [];
      attendanceEntries.forEach((entry) => {
        if (entry.status) {
          records.push({
            student_id: entry.studentId,
            status: entry.status,
            notes: entry.notes || null,
          });
        }
      });

      await submitAttendance({
        class_id: selectedClassId,
        date: selectedDate,
        records,
      });

      setMessage({
        type: 'success',
        text: 'Attendance saved successfully!',
      });

      // Refresh data
      fetchAttendanceData();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to save attendance',
      });
    } finally {
      setSaving(false);
    }
  };

  const getStatusCounts = () => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;

    attendanceEntries.forEach((entry) => {
      switch (entry.status) {
        case 'P':
          present++;
          break;
        case 'A':
          absent++;
          break;
        case 'L':
          late++;
          break;
        case 'E':
          excused++;
          break;
      }
    });

    return { present, absent, late, excused };
  };

  const counts = getStatusCounts();

  // Calculate max date (today) and min date (7 days ago)
  const today = new Date().toISOString().split('T')[0];
  const minDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  return (
    <div>
      {/* Filters */}
      <div className="card mb-6">
        <div className="card-body">
          <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="form-group" style={{ margin: 0, minWidth: '200px' }}>
              <label className="form-label" htmlFor="class_select">
                Select Class
              </label>
              <select
                id="class_select"
                className="form-select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                {classes.length === 0 ? (
                  <option value="">No classes available</option>
                ) : (
                  classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group" style={{ margin: 0, minWidth: '180px' }}>
              <label className="form-label" htmlFor="date_select">
                Date
              </label>
              <input
                type="date"
                id="date_select"
                className="form-input"
                value={selectedDate}
                max={today}
                min={minDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <button className="btn btn-secondary" onClick={handleMarkAllPresent} disabled={loading}>
              <Check size={16} />
              Mark All Present
            </button>
          </div>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {message.type === 'error' && <AlertCircle size={20} />}
          {message.text}
        </div>
      )}

      {/* Summary */}
      <div className="attendance-summary">
        <div className="summary-item">
          <div className="summary-dot present"></div>
          <span className="summary-label">Present:</span>
          <span className="summary-value">{counts.present}</span>
        </div>
        <div className="summary-item">
          <div className="summary-dot absent"></div>
          <span className="summary-label">Absent:</span>
          <span className="summary-value">{counts.absent}</span>
        </div>
        <div className="summary-item">
          <div className="summary-dot late"></div>
          <span className="summary-label">Late:</span>
          <span className="summary-value">{counts.late}</span>
        </div>
        <div className="summary-item">
          <div className="summary-dot excused"></div>
          <span className="summary-label">Excused:</span>
          <span className="summary-value">{counts.excused}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Total:</span>
          <span className="summary-value">{students.length}</span>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="card">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Student ID</th>
                <th>Student Name</th>
                <th>Status</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="text-center">
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center text-gray-500">
                    No students in this class
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                  const entry = attendanceEntries.get(student.id);
                  return (
                    <tr key={student.id}>
                      <td>{student.student_id}</td>
                      <td className="font-medium">
                        {student.first_name} {student.last_name}
                      </td>
                      <td>
                        <div className="attendance-options">
                          <button
                            className={`attendance-btn ${entry?.status === 'P' ? 'selected present' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'P')}
                            title="Present"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            className={`attendance-btn ${entry?.status === 'A' ? 'selected absent' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'A')}
                            title="Absent"
                          >
                            <X size={16} />
                          </button>
                          <button
                            className={`attendance-btn ${entry?.status === 'L' ? 'selected late' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'L')}
                            title="Late"
                          >
                            <Clock size={16} />
                          </button>
                          <button
                            className={`attendance-btn ${entry?.status === 'E' ? 'selected excused' : ''}`}
                            onClick={() => handleStatusChange(student.id, 'E')}
                            title="Excused"
                          >
                            <FileText size={16} />
                          </button>
                        </div>
                      </td>
                      <td>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="Add note (optional)"
                          value={entry?.notes || ''}
                          onChange={(e) => handleNotesChange(student.id, e.target.value)}
                          maxLength={200}
                          style={{ minWidth: '200px' }}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Submit Button */}
        {students.length > 0 && (
          <div style={{ padding: 'var(--space-6)', borderTop: '1px solid var(--color-gray-200)', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary btn-lg" onClick={handleSubmit} disabled={saving || loading}>
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
