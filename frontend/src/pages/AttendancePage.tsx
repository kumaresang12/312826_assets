import React, { useState, useEffect } from 'react'
import { get_classes, get_students, mark_attendance } from '../api-client'
import type { ClassResponse, StudentResponse, MarkAttendanceRequest, AttendanceStatus } from '../types'
import { ATTENDANCE_STATUS_OPTIONS } from '../types'

interface AttendanceRecord {
  student_id: string;
  status: AttendanceStatus;
  notes?: string;
}

function AttendancePage() {
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceRecord>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async () => {
    try {
      const data = await get_classes();
      setClasses(data.items);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const loadStudents = async (classId: string) => {
    if (!classId) return;
    setLoading(true);
    try {
      const data = await get_students({ class_id: classId });
      setStudents(data.items);
      const records: Record<string, AttendanceRecord> = {};
      data.items.forEach(student => {
        records[student.id] = {
          student_id: student.id,
          status: 'present'
        };
      });
      setAttendanceRecords(records);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      loadStudents(selectedClassId);
    }
  }, [selectedClassId]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const updateAttendance = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !selectedDate) {
      setToast('Please select a class and date');
      return;
    }

    setSubmitting(true);
    try {
      const request: MarkAttendanceRequest = {
        class_id: selectedClassId,
        date: selectedDate,
        attendance_records: Object.values(attendanceRecords)
      };
      
      await mark_attendance(request);
      setToast('Attendance marked successfully');
      
      // Reset form
      setSelectedClassId('');
      setStudents([]);
      setAttendanceRecords({});
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-description">Mark attendance for students in a class</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Attendance Form</h2>
        </div>
        <div className="card-content">
          <form onSubmit={handleSubmit}>
            <div className="filters">
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className="form-select"
                  value={selectedClassId}
                  onChange={e => setSelectedClassId(e.target.value)}
                  required
                >
                  <option value="">Select Class</option>
                  {classes.map(cls => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} - Grade {cls.grade} ({cls.teacher_name})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  required
                />
              </div>
            </div>

            {loading && (
              <div className="loading">
                <div className="spinner"></div>
              </div>
            )}

            {students.length > 0 && (
              <div className="attendance-grid">
                <h3 style={{ margin: '1rem 0' }}>Students</h3>
                {students.map(student => (
                  <div key={student.id} className="student-row">
                    <div className="student-info">
                      <div className="student-name">
                        {student.first_name} {student.last_name}
                      </div>
                      <div className="student-number">
                        #{student.student_number}
                      </div>
                    </div>
                    <div className="attendance-options">
                      {ATTENDANCE_STATUS_OPTIONS.map(status => (
                        <label key={status} className="attendance-radio">
                          <input
                            type="radio"
                            name={`attendance-${student.id}`}
                            value={status}
                            checked={attendanceRecords[student.id]?.status === status}
                            onChange={() => updateAttendance(student.id, status)}
                          />
                          <span className={`status-badge status-${status}`}>
                            {status}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
                
                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={submitting || students.length === 0}
                  >
                    {submitting ? 'Submitting...' : 'Mark Attendance'}
                  </button>
                </div>
              </div>
            )}

            {selectedClassId && !loading && students.length === 0 && (
              <div className="empty-state">
                <p>No students found in this class</p>
              </div>
            )}
          </form>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default AttendancePage;