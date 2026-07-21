import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  X,
  Clock,
  FileText,
  AlertTriangle,
  Save,
  ChevronDown,
} from 'lucide-react';
import {
  getClasses,
  getClassStudents,
  bulkCreateAttendance,
  getAttendance,
} from '../api-client';
import type {
  ClassModel,
  Student,
  AttendanceStatus,
  AttendanceRecordInput,
  AttendanceRecord,
} from '../types';

interface StudentAttendance {
  student: Student;
  status: AttendanceStatus;
  arrival_time: string;
  notes: string;
}

export default function AttendanceMarking() {
  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [selectedClass, setSelectedClass] = useState<ClassModel | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Map<string, StudentAttendance>>(new Map());
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [existingRecords, setExistingRecords] = useState<AttendanceRecord[]>([]);
  const [expandedNotes, setExpandedNotes] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchStudentsAndAttendance();
    }
  }, [selectedClass, selectedDate]);

  async function fetchClasses() {
    try {
      setLoading(true);
      const data = await getClasses({ is_active: true });
      setClasses(data);
      if (data.length > 0) {
        setSelectedClass(data[0]);
      }
    } catch (err) {
      setError('Failed to load classes');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchStudentsAndAttendance() {
    if (!selectedClass) return;

    try {
      setLoadingStudents(true);
      const [studentsData, existingAttendance] = await Promise.all([
        getClassStudents(selectedClass.id),
        getAttendance({
          class_id: selectedClass.id,
          date_from: selectedDate,
          date_to: selectedDate,
        }),
      ]);

      setStudents(studentsData);
      setExistingRecords(existingAttendance);

      // Initialize attendance map
      const attendanceMap = new Map<string, StudentAttendance>();
      studentsData.forEach((student) => {
        const existing = existingAttendance.find((r) => r.student_id === student.id);
        attendanceMap.set(student.id, {
          student,
          status: existing?.status || 'PRESENT',
          arrival_time: existing?.arrival_time || '',
          notes: existing?.notes || '',
        });
      });
      setAttendance(attendanceMap);
    } catch (err) {
      setError('Failed to load students');
      console.error(err);
    } finally {
      setLoadingStudents(false);
    }
  }

  function updateStudentStatus(studentId: string, status: AttendanceStatus) {
    setAttendance((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(studentId);
      if (current) {
        newMap.set(studentId, {
          ...current,
          status,
          arrival_time: status === 'LATE' ? current.arrival_time || '09:15' : '',
        });
      }
      return newMap;
    });
  }

  function updateArrivalTime(studentId: string, time: string) {
    setAttendance((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(studentId);
      if (current) {
        newMap.set(studentId, { ...current, arrival_time: time });
      }
      return newMap;
    });
  }

  function updateNotes(studentId: string, notes: string) {
    setAttendance((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(studentId);
      if (current) {
        newMap.set(studentId, { ...current, notes });
      }
      return newMap;
    });
  }

  function toggleNotes(studentId: string) {
    setExpandedNotes((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(studentId)) {
        newSet.delete(studentId);
      } else {
        newSet.add(studentId);
      }
      return newSet;
    });
  }

  function markAllAs(status: AttendanceStatus) {
    setAttendance((prev) => {
      const newMap = new Map(prev);
      prev.forEach((value, key) => {
        newMap.set(key, {
          ...value,
          status,
          arrival_time: status === 'LATE' ? '09:15' : '',
        });
      });
      return newMap;
    });
  }

  async function handleSave() {
    if (!selectedClass) return;

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const records: AttendanceRecordInput[] = [];
      attendance.forEach((value) => {
        records.push({
          student_id: value.student.id,
          status: value.status,
          arrival_time: value.status === 'LATE' ? value.arrival_time : undefined,
          notes: value.notes || undefined,
        });
      });

      const result = await bulkCreateAttendance({
        class_id: selectedClass.id,
        date: selectedDate,
        records,
      });

      setSuccess(
        `Attendance saved successfully! ${result.present} present, ${result.absent} absent, ${result.late} late, ${result.excused} excused.`
      );

      // Refresh to get the updated records
      fetchStudentsAndAttendance();
    } catch (err) {
      setError('Failed to save attendance');
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  const statusButtons: { status: AttendanceStatus; label: string; icon: React.ReactNode }[] = [
    { status: 'PRESENT', label: 'Present', icon: <Check size={14} /> },
    { status: 'ABSENT', label: 'Absent', icon: <X size={14} /> },
    { status: 'LATE', label: 'Late', icon: <Clock size={14} /> },
    { status: 'EXCUSED', label: 'Excused', icon: <FileText size={14} /> },
  ];

  // Calculate summary
  const summary = {
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
  };
  attendance.forEach((value) => {
    summary[value.status.toLowerCase() as keyof typeof summary]++;
  });

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-skeleton" style={{ height: '48px', marginBottom: '24px' }} />
        <div className="loading-skeleton" style={{ height: '400px' }} />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-subtitle">Record student attendance for classes</p>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 'var(--spacing-4)' }}>
            <AlertTriangle className="alert-icon" />
            <div className="alert-content">
              <div className="alert-description">{error}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setError(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="alert alert-success" style={{ marginBottom: 'var(--spacing-4)' }}>
            <Check className="alert-icon" />
            <div className="alert-content">
              <div className="alert-description">{success}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setSuccess(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        {existingRecords.length > 0 && (
          <div className="alert alert-info" style={{ marginBottom: 'var(--spacing-4)' }}>
            <FileText className="alert-icon" />
            <div className="alert-content">
              <div className="alert-description">
                Attendance already marked for this date. You are in editing mode.
              </div>
            </div>
          </div>
        )}

        <div className="toolbar">
          <div className="toolbar-left">
            <div className="filter-group">
              <label className="filter-label">Class:</label>
              <select
                className="form-select"
                value={selectedClass?.id || ''}
                onChange={(e) => {
                  const cls = classes.find((c) => c.id === e.target.value);
                  setSelectedClass(cls || null);
                }}
                style={{ width: '240px' }}
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.class_code} - {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Date:</label>
              <div style={{ position: 'relative' }}>
                <Calendar
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-tertiary)',
                  }}
                />
                <input
                  type="date"
                  className="form-input"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  style={{ paddingLeft: '36px', width: '180px' }}
                />
              </div>
            </div>
          </div>

          <div className="toolbar-right">
            <div className="filter-group">
              <label className="filter-label">Mark all:</label>
              <select
                className="form-select"
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    markAllAs(e.target.value as AttendanceStatus);
                  }
                }}
                style={{ width: '140px' }}
              >
                <option value="">Select...</option>
                <option value="PRESENT">Present</option>
                <option value="ABSENT">Absent</option>
                <option value="LATE">Late</option>
                <option value="EXCUSED">Excused</option>
              </select>
            </div>

            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving || students.length === 0}
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          </div>
        </div>

        {/* Summary Bar */}
        {students.length > 0 && (
          <div
            style={{
              display: 'flex',
              gap: 'var(--spacing-4)',
              marginBottom: 'var(--spacing-6)',
              padding: 'var(--spacing-4)',
              background: 'var(--bg-primary)',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--color-gray-200)',
            }}
          >
            <div className="flex items-center gap-2">
              <span className="badge badge-present">{summary.present}</span>
              <span className="text-sm text-secondary">Present</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="badge badge-absent">{summary.absent}</span>
              <span className="text-sm text-secondary">Absent</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="badge badge-late">{summary.late}</span>
              <span className="text-sm text-secondary">Late</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="badge badge-excused">{summary.excused}</span>
              <span className="text-sm text-secondary">Excused</span>
            </div>
            <div style={{ marginLeft: 'auto' }} className="flex items-center gap-2">
              <span className="text-sm text-secondary">Total: {students.length}</span>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-body" style={{ padding: 0 }}>
            {loadingStudents ? (
              <div style={{ padding: 'var(--spacing-6)' }}>
                <div className="loading-skeleton" style={{ height: '60px', marginBottom: '12px' }} />
                <div className="loading-skeleton" style={{ height: '60px', marginBottom: '12px' }} />
                <div className="loading-skeleton" style={{ height: '60px' }} />
              </div>
            ) : students.length === 0 ? (
              <div className="empty-state">
                <AlertTriangle className="empty-state-icon" />
                <h3 className="empty-state-title">No students enrolled</h3>
                <p className="empty-state-description">
                  This class has no enrolled students. Add students to the class first.
                </p>
              </div>
            ) : (
              <div className="attendance-grid" style={{ padding: 'var(--spacing-4)' }}>
                {students.map((student) => {
                  const studentAttendance = attendance.get(student.id);
                  if (!studentAttendance) return null;

                  const isExpanded = expandedNotes.has(student.id);

                  return (
                    <div key={student.id} className="attendance-row">
                      <div className="attendance-student">
                        <div className="attendance-student-name">
                          {student.first_name} {student.last_name}
                        </div>
                        <div className="attendance-student-id">
                          {student.student_id} • Grade {student.grade || '—'}
                        </div>
                      </div>

                      <div className="attendance-status-buttons">
                        {statusButtons.map(({ status, label, icon }) => (
                          <button
                            key={status}
                            className={`status-btn ${
                              studentAttendance.status === status
                                ? `active-${status.toLowerCase()}`
                                : ''
                            }`}
                            onClick={() => updateStudentStatus(student.id, status)}
                          >
                            {icon}
                            <span style={{ marginLeft: '4px' }}>{label}</span>
                          </button>
                        ))}
                      </div>

                      {studentAttendance.status === 'LATE' && (
                        <div className="flex items-center gap-2">
                          <Clock size={14} style={{ color: 'var(--text-tertiary)' }} />
                          <input
                            type="time"
                            className="form-input"
                            value={studentAttendance.arrival_time}
                            onChange={(e) => updateArrivalTime(student.id, e.target.value)}
                            style={{ width: '120px' }}
                          />
                        </div>
                      )}

                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => toggleNotes(student.id)}
                        title="Add notes"
                      >
                        <FileText size={16} />
                        <ChevronDown
                          size={14}
                          style={{
                            transform: isExpanded ? 'rotate(180deg)' : 'none',
                            transition: 'transform 0.2s',
                          }}
                        />
                      </button>

                      {isExpanded && (
                        <div style={{ width: '100%', marginTop: 'var(--spacing-2)' }}>
                          <textarea
                            className="form-textarea"
                            placeholder="Add notes..."
                            value={studentAttendance.notes}
                            onChange={(e) => updateNotes(student.id, e.target.value)}
                            rows={2}
                            style={{ minHeight: '60px' }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
