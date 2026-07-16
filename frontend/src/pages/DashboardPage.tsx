import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_teacher_dashboard, get_admin_dashboard } from '../api-client';
import type { TeacherDashboard, AdminDashboard } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [teacherData, setTeacherData] = useState<TeacherDashboard | null>(null);
  const [adminData, setAdminData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userRole] = useState<'teacher' | 'admin'>('teacher'); // This would come from auth context

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        if (userRole === 'teacher') {
          const data = await get_teacher_dashboard();
          setTeacherData(data);
        } else {
          const data = await get_admin_dashboard();
          setAdminData(data);
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [userRole]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-header">
        <h1 className="page-title">Error</h1>
        <p className="page-subtitle">{error}</p>
      </div>
    );
  }

  if (userRole === 'teacher' && teacherData) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Teacher Dashboard</h1>
          <p className="page-subtitle">Welcome back! Here's your overview.</p>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Assigned Classes</h2>
            <button 
              onClick={() => navigate('/attendance')}
              className="btn btn-primary"
            >
              View All Classes
            </button>
          </div>
          <div className="stats-grid">
            {teacherData.assigned_classes.map((cls) => (
              <div 
                key={cls.class_id} 
                className="stat-card"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate(`/attendance/${cls.class_id}`)}
              >
                <span className="stat-value">{cls.student_count}</span>
                <div className="stat-label">{cls.class_name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)', marginTop: '0.5rem' }}>
                  {cls.attendance_marked_today ? 'Attendance marked today' : 'No attendance today'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Attendance</h2>
            <button 
              onClick={() => navigate('/reports')}
              className="btn btn-secondary"
            >
              Generate Report
            </button>
          </div>
          {teacherData.recent_attendance.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {teacherData.recent_attendance.slice(0, 5).map((record) => (
                  <tr 
                    key={record.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/reports?student_id=${record.student_id}&date_from=${record.attendance_date}&date_to=${record.attendance_date}`)}
                  >
                    <td>{record.student_name}</td>
                    <td>{record.class_name}</td>
                    <td>{record.attendance_date}</td>
                    <td>
                      <span className={`status-pill status-${record.status}`}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <p>No recent attendance records.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (userRole === 'admin' && adminData) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Administrator Dashboard</h1>
          <p className="page-subtitle">School overview and statistics.</p>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">{adminData.stats.total_students}</span>
            <div className="stat-label">Total Students</div>
          </div>
          <div className="stat-card">
            <span className="stat-value">{adminData.stats.total_teachers}</span>
            <div className="stat-label">Total Teachers</div>
          </div>
          <div className="stat-card">
            <span className="stat-value">{adminData.stats.total_classes}</span>
            <div className="stat-label">Total Classes</div>
          </div>
          <div className="stat-card">
            <span className="stat-value">{(adminData.stats.attendance_rate_today * 100).toFixed(1)}%</span>
            <div className="stat-label">Attendance Rate Today</div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Today's Attendance Summary</h2>
          </div>
          {adminData.attendance_summary.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Late</th>
                  <th>Excused</th>
                </tr>
              </thead>
              <tbody>
                {adminData.attendance_summary.map((summary) => (
                  <tr key={summary.class_id}>
                    <td>{summary.class_name}</td>
                    <td>
                      <span className="status-pill status-present">
                        {summary.present_count}
                      </span>
                    </td>
                    <td>
                      <span className="status-pill status-absent">
                        {summary.absent_count}
                      </span>
                    </td>
                    <td>
                      <span className="status-pill status-late">
                        {summary.late_count}
                      </span>
                    </td>
                    <td>
                      <span className="status-pill status-excused">
                        {summary.excused_count}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <p>No attendance data for today.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}