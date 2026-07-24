import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  BookOpen, 
  Users, 
  CheckCircle, 
  AlertTriangle, 
  Activity,
  Calendar,
  Clock,
} from 'lucide-react';
import {
  getDashboardKPIs,
  getRecentActivity,
  getPendingCourses,
  getCompletionByDepartment,
  getUpcomingDeadlines,
} from '../api-client';
import type { 
  KPIMetrics, 
  ActivityLog, 
  PendingCourse, 
  DepartmentCompletion, 
  UpcomingDeadline,
  UserRole,
} from '../types';

interface DashboardProps {
  userRole: UserRole;
}

export default function Dashboard({ userRole }: DashboardProps) {
  const navigate = useNavigate();
  const [kpis, setKPIs] = useState<KPIMetrics | null>(null);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [pendingCourses, setPendingCourses] = useState<PendingCourse[]>([]);
  const [departmentCompletion, setDepartmentCompletion] = useState<DepartmentCompletion[]>([]);
  const [deadlines, setDeadlines] = useState<UpcomingDeadline[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [kpisData, activitiesData, pendingData, completionData, deadlinesData] = await Promise.all([
          getDashboardKPIs(),
          getRecentActivity(),
          getPendingCourses(),
          getCompletionByDepartment(),
          getUpcomingDeadlines(),
        ]);
        setKPIs(kpisData);
        setActivities(activitiesData);
        setPendingCourses(pendingData);
        setDepartmentCompletion(completionData);
        setDeadlines(deadlinesData);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const date = new Date(timestamp);
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;
    return `${Math.floor(diff / 86400)} days ago`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <span className="loading-text">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back! Here's your training overview.</p>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card" onClick={() => navigate('/courses')}>
          <div className="kpi-card-header">
            <div className="kpi-card-icon primary">
              <BookOpen size={24} />
            </div>
          </div>
          <div className="kpi-card-value">{kpis?.total_courses ?? 0}</div>
          <div className="kpi-card-label">Total Courses</div>
        </div>

        <div className="kpi-card" onClick={() => navigate('/courses')}>
          <div className="kpi-card-header">
            <div className="kpi-card-icon success">
              <Users size={24} />
            </div>
          </div>
          <div className="kpi-card-value">{kpis?.enrolled_employees ?? 0}</div>
          <div className="kpi-card-label">Enrolled Employees</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <div className="kpi-card-icon warning">
              <CheckCircle size={24} />
            </div>
          </div>
          <div className="kpi-card-value">{kpis?.completed_this_month ?? 0}</div>
          <div className="kpi-card-label">Completed This Month</div>
        </div>

        <div className="kpi-card" onClick={() => navigate('/my-learning?status=overdue')}>
          <div className="kpi-card-header">
            <div className="kpi-card-icon error">
              <AlertTriangle size={24} />
            </div>
          </div>
          <div className="kpi-card-value">{kpis?.overdue_trainings ?? 0}</div>
          <div className="kpi-card-label">Overdue Trainings</div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="dashboard-grid">
        <div className="dashboard-main">
          {/* Recent Activity */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Recent Activity</h2>
              <Activity size={20} style={{ color: 'var(--text-muted)' }} />
            </div>
            <div className="card-body">
              {activities.length > 0 ? (
                <div className="activity-list">
                  {activities.map((activity) => (
                    <div key={activity.id} className="activity-item">
                      <div className="activity-icon">
                        <CheckCircle size={16} />
                      </div>
                      <div className="activity-content">
                        <div className="activity-text">
                          <strong>{activity.user_name}</strong> {activity.action}{' '}
                          {activity.course_title && (
                            <Link to={`/courses/${activity.course_id}`}>{activity.course_title}</Link>
                          )}
                        </div>
                        <div className="activity-time">{formatTimeAgo(activity.timestamp)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p className="text-secondary">No recent activity</p>
                </div>
              )}
            </div>
          </div>

          {/* Completion by Department */}
          {(userRole === 'manager' || userRole === 'hr_admin') && (
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Completion by Department</h2>
              </div>
              <div className="card-body">
                <div className="completion-chart">
                  {departmentCompletion.map((dept) => (
                    <div key={dept.department_id} className="completion-item">
                      <span className="completion-label">{dept.department_name}</span>
                      <div className="completion-bar-container">
                        <div className="completion-bar">
                          <div 
                            className="completion-bar-fill" 
                            style={{ width: `${dept.completion_rate}%` }}
                          />
                        </div>
                        <span className="completion-percent">{dept.completion_rate}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="dashboard-sidebar">
          {/* Pending Courses */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">My Pending Courses</h2>
              <Link to="/my-learning" style={{ fontSize: '14px' }}>View all</Link>
            </div>
            <div className="card-body">
              {pendingCourses.length > 0 ? (
                pendingCourses.map((course) => (
                  <div key={course.id} className="pending-course-item">
                    <div className="pending-course-info">
                      <div className="pending-course-title">
                        <Link to={`/courses/${course.course_id}`}>{course.course_title}</Link>
                      </div>
                      <div className={`pending-course-due ${
                        course.days_remaining < 0 ? 'urgent' : 
                        course.days_remaining <= 3 ? 'warning' : ''
                      }`}>
                        <Clock size={12} style={{ marginRight: '4px' }} />
                        {course.days_remaining < 0 
                          ? `${Math.abs(course.days_remaining)} days overdue`
                          : course.days_remaining === 0
                          ? 'Due today'
                          : `${course.days_remaining} days remaining`
                        }
                      </div>
                    </div>
                    <Link to={`/courses/${course.course_id}`} className="btn btn-sm btn-outline">
                      Continue
                    </Link>
                  </div>
                ))
              ) : (
                <div className="empty-state" style={{ padding: '24px 0' }}>
                  <p className="text-secondary">No pending courses</p>
                </div>
              )}
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Upcoming Deadlines</h2>
              <Calendar size={18} style={{ color: 'var(--text-muted)' }} />
            </div>
            <div className="card-body">
              {deadlines.length > 0 ? (
                <div className="deadline-list">
                  {deadlines.slice(0, 5).map((deadline) => (
                    <div key={deadline.id} className="deadline-item">
                      <div className="deadline-info">
                        <div className="deadline-employee">{deadline.user_name}</div>
                        <div className="deadline-course">{deadline.course_title}</div>
                      </div>
                      <div className="deadline-date">{formatDate(deadline.due_date)}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state" style={{ padding: '24px 0' }}>
                  <p className="text-secondary">No upcoming deadlines</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
