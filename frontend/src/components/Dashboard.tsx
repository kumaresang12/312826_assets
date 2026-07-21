import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  Clock,
  Calendar,
  ArrowRight,
} from "lucide-react";
import { getDashboardStats, getClasses, getStudents } from "../api-client";
import type { DashboardStats, ClassInfo, Student } from "../types";

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentClasses, setRecentClasses] = useState<ClassInfo[]>([]);
  const [lowAttendanceStudents, setLowAttendanceStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [statsData, classesData, studentsData] = await Promise.all([
          getDashboardStats(),
          getClasses({ is_active: true }),
          getStudents({ status: "ACTIVE" }),
        ]);
        setStats(statsData);
        setRecentClasses(classesData.slice(0, 5));
        setLowAttendanceStudents(studentsData.slice(0, 5));
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <AlertTriangle />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome to the Student Attendance Tracking System</p>
        </div>
        <Link to="/attendance" className="btn btn-primary">
          <CheckCircle />
          Mark Attendance
        </Link>
      </div>

      <div className="page-content">
        {/* Stats Grid */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon primary">
              <Users />
            </div>
            <div className="stat-content">
              <div className="stat-label">Total Students</div>
              <div className="stat-value">{stats?.total_students || 0}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon success">
              <BookOpen />
            </div>
            <div className="stat-content">
              <div className="stat-label">Active Classes</div>
              <div className="stat-value">{stats?.total_classes || 0}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon primary">
              <CheckCircle />
            </div>
            <div className="stat-content">
              <div className="stat-label">Today's Attendance Rate</div>
              <div className="stat-value">{stats?.today_attendance_rate || 0}%</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon warning">
              <AlertTriangle />
            </div>
            <div className="stat-content">
              <div className="stat-label">Below Threshold</div>
              <div className="stat-value">{stats?.students_below_threshold || 0}</div>
              <div className="stat-change negative">Students under 85%</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon error">
              <Clock />
            </div>
            <div className="stat-content">
              <div className="stat-label">Recent Absences</div>
              <div className="stat-value">{stats?.recent_absences || 0}</div>
              <div className="stat-change">Last 7 days</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon success">
              <Calendar />
            </div>
            <div className="stat-content">
              <div className="stat-label">Classes Today</div>
              <div className="stat-value">{stats?.classes_today || 0}</div>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-6)" }}>
          {/* Recent Classes */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Active Classes</h2>
              <Link to="/classes" className="btn btn-ghost btn-sm">
                View All <ArrowRight />
              </Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {recentClasses.length === 0 ? (
                <div className="empty-state">
                  <BookOpen />
                  <p className="empty-state-title">No classes yet</p>
                  <p className="empty-state-text">Create your first class to get started</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Subject</th>
                        <th>Students</th>
                        <th>Room</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentClasses.map((cls) => (
                        <tr key={cls.id}>
                          <td>
                            <div style={{ fontWeight: 500 }}>{cls.name}</div>
                            <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-gray-500)" }}>
                              {cls.class_code}
                            </div>
                          </td>
                          <td>{cls.subject || "-"}</td>
                          <td>{cls.enrolled_count}</td>
                          <td>{cls.room || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Student List */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Recent Students</h2>
              <Link to="/students" className="btn btn-ghost btn-sm">
                View All <ArrowRight />
              </Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {lowAttendanceStudents.length === 0 ? (
                <div className="empty-state">
                  <Users />
                  <p className="empty-state-title">No students yet</p>
                  <p className="empty-state-text">Add students to start tracking attendance</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>ID</th>
                        <th>Grade</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowAttendanceStudents.map((student) => (
                        <tr key={student.id}>
                          <td>
                            <div style={{ fontWeight: 500 }}>
                              {student.first_name} {student.last_name}
                            </div>
                            <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-gray-500)" }}>
                              {student.email}
                            </div>
                          </td>
                          <td>{student.student_id}</td>
                          <td>{student.grade || "-"}</td>
                          <td>
                            <span className={`badge badge-${student.status.toLowerCase()}`}>
                              {student.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
