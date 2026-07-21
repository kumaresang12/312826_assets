import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Clock,
  ClipboardCheck,
} from "lucide-react";
import { getDashboard, getClasses, getDailyReport } from "../api-client";
import type { DashboardMetrics, Class, DailyReport } from "../types";

function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        const [metricsData, classesData, reportData] = await Promise.all([
          getDashboard(),
          getClasses({ is_active: true }),
          getDailyReport(),
        ]);
        setMetrics(metricsData);
        setClasses(classesData);
        setDailyReport(reportData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert error">
        <AlertTriangle className="alert-icon" />
        <div className="alert-content">
          <div className="alert-title">Error</div>
          <div className="alert-message">{error}</div>
        </div>
      </div>
    );
  }

  const getAttendanceColor = (rate: number) => {
    if (rate >= 90) return "success";
    if (rate >= 75) return "warning";
    return "error";
  };

  return (
    <div>
      {/* Stats Grid */}
      <div className="stats-grid" style={{ marginBottom: "var(--spacing-8)" }}>
        <div className="stat-card">
          <div className="stat-icon primary">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Total Students</div>
            <div className="stat-value">{metrics?.total_students || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon success">
            <BookOpen size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Active Classes</div>
            <div className="stat-value">{metrics?.total_classes || 0}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon primary">
            <TrendingUp size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Today's Attendance</div>
            <div className="stat-value">
              {metrics?.today_attendance_rate?.toFixed(1) || 0}%
            </div>
            <div className={`stat-change ${getAttendanceColor(metrics?.today_attendance_rate || 0)}`}>
              Weekly avg: {metrics?.weekly_attendance_rate?.toFixed(1) || 0}%
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon warning">
            <AlertTriangle size={24} />
          </div>
          <div className="stat-content">
            <div className="stat-label">Below Threshold</div>
            <div className="stat-value">{metrics?.students_below_threshold || 0}</div>
            <div className="stat-change">Students with &lt;85% attendance</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Quick Actions */}
        <div className="col-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Quick Actions</h3>
            </div>
            <div className="card-body">
              <div className="quick-actions">
                <Link to="/attendance" className="btn btn-primary">
                  <ClipboardCheck size={16} />
                  Mark Attendance
                </Link>
                <Link to="/students" className="btn btn-secondary">
                  <Users size={16} />
                  Add Student
                </Link>
                <Link to="/classes" className="btn btn-secondary">
                  <BookOpen size={16} />
                  Add Class
                </Link>
                <Link to="/reports" className="btn btn-secondary">
                  <TrendingUp size={16} />
                  View Reports
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Pending Attendance */}
        <div className="col-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Pending Attendance</h3>
              <span className="badge neutral">
                {metrics?.pending_attendance_classes || 0} classes
              </span>
            </div>
            <div className="card-body">
              {metrics?.pending_attendance_classes === 0 ? (
                <div className="empty-state" style={{ padding: "var(--spacing-6)" }}>
                  <CheckCircle
                    size={40}
                    style={{ color: "var(--color-success-500)", marginBottom: "var(--spacing-2)" }}
                  />
                  <p style={{ color: "var(--color-text-secondary)" }}>
                    All attendance marked for today!
                  </p>
                </div>
              ) : (
                <p style={{ color: "var(--color-text-secondary)" }}>
                  <Clock size={16} style={{ display: "inline", marginRight: "var(--spacing-2)" }} />
                  {metrics?.pending_attendance_classes} classes still need attendance marked today
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Active Classes */}
        <div className="col-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Active Classes</h3>
              <Link to="/classes" className="btn btn-ghost btn-sm">
                View All
              </Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Subject</th>
                      <th>Room</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classes.slice(0, 5).map((cls) => (
                      <tr key={cls.id}>
                        <td>
                          <strong>{cls.class_code}</strong>
                          <br />
                          <span style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>
                            {cls.name}
                          </span>
                        </td>
                        <td>{cls.subject || "-"}</td>
                        <td>{cls.room || "-"}</td>
                      </tr>
                    ))}
                    {classes.length === 0 && (
                      <tr>
                        <td colSpan={3} style={{ textAlign: "center", color: "var(--color-text-secondary)" }}>
                          No classes found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Today's Report */}
        <div className="col-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Today's Summary</h3>
              <span className="badge info">
                {dailyReport?.date || new Date().toISOString().split("T")[0]}
              </span>
            </div>
            <div className="card-body">
              {dailyReport && dailyReport.total_students > 0 ? (
                <>
                  <div style={{ marginBottom: "var(--spacing-4)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "var(--spacing-2)" }}>
                      <span>Attendance Rate</span>
                      <strong>{dailyReport.attendance_rate.toFixed(1)}%</strong>
                    </div>
                    <div className="progress-bar">
                      <div
                        className={`progress-bar-fill ${getAttendanceColor(dailyReport.attendance_rate)}`}
                        style={{ width: `${dailyReport.attendance_rate}%` }}
                      />
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--spacing-3)", textAlign: "center" }}>
                    <div>
                      <div style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-bold)", color: "var(--color-success-600)" }}>
                        {dailyReport.present}
                      </div>
                      <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Present</div>
                    </div>
                    <div>
                      <div style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-bold)", color: "var(--color-error-600)" }}>
                        {dailyReport.absent}
                      </div>
                      <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Absent</div>
                    </div>
                    <div>
                      <div style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-bold)", color: "var(--color-warning-600)" }}>
                        {dailyReport.late}
                      </div>
                      <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Late</div>
                    </div>
                    <div>
                      <div style={{ fontSize: "var(--font-size-lg)", fontWeight: "var(--font-weight-bold)", color: "var(--color-info-600)" }}>
                        {dailyReport.excused}
                      </div>
                      <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Excused</div>
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "center", color: "var(--color-text-secondary)" }}>
                  <p>No attendance records for today yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
