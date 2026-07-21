import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Clock,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { getDailyReport, getClasses, getStudents, getAtRiskStudents } from '../api-client';
import { DailyReport, ClassWithTeacher, Student, AtRiskReport } from '../types';

export default function Dashboard() {
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [classes, setClasses] = useState<ClassWithTeacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [atRisk, setAtRisk] = useState<AtRiskReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [reportData, classesData, studentsData, atRiskData] = await Promise.all([
          getDailyReport(),
          getClasses({ is_active: true }),
          getStudents({ status: 'ACTIVE' }),
          getAtRiskStudents(85),
        ]);
        setDailyReport(reportData);
        setClasses(classesData);
        setStudents(studentsData);
        setAtRisk(atRiskData);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner"></div>
      </div>
    );
  }

  const todayDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const attendanceRateColor = (rate: number) => {
    if (rate >= 90) return 'success';
    if (rate >= 75) return 'warning';
    return 'error';
  };

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-gray-500">{todayDate}</p>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary">
            <Users />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{students.length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon info">
            <BookOpen />
          </div>
          <div className="stat-content">
            <div className="stat-label">Active Classes</div>
            <div className="stat-value">{classes.length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <CheckCircle />
          </div>
          <div className="stat-content">
            <div className="stat-label">Present Today</div>
            <div className="stat-value">{dailyReport?.present || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon error">
            <AlertTriangle />
          </div>
          <div className="stat-content">
            <div className="stat-label">Absent Today</div>
            <div className="stat-value">{dailyReport?.absent || 0}</div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--spacing-6)' }}>
        {/* Today's Attendance Summary */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Today's Attendance</h3>
            <Link to="/reports" className="btn btn-secondary btn-sm">
              View Reports <ArrowRight size={14} />
            </Link>
          </div>
          <div className="card-body">
            {dailyReport ? (
              <>
                <div style={{ marginBottom: 'var(--spacing-4)' }}>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm text-gray-500">Overall Attendance Rate</span>
                    <span
                      style={{
                        fontSize: 'var(--font-size-2xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color:
                          dailyReport.attendance_rate >= 90
                            ? 'var(--color-success-600)'
                            : dailyReport.attendance_rate >= 75
                            ? 'var(--color-warning-600)'
                            : 'var(--color-error-600)',
                      }}
                    >
                      {dailyReport.attendance_rate}%
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className={`progress-fill ${attendanceRateColor(dailyReport.attendance_rate)}`}
                      style={{ width: `${dailyReport.attendance_rate}%` }}
                    ></div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 'var(--spacing-4)',
                    textAlign: 'center',
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 'var(--font-size-xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-success-600)',
                      }}
                    >
                      {dailyReport.present}
                    </div>
                    <div className="text-sm text-gray-500">Present</div>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: 'var(--font-size-xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-error-600)',
                      }}
                    >
                      {dailyReport.absent}
                    </div>
                    <div className="text-sm text-gray-500">Absent</div>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: 'var(--font-size-xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-warning-600)',
                      }}
                    >
                      {dailyReport.late}
                    </div>
                    <div className="text-sm text-gray-500">Late</div>
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: 'var(--font-size-xl)',
                        fontWeight: 'var(--font-weight-bold)',
                        color: 'var(--color-info-600)',
                      }}
                    >
                      {dailyReport.excused}
                    </div>
                    <div className="text-sm text-gray-500">Excused</div>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <Clock className="empty-state-icon" />
                <div className="empty-state-title">No attendance data</div>
                <div className="empty-state-text">
                  Attendance hasn't been marked for today yet.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* At-Risk Students */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">At-Risk Students</h3>
            <span className="badge badge-absent">
              Below {atRisk?.threshold || 85}% attendance
            </span>
          </div>
          <div className="card-body">
            {atRisk && atRisk.students.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)' }}>
                {atRisk.students.slice(0, 5).map((item) => (
                  <div
                    key={item.student.id}
                    className="flex items-center justify-between"
                    style={{
                      padding: 'var(--spacing-3)',
                      backgroundColor: 'var(--color-error-50)',
                      borderRadius: 'var(--radius-lg)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="avatar avatar-sm">
                        {item.student.first_name[0]}
                        {item.student.last_name[0]}
                      </div>
                      <div>
                        <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {item.student.first_name} {item.student.last_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          Grade {item.student.grade || 'N/A'}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontWeight: 'var(--font-weight-bold)',
                          color: 'var(--color-error-600)',
                        }}
                      >
                        {item.summary.attendance_rate}%
                      </div>
                      <div className="text-sm text-gray-500">
                        {item.summary.absent} absences
                      </div>
                    </div>
                  </div>
                ))}
                {atRisk.students.length > 5 && (
                  <Link
                    to="/reports"
                    className="text-sm"
                    style={{ color: 'var(--color-primary-600)', textAlign: 'center' }}
                  >
                    View all {atRisk.students.length} at-risk students
                  </Link>
                )}
              </div>
            ) : (
              <div className="empty-state">
                <TrendingUp className="empty-state-icon" />
                <div className="empty-state-title">All students on track!</div>
                <div className="empty-state-text">
                  No students are currently below the attendance threshold.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Classes Overview */}
      <div className="card mt-4">
        <div className="card-header">
          <h3 className="card-title">Classes Overview</h3>
          <Link to="/classes" className="btn btn-secondary btn-sm">
            Manage Classes <ArrowRight size={14} />
          </Link>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Subject</th>
                <th>Teacher</th>
                <th>Room</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {classes.slice(0, 5).map((cls) => (
                <tr key={cls.id}>
                  <td style={{ fontWeight: 'var(--font-weight-medium)' }}>
                    {cls.name}
                    <div className="text-sm text-gray-500">{cls.class_code}</div>
                  </td>
                  <td>{cls.subject || '-'}</td>
                  <td>
                    {cls.teacher
                      ? `${cls.teacher.first_name} ${cls.teacher.last_name}`
                      : '-'}
                  </td>
                  <td>{cls.room || '-'}</td>
                  <td>
                    <span className={`badge ${cls.is_active ? 'badge-active' : 'badge-inactive'}`}>
                      {cls.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <Link
                      to={`/attendance?class=${cls.id}`}
                      className="btn btn-primary btn-sm"
                    >
                      Mark Attendance
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
