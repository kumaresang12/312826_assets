import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  Calendar,
  FileText,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/common/Card';
import { PageLoading } from '../components/common/LoadingSpinner';
import { LeaveStatusBadge } from '../components/common/Badge';
import {
  studentsApi,
  teachersApi,
  attendanceApi,
  leavesApi,
  reportsApi,
} from '../api-client';
import type { Student, Teacher, Leave, DailyReport } from '../types';
import { formatDate, getTodayISO } from '../utils';

export function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<Leave[]>([]);
  const [todayReport, setTodayReport] = useState<DailyReport | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [studentsData, teachersData, leavesData, reportData] = await Promise.all([
          studentsApi.list(),
          teachersApi.list(),
          leavesApi.list({ status: 'pending' }),
          reportsApi.daily(getTodayISO()).catch(() => null),
        ]);

        setStudents(studentsData);
        setTeachers(teachersData);
        setPendingLeaves(leavesData);
        setTodayReport(reportData);
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <PageLoading message="Loading dashboard..." />;
  }

  return (
    <div className="dashboard-page">
      {/* Stats Cards */}
      <div className="stats-grid">
        <Card className="stat-card">
          <CardContent>
            <div className="stat-card__content">
              <div className="stat-card__icon stat-card__icon--primary">
                <Users size={24} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__value">{students.length}</span>
                <span className="stat-card__label">Total Students</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent>
            <div className="stat-card__content">
              <div className="stat-card__icon stat-card__icon--success">
                <GraduationCap size={24} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__value">{teachers.length}</span>
                <span className="stat-card__label">Total Teachers</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent>
            <div className="stat-card__content">
              <div className="stat-card__icon stat-card__icon--warning">
                <FileText size={24} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__value">{pendingLeaves.length}</span>
                <span className="stat-card__label">Pending Leaves</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="stat-card">
          <CardContent>
            <div className="stat-card__content">
              <div className="stat-card__icon stat-card__icon--info">
                <TrendingUp size={24} />
              </div>
              <div className="stat-card__info">
                <span className="stat-card__value">
                  {todayReport ? `${todayReport.attendance_percentage}%` : '--'}
                </span>
                <span className="stat-card__label">Today's Attendance</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Today's Summary */}
      {todayReport && (
        <Card className="today-summary">
          <CardHeader>
            <CardTitle>Today's Attendance Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="summary-stats">
              <div className="summary-stat">
                <CheckCircle size={20} className="summary-stat__icon summary-stat__icon--present" />
                <div className="summary-stat__info">
                  <span className="summary-stat__value">{todayReport.present}</span>
                  <span className="summary-stat__label">Present</span>
                </div>
              </div>
              <div className="summary-stat">
                <XCircle size={20} className="summary-stat__icon summary-stat__icon--absent" />
                <div className="summary-stat__info">
                  <span className="summary-stat__value">{todayReport.absent}</span>
                  <span className="summary-stat__label">Absent</span>
                </div>
              </div>
              <div className="summary-stat">
                <Clock size={20} className="summary-stat__icon summary-stat__icon--late" />
                <div className="summary-stat__info">
                  <span className="summary-stat__value">{todayReport.late}</span>
                  <span className="summary-stat__label">Late</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card className="quick-actions">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="quick-actions__grid">
            <Link to="/attendance" className="quick-action">
              <Calendar size={20} />
              <span>Mark Attendance</span>
            </Link>
            <Link to="/students" className="quick-action">
              <Users size={20} />
              <span>Manage Students</span>
            </Link>
            <Link to="/leaves" className="quick-action">
              <FileText size={20} />
              <span>Review Leaves</span>
            </Link>
            <Link to="/reports" className="quick-action">
              <TrendingUp size={20} />
              <span>View Reports</span>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Pending Leave Requests */}
      {pendingLeaves.length > 0 && (
        <Card className="pending-leaves">
          <CardHeader>
            <CardTitle>Pending Leave Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="pending-leaves__list">
              {pendingLeaves.slice(0, 5).map((leave) => {
                const student = students.find((s) => s.id === leave.student_id);
                return (
                  <div key={leave.id} className="pending-leave-item">
                    <div className="pending-leave-item__info">
                      <span className="pending-leave-item__student">
                        {student ? `${student.first_name} ${student.last_name}` : 'Unknown'}
                      </span>
                      <span className="pending-leave-item__dates">
                        {formatDate(leave.start_date)} - {formatDate(leave.end_date)}
                      </span>
                    </div>
                    <LeaveStatusBadge status={leave.status} />
                  </div>
                );
              })}
            </div>
            {pendingLeaves.length > 5 && (
              <Link to="/leaves" className="pending-leaves__view-all">
                View all {pendingLeaves.length} pending requests
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
