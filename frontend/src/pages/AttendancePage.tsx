import { useState, useEffect } from 'react';
import { get_classes, get_students, get_attendance_records } from '../api-client';
import { useNavigate } from 'react-router-dom';
import type { Class, Student, AttendanceRecord } from '../types';

export default function AttendancePage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadStudentsAndAttendance = async () => {
    if (!selectedClassId) return;
    setLoading(true);
    try {
      const [studentsResponse, attendanceResponse] = await Promise.all([
        get_students({ class_id: selectedClassId }),
        get_attendance_records({ class_id: selectedClassId, date: selectedDate })
      ]);
      setStudents(studentsResponse.students);
      setAttendanceRecords(attendanceResponse.records);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    loadStudentsAndAttendance();
  }, [selectedClassId, selectedDate]);

  const handleBulkAttendance = () => {
    if (!selectedClassId) {
      setToast('Please select a class');
      return;
    }
    navigate('/bulk', { 
      state: { 
        classId: selectedClassId, 
        date: selectedDate,
        students: students,
        existingRecords: attendanceRecords
      }
    });
  };

  const getAttendanceForStudent = (studentId: string) => {
    return attendanceRecords.find(record => record.student_id === studentId);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance</h1>
        <p className="page-description">Daily attendance marking interface</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Mark Attendance</h2>
          <button
            className="btn btn-primary"
            onClick={handleBulkAttendance}
            disabled={!selectedClassId || students.length === 0}
          >
            Mark Attendance
          </button>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Class</label>
              <select
                className="select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                required
              >
                <option value="">Select Class</option>
                {classes.map(classItem => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name} ({classItem.grade})
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="filter-label">Date</label>
              <input
                type="date"
                className="input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading students and attendance...</div>
          ) : selectedClassId && students.length > 0 ? (
            <div className="attendance-grid">
              {students.map(student => {
                const attendanceRecord = getAttendanceForStudent(student.id);
                return (
                  <div key={student.id} className="student-card">
                    <div className="student-info">
                      <div className="student-name">
                        {student.first_name} {student.last_name}
                      </div>
                      <div className="student-number">
                        #{student.student_number}
                      </div>
                    </div>
                    <div className="attendance-controls">
                      {attendanceRecord ? (
                        <span className={`badge ${attendanceRecord.status === 'PRESENT' ? 'badge-success' : 'badge-danger'}`}>
                          {attendanceRecord.status}
                        </span>
                      ) : (
                        <span className="badge badge-warning">Not Marked</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : selectedClassId && students.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👥</div>
              <p>No students found in this class</p>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🎯</div>
              <p>Select a class to view students</p>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}