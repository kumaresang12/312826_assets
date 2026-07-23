import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, TrendingUp } from 'lucide-react';
import { api } from '../../api-client';
import type { Student, StudentAttendanceSummary, StudentAttendanceRecord } from '../../types';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge, { getStatusBadgeVariant } from '../../components/common/Badge';

export default function StudentAttendancePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<StudentAttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 3);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const studentId = id || user?.student_id;

  useEffect(() => {
    if (studentId) {
      fetchData();
    }
  }, [studentId, startDate, endDate]);

  const fetchData = async () => {
    if (!studentId) return;
    setIsLoading(true);
    try {
      const [studentData, attendanceData] = await Promise.all([
        api.getStudent(studentId),
        api.getStudentAttendance(studentId, { start_date: startDate, end_date: endDate }),
      ]);
      setStudent(studentData);
      setAttendance(attendanceData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="loading-container">
        <LoadingSpinner />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="empty-state">
        <p>Student not found</p>
      </div>
    );
  }

  const records = attendance?.records || [];
  const presentDays = attendance?.present_days || 0;
  const absentDays = attendance?.absent_days || 0;
  const lateDays = attendance?.late_days || 0;
  const percentage = attendance?.attendance_percentage || 0;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Attendance</h1>
          <p className="page-subtitle">
            {student.name} - {student.class_name} {student.section_name}
          </p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Overall</div>
            <div className="stat-value">{percentage.toFixed(1)}%</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Present</div>
            <div className="stat-value">{presentDays}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon danger">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Absent</div>
            <div className="stat-value">{absentDays}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">
            <Calendar size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Late</div>
            <div className="stat-value">{lateDays}</div>
          </div>
        </div>
      </div>
      <div className="card" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card-header">
          <h3 className="card-title">Attendance Records</h3>
          <div className="flex gap-2">
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {records.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r: StudentAttendanceRecord, i: number) => (
                    <tr key={i}>
                      <td>{r.date}</td>
                      <td>{r.subject_name || '-'}</td>
                      <td>
                        <Badge variant={getStatusBadgeVariant(r.status)}>
                          {r.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td>{r.remarks || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No attendance records found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
