import { useState, useEffect } from "react";
import {
  Users,
  Calendar,
  TrendingUp,
  AlertTriangle,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type {
  SummaryStats,
  TrendDataPoint,
  ClassComparisonData,
  LowAttendanceStudent,
  DetailedAttendanceRecord,
  Class,
} from "../types";
import {
  getAnalyticsSummary,
  getAnalyticsTrends,
  getAnalyticsByClass,
  getLowAttendanceStudents,
  getDetailedRecords,
  getClasses,
  exportCsv,
} from "../api-client";

export default function AdminDashboard() {
  const [summary, setSummary] = useState<SummaryStats | null>(null);
  const [trends, setTrends] = useState<TrendDataPoint[]>([]);
  const [classComparison, setClassComparison] = useState<ClassComparisonData[]>(
    []
  );
  const [lowAttendance, setLowAttendance] = useState<LowAttendanceStudent[]>(
    []
  );
  const [records, setRecords] = useState<DetailedAttendanceRecord[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Fetch classes for filter
  useEffect(() => {
    async function fetchClasses() {
      try {
        const response = await getClasses();
        if (response.success) {
          setClasses(response.data);
        }
      } catch (err) {
        console.error("Error fetching classes:", err);
      }
    }
    fetchClasses();
  }, []);

  // Fetch all dashboard data
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [summaryRes, trendsRes, classRes, lowAttRes] = await Promise.all([
          getAnalyticsSummary(),
          getAnalyticsTrends(
            startDate,
            endDate,
            selectedClassIds.length > 0 ? selectedClassIds : undefined
          ),
          getAnalyticsByClass(startDate, endDate),
          getLowAttendanceStudents(75),
        ]);

        setSummary(summaryRes);
        if (trendsRes.success) setTrends(trendsRes.data);
        if (classRes.success) setClassComparison(classRes.data);
        if (lowAttRes.success) setLowAttendance(lowAttRes.data);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [startDate, endDate, selectedClassIds]);

  // Fetch records separately for pagination
  useEffect(() => {
    async function fetchRecords() {
      try {
        const response = await getDetailedRecords(page, 25, {
          startDate,
          endDate,
          classIds: selectedClassIds.length > 0 ? selectedClassIds : undefined,
          studentSearch: studentSearch || undefined,
        });
        setRecords(response.records);
        setTotalPages(response.total_pages);
        setTotalRecords(response.total);
      } catch (err) {
        console.error("Error fetching records:", err);
      }
    }
    fetchRecords();
  }, [startDate, endDate, selectedClassIds, studentSearch, page]);

  async function handleExport() {
    try {
      const blob = await exportCsv({
        startDate,
        endDate,
        classIds: selectedClassIds.length > 0 ? selectedClassIds : undefined,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `attendance_export_${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Error exporting CSV:", err);
    }
  }

  function getStatusBadge(status: string) {
    const classes: Record<string, string> = {
      present: "badge badge-present",
      absent: "badge badge-absent",
      late: "badge badge-late",
      excused: "badge badge-excused",
    };
    return (
      <span className={classes[status] || "badge"}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  }

  if (loading && !summary) {
    return (
      <div className="empty-state">
        <div className="spinner" style={{ margin: "0 auto" }} />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Analytics Dashboard</h1>
        <p className="page-subtitle">Monitor attendance trends and patterns</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-icon primary">
            <Users size={24} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Total Students</div>
            <div className="stat-card-value">{summary?.total_students || 0}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon success">
            <Calendar size={24} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Today's Attendance</div>
            <div className="stat-card-value">
              {summary?.todays_attendance_pct || 0}%
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon info">
            <TrendingUp size={24} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Weekly Average</div>
            <div className="stat-card-value">
              {summary?.weekly_average_pct || 0}%
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon warning">
            <AlertTriangle size={24} />
          </div>
          <div className="stat-card-content">
            <div className="stat-card-label">Monthly Average</div>
            <div className="stat-card-value">
              {summary?.monthly_average_pct || 0}%
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="date"
            className="form-input"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="date"
            className="form-input"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Class</label>
          <select
            className="form-select"
            value={selectedClassIds[0] || ""}
            onChange={(e) =>
              setSelectedClassIds(e.target.value ? [e.target.value] : [])
            }
          >
            <option value="">All Classes</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.grade})
              </option>
            ))}
          </select>
        </div>
        <div className="filter-group" style={{ flex: 1 }}>
          <label className="filter-label">Search Student</label>
          <div style={{ position: "relative" }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--color-gray-400)",
              }}
            />
            <input
              type="text"
              className="form-input"
              placeholder="Search by name..."
              value={studentSearch}
              onChange={(e) => {
                setStudentSearch(e.target.value);
                setPage(1);
              }}
              style={{ paddingLeft: 36 }}
            />
          </div>
        </div>
        <div
          className="filter-group"
          style={{ justifyContent: "flex-end", alignSelf: "flex-end" }}
        >
          <button className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid-2 mb-6">
        {/* Attendance Trends */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Trends</h3>
          </div>
          {trends.length > 0 ? (
            <div className="trend-chart">
              <div className="trend-chart-graph">
                {trends.map((point, idx) => (
                  <div
                    key={idx}
                    className="trend-chart-bar"
                    style={{
                      height: `${Math.max(point.attendance_pct, 5)}%`,
                      background:
                        point.attendance_pct >= 75
                          ? "var(--color-primary-400)"
                          : point.attendance_pct >= 50
                            ? "var(--color-warning-400)"
                            : "var(--color-error-400)",
                    }}
                    data-value={`${point.attendance_pct}%`}
                  />
                ))}
              </div>
              <div className="trend-chart-dates">
                <span>{trends[0]?.date}</span>
                <span>{trends[trends.length - 1]?.date}</span>
              </div>
            </div>
          ) : (
            <div className="chart-placeholder">
              <p className="text-muted">No trend data available</p>
            </div>
          )}
        </div>

        {/* Class Comparison */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance by Class</h3>
          </div>
          {classComparison.length > 0 ? (
            <div className="bar-chart">
              {classComparison.slice(0, 6).map((cls) => (
                <div key={cls.class_id} className="bar-chart-item">
                  <div className="bar-chart-value">{cls.attendance_pct}%</div>
                  <div
                    className="bar-chart-bar"
                    style={{
                      height: `${Math.max(cls.attendance_pct * 1.5, 10)}px`,
                      background:
                        cls.attendance_pct >= 75
                          ? "var(--color-success-500)"
                          : cls.attendance_pct >= 50
                            ? "var(--color-warning-500)"
                            : "var(--color-error-500)",
                    }}
                  />
                  <div className="bar-chart-label">{cls.class_name}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="chart-placeholder">
              <p className="text-muted">No class data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Low Attendance Students */}
      <div className="card mb-6">
        <div className="card-header">
          <h3 className="card-title">
            <AlertTriangle
              size={20}
              style={{
                color: "var(--color-warning-500)",
                marginRight: 8,
                verticalAlign: "middle",
              }}
            />
            Students Below 75% Attendance
          </h3>
        </div>
        {lowAttendance.length > 0 ? (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Attendance Rate</th>
                  <th>Present Days</th>
                  <th>Total Days</th>
                </tr>
              </thead>
              <tbody>
                {lowAttendance.slice(0, 10).map((student) => (
                  <tr key={student.student_id}>
                    <td>{student.student_school_id}</td>
                    <td>{student.student_name}</td>
                    <td>
                      <span
                        style={{
                          color:
                            student.attendance_pct < 50
                              ? "var(--color-error-600)"
                              : "var(--color-warning-600)",
                          fontWeight: 600,
                        }}
                      >
                        {student.attendance_pct}%
                      </span>
                    </td>
                    <td>{student.present_days}</td>
                    <td>{student.total_days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state" style={{ padding: "var(--spacing-8)" }}>
            <p className="text-muted">
              All students have attendance above 75%
            </p>
          </div>
        )}
      </div>

      {/* Detailed Records */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Attendance Records</h3>
          <span className="text-sm text-muted">{totalRecords} total records</span>
        </div>
        {records.length > 0 ? (
          <>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Student ID</th>
                    <th>Student Name</th>
                    <th>Class</th>
                    <th>Status</th>
                    <th>Marked By</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>{record.date}</td>
                      <td>{record.student_school_id}</td>
                      <td>{record.student_name}</td>
                      <td>{record.class_name}</td>
                      <td>{getStatusBadge(record.status)}</td>
                      <td>{record.marked_by_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <div className="pagination-controls">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <p className="text-muted">No records found for selected filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
