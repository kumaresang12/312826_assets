import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ChevronLeft,
  AlertTriangle,
  Calendar,
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock,
  FileText
} from 'lucide-react';
import { getStudent, getStudentAttendanceHistory, getClass } from '../api-client';
import type { 
  StudentAttendanceHistory, 
  StudentAttendanceRecord,
  ClassWithStats
} from '../types';
import { AttendanceStatusLabels } from '../types';

export default function StudentDetail() {
  const { studentId } = useParams<{ studentId: string }>();
  
  const [student, setStudent] = useState<StudentAttendanceHistory | null>(null);
  const [history, setHistory] = useState<StudentAttendanceRecord[]>([]);
  const [classData, setClassData] = useState<ClassWithStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (studentId) {
      loadStudentData(studentId);
    }
  }, [studentId]);

  const loadStudentData = async (id: string) => {
    try {
      setLoading(true);
      const studentData = await getStudent(id);
      setStudent(studentData);
      
      // Load attendance history (30 days)
      const today = new Date();
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(today.getDate() - 30);
      
      const historyData = await getStudentAttendanceHistory(
        id,
        thirtyDaysAgo.toISOString().split('T')[0],
        today.toISOString().split('T')[0]
      );
      setHistory(historyData);
      
      // Load class info
      const classInfo = await getClass(studentData.class_id);
      setClassData(classInfo);
      
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student data');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'P': return <CheckCircle size={16} />;
      case 'A': return <XCircle size={16} />;
      case 'L': return <Clock size={16} />;
      case 'E': return <FileText size={16} />;
      default: return null;
    }
  };

  if (loading) {
    return (
      <>
        <header className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Student Details</h1>
          </div>
        </header>
        <div className="page-content">
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <span className="loading-text">Loading student data...</span>
          </div>
        </div>
      </>
    );
  }

  if (error || !student) {
    return (
      <>
        <header className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Student Details</h1>
          </div>
        </header>
        <div className="page-content">
          <div className="alert alert-danger">
            <AlertTriangle size={20} />
            <div>{error || 'Student not found'}</div>
          </div>
          <Link to="/classes" className="btn btn-secondary">
            <ChevronLeft size={16} />
            Back to Classes
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="page-header">
        <div className="page-header-left">
          <Link 
            to={classData ? `/classes/${classData.id}` : '/classes'}
            className="btn btn-ghost btn-sm"
            style={{ marginBottom: 'var(--spacing-2)' }}
          >
            <ChevronLeft size={16} />
            Back to {classData?.name || 'Class'}
          </Link>
          <h1 className="page-title">{student.first_name} {student.last_name}</h1>
          <p className="page-subtitle">
            {student.student_id && `ID: ${student.student_id} • `}
            {classData?.name}
          </p>
        </div>
      </header>

      <div className="page-content">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon stat-icon-success">
              <TrendingUp size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{student.attendance_rate.toFixed(1)}%</div>
              <div className="stat-label">Attendance Rate</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon stat-icon-primary">
              <Calendar size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{student.total_days}</div>
              <div className="stat-label">Total Days</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--color-success-light)', color: 'var(--color-success-dark)' }}>
              <CheckCircle size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{student.present_days}</div>
              <div className="stat-label">Present</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--color-danger-light)', color: 'var(--color-danger-dark)' }}>
              <XCircle size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{student.absent_days}</div>
              <div className="stat-label">Absent</div>
            </div>
          </div>
        </div>

        {/* Additional Stats */}
        <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--color-warning-light)', color: 'var(--color-warning-dark)' }}>
              <Clock size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{student.late_days}</div>
              <div className="stat-label">Late</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--color-info-light)', color: 'var(--color-info-dark)' }}>
              <FileText size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-value">{student.excused_days}</div>
              <div className="stat-label">Excused</div>
            </div>
          </div>
        </div>

        {/* Attendance History */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Attendance History</h2>
            <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
              Last 30 days
            </span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {history.length === 0 ? (
              <div className="empty-state" style={{ padding: 'var(--spacing-8)' }}>
                <Calendar className="empty-state-icon" />
                <h3 className="empty-state-title">No attendance records</h3>
                <p className="empty-state-description">
                  No attendance has been recorded for this student in the last 30 days.
                </p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((record, index) => (
                      <tr key={index}>
                        <td style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {formatDate(record.date)}
                        </td>
                        <td>
                          <span 
                            className={`status-badge status-badge-${record.status}`}
                            style={{ 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: 'var(--spacing-1)' 
                            }}
                          >
                            {getStatusIcon(record.status)}
                            {AttendanceStatusLabels[record.status]}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {record.notes || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Attendance Summary Visual */}
        <div className="card" style={{ marginTop: 'var(--spacing-6)' }}>
          <div className="card-header">
            <h2 className="card-title">Attendance Breakdown</h2>
          </div>
          <div className="card-body">
            <div style={{ display: 'flex', gap: 'var(--spacing-4)', flexWrap: 'wrap' }}>
              {[
                { status: 'P', label: 'Present', count: student.present_days, color: 'var(--color-success)' },
                { status: 'A', label: 'Absent', count: student.absent_days, color: 'var(--color-danger)' },
                { status: 'L', label: 'Late', count: student.late_days, color: 'var(--color-warning)' },
                { status: 'E', label: 'Excused', count: student.excused_days, color: 'var(--color-info)' },
              ].map(item => {
                const percentage = student.total_days > 0 
                  ? (item.count / student.total_days) * 100 
                  : 0;
                return (
                  <div key={item.status} style={{ flex: '1', minWidth: '150px' }}>
                    <div style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between',
                      marginBottom: 'var(--spacing-2)'
                    }}>
                      <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                        {item.label}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {item.count} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div style={{
                      height: '8px',
                      background: 'var(--bg-tertiary)',
                      borderRadius: 'var(--radius-full)',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        height: '100%',
                        width: `${percentage}%`,
                        background: item.color,
                        borderRadius: 'var(--radius-full)',
                        transition: 'width 0.3s ease'
                      }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
