import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { bulk_mark_attendance } from '../api-client';
import type { Student, AttendanceRecord, AttendanceStatus, BulkAttendanceRequest } from '../types';

export default function BulkPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { classId, date, students, existingRecords } = location.state || {};
  
  const [attendanceData, setAttendanceData] = useState<Record<string, { status: AttendanceStatus; notes: string }>>({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!classId || !students) {
      navigate('/attendance');
      return;
    }
    
    const initialData: Record<string, { status: AttendanceStatus; notes: string }> = {};
    students.forEach((student: Student) => {
      const existingRecord = existingRecords?.find((record: AttendanceRecord) => record.student_id === student.id);
      initialData[student.id] = {
        status: existingRecord?.status || 'PRESENT',
        notes: existingRecord?.notes || ''
      };
    });
    setAttendanceData(initialData);
  }, [classId, students, existingRecords, navigate]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status }
    }));
  };

  const handleNotesChange = (studentId: string, notes: string) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], notes }
    }));
  };

  const handleMarkAllPresent = () => {
    const newData = { ...attendanceData };
    students.forEach((student: Student) => {
      newData[student.id] = { ...newData[student.id], status: 'PRESENT' as AttendanceStatus };
    });
    setAttendanceData(newData);
  };

  const handleMarkAllAbsent = () => {
    const newData = { ...attendanceData };
    students.forEach((student: Student) => {
      newData[student.id] = { ...newData[student.id], status: 'ABSENT' as AttendanceStatus };
    });
    setAttendanceData(newData);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const records = students.map((student: Student) => ({
        student_id: student.id,
        status: attendanceData[student.id].status,
        notes: attendanceData[student.id].notes
      }));

      const bulkRequest: BulkAttendanceRequest = {
        class_id: classId,
        date: date,
        marked_by: '00000000-0000-0000-0000-000000000000',
        records: records
      };

      await bulk_mark_attendance(bulkRequest);
      setToast('Attendance marked successfully');
      setTimeout(() => {
        navigate('/attendance');
      }, 1500);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (!classId || !students) {
    return null;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Mark Attendance</h1>
        <p className="page-description">Mark attendance for {date}</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Bulk Attendance Marking</h2>
          <div className="bulk-actions">
            <div className="bulk-controls">
              <button
                className="btn btn-success btn-sm"
                onClick={handleMarkAllPresent}
                disabled={loading}
              >
                Mark All Present
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={handleMarkAllAbsent}
                disabled={loading}
              >
                Mark All Absent
              </button>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className="btn btn-secondary"
                onClick={() => navigate('/attendance')}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          </div>
        </div>
        <div className="card-content">
          <div className="attendance-grid">
            {students.map((student: Student) => (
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
                  <div className="radio-group">
                    <label className="radio-label">
                      <input
                        type="radio"
                        name={`status-${student.id}`}
                        checked={attendanceData[student.id]?.status === 'PRESENT'}
                        onChange={() => handleStatusChange(student.id, 'PRESENT')}
                      />
                      Present
                    </label>
                    <label className="radio-label">
                      <input
                        type="radio"
                        name={`status-${student.id}`}
                        checked={attendanceData[student.id]?.status === 'ABSENT'}
                        onChange={() => handleStatusChange(student.id, 'ABSENT')}
                      />
                      Absent
                    </label>
                  </div>
                  <input
                    type="text"
                    className="input"
                    placeholder="Notes"
                    value={attendanceData[student.id]?.notes || ''}
                    onChange={(e) => handleNotesChange(student.id, e.target.value)}
                    style={{ marginTop: '0.5rem', width: '100%' }}
                  />
                </div>
              </div>
            ))}
          </div>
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