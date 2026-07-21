import { useEffect, useState } from "react";
import {
  AlertTriangle,
  FileText,
  Calendar,
  Users,
  BookOpen,
  TrendingUp,
  Download,
} from "lucide-react";
import {
  getDailyReport,
  getStudentReport,
  getClasses,
  getStudents,
} from "../api-client";
import type {
  DailyReport,
  StudentAttendanceReport,
  ClassInfo,
  Student,
} from "../types";

type ReportType = "daily" | "student" | "class";

export default function Reports() {
  const [reportType, setReportType] = useState<ReportType>("daily");
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedClassId, setSelectedClassId] = useState<string>("");

  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceReport | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      setLoadingData(true);
      const [classesData, studentsData] = await Promise.all([
        getClasses({ is_active: true }),
        getStudents({ status: "ACTIVE" }),
      ]);
      setClasses(classesData);
      setStudents(studentsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoadingData(false);
    }
  }

  async function generateReport() {
    setError(null);
    setLoading(true);

    try {
      if (reportType === "daily") {
        const report = await getDailyReport(selectedDate);
        setDailyReport(report);
        setStudentReport(null);
      } else if (reportType === "student" && selectedStudentId) {
        const report = await getStudentReport(selectedStudentId, {
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        });
        setStudentReport(report);
        setDailyReport(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate report");
    } finally {
      setLoading(false);
    }
  }

  function getStatusBadgeClass(status: string): string {
    switch (status) {
      case "PRESENT":
        return "badge-present";
      case "ABSENT":
        return "badge-absent";
      case "LATE":
        return "badge-late";
      case "EXCUSED":
        return "badge-excused";
      default:
        return "";
    }
  }

  if (loadingData) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate and view attendance reports</p>
        </div>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error">
            <AlertTriangle />
            <span>{error}</span>
          </div>
        )}

        {/* Report Configuration */}
        <div className="card" style={{ marginBottom: "var(--space-6)" }}>
          <div className="card-header">
            <h2 className="card-title">Generate Report</h2>
          </div>
          <div className="card-body">
            {/* Report Type Selection */}
            <div className="form-group">
              <label className="form-label">Report Type</label>
              <div style={{ display: "flex", gap: "var(--space-3)" }}>
                <button
                  className={`btn ${reportType === "daily" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setReportType("daily")}
                >
                  <Calendar />
                  Daily Report
                </button>
                <button
                  className={`btn ${reportType === "student" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setReportType("student")}
                >
                  <Users />
                  Student Report
                </button>
                <button
                  className={`btn ${reportType === "class" ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => setReportType("class")}
                  disabled
                  title="Coming soon"
                >
                  <BookOpen />
                  Class Report
                </button>
              </div>
            </div>

            {/* Report Options */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "var(--space-4)",
                marginTop: "var(--space-4)",
              }}
            >
              {reportType === "daily" && (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    max={new Date().toISOString().split("T")[0]}
                  />
                </div>
              )}

              {reportType === "student" && (
                <>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Student</label>
                    <select
                      className="form-select"
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                    >
                      <option value="">Select a student...</option>
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.first_name} {student.last_name} ({student.student_id})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">From Date (optional)</label>
                    <input
                      type="date"
                      className="form-input"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">To Date (optional)</label>
                    <input
                      type="date"
                      className="form-input"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                </>
              )}

              {reportType === "class" && (
                <>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Class</label>
                    <select
                      className="form-select"
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                    >
                      <option value="">Select a class...</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.name} ({cls.class_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            <div style={{ marginTop: "var(--space-6)" }}>
              <button
                className="btn btn-primary"
                onClick={generateReport}
                disabled={
                  loading ||
                  (reportType === "student" && !selectedStudentId) ||
                  (reportType === "class" && !selectedClassId)
                }
              >
                <TrendingUp />
                {loading ? "Generating..." : "Generate Report"}
              </button>
            </div>
          </div>
        </div>

        {/* Daily Report Display */}
        {dailyReport && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                Daily Attendance Report - {new Date(dailyReport.date).toLocaleDateString()}
              </h2>
              <button className="btn btn-secondary btn-sm" disabled>
                <Download />
                Export (Coming Soon)
              </button>
            </div>
            <div className="card-body">
              {/* Summary Stats */}
              <div
                className="stats-grid"
                style={{
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  marginBottom: "var(--space-6)",
                }}
              >
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Total Students</div>
                    <div className="stat-value">{dailyReport.total_students}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Present</div>
                    <div className="stat-value" style={{ color: "var(--color-success-600)" }}>
                      {dailyReport.present}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Absent</div>
                    <div className="stat-value" style={{ color: "var(--color-error-500)" }}>
                      {dailyReport.absent}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Late</div>
                    <div className="stat-value" style={{ color: "var(--color-warning-500)" }}>
                      {dailyReport.late}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Excused</div>
                    <div className="stat-value" style={{ color: "var(--color-info-500)" }}>
                      {dailyReport.excused}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Attendance Rate</div>
                    <div className="stat-value">{dailyReport.attendance_rate}%</div>
                  </div>
                </div>
              </div>

              {/* Class Breakdown */}
              <h3
                style={{
                  fontSize: "var(--font-size-lg)",
                  fontWeight: "var(--font-weight-semibold)",
                  marginBottom: "var(--space-4)",
                }}
              >
                Class Breakdown
              </h3>

              {dailyReport.classes.length === 0 ? (
                <div className="empty-state">
                  <FileText />
                  <p className="empty-state-title">No attendance data</p>
                  <p className="empty-state-text">
                    No attendance records found for this date
                  </p>
                </div>
              ) : (
                dailyReport.classes.map((classReport) => (
                  <div
                    key={classReport.class_info.id}
                    style={{
                      marginBottom: "var(--space-6)",
                      padding: "var(--space-4)",
                      background: "var(--color-gray-50)",
                      borderRadius: "var(--radius-lg)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "var(--space-3)",
                      }}
                    >
                      <div>
                        <h4 style={{ fontWeight: "var(--font-weight-semibold)" }}>
                          {classReport.class_info.name}
                        </h4>
                        <span
                          style={{
                            fontSize: "var(--font-size-sm)",
                            color: "var(--color-gray-500)",
                          }}
                        >
                          {classReport.class_info.class_code} |{" "}
                          {classReport.class_info.subject || "No subject"}
                        </span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            fontSize: "var(--font-size-2xl)",
                            fontWeight: "var(--font-weight-bold)",
                          }}
                        >
                          {classReport.summary.attendance_rate}%
                        </div>
                        <div
                          style={{
                            fontSize: "var(--font-size-sm)",
                            color: "var(--color-gray-500)",
                          }}
                        >
                          Attendance Rate
                        </div>
                      </div>
                    </div>

                    {classReport.records.length > 0 && (
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Student</th>
                              <th>Status</th>
                              <th>Notes</th>
                            </tr>
                          </thead>
                          <tbody>
                            {classReport.records.map((record) => (
                              <tr key={record.id}>
                                <td>
                                  <div style={{ fontWeight: 500 }}>{record.student_name}</div>
                                  <div
                                    style={{
                                      fontSize: "var(--font-size-xs)",
                                      color: "var(--color-gray-500)",
                                    }}
                                  >
                                    {record.student_code}
                                  </div>
                                </td>
                                <td>
                                  <span className={`badge ${getStatusBadgeClass(record.status)}`}>
                                    {record.status}
                                  </span>
                                  {record.status === "LATE" && record.arrival_time && (
                                    <span
                                      style={{
                                        marginLeft: "var(--space-2)",
                                        fontSize: "var(--font-size-xs)",
                                        color: "var(--color-gray-500)",
                                      }}
                                    >
                                      Arrived: {record.arrival_time}
                                    </span>
                                  )}
                                </td>
                                <td>{record.notes || "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Student Report Display */}
        {studentReport && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                Student Attendance Report - {studentReport.student.first_name}{" "}
                {studentReport.student.last_name}
              </h2>
              <button className="btn btn-secondary btn-sm" disabled>
                <Download />
                Export (Coming Soon)
              </button>
            </div>
            <div className="card-body">
              {/* Student Info */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "var(--space-4)",
                  marginBottom: "var(--space-6)",
                  padding: "var(--space-4)",
                  background: "var(--color-gray-50)",
                  borderRadius: "var(--radius-lg)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "var(--font-size-sm)",
                      color: "var(--color-gray-500)",
                    }}
                  >
                    Student ID
                  </div>
                  <div style={{ fontWeight: "var(--font-weight-medium)" }}>
                    {studentReport.student.student_id}
                  </div>
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "var(--font-size-sm)",
                      color: "var(--color-gray-500)",
                    }}
                  >
                    Email
                  </div>
                  <div style={{ fontWeight: "var(--font-weight-medium)" }}>
                    {studentReport.student.email}
                  </div>
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "var(--font-size-sm)",
                      color: "var(--color-gray-500)",
                    }}
                  >
                    Grade
                  </div>
                  <div style={{ fontWeight: "var(--font-weight-medium)" }}>
                    {studentReport.student.grade || "-"}
                  </div>
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "var(--font-size-sm)",
                      color: "var(--color-gray-500)",
                    }}
                  >
                    Status
                  </div>
                  <span className={`badge badge-${studentReport.student.status.toLowerCase()}`}>
                    {studentReport.student.status}
                  </span>
                </div>
              </div>

              {/* Summary Stats */}
              <div
                className="stats-grid"
                style={{
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  marginBottom: "var(--space-6)",
                }}
              >
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Total Classes</div>
                    <div className="stat-value">{studentReport.summary.total_classes}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Present</div>
                    <div className="stat-value" style={{ color: "var(--color-success-600)" }}>
                      {studentReport.summary.present}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Absent</div>
                    <div className="stat-value" style={{ color: "var(--color-error-500)" }}>
                      {studentReport.summary.absent}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Late</div>
                    <div className="stat-value" style={{ color: "var(--color-warning-500)" }}>
                      {studentReport.summary.late}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Excused</div>
                    <div className="stat-value" style={{ color: "var(--color-info-500)" }}>
                      {studentReport.summary.excused}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Attendance Rate</div>
                    <div
                      className="stat-value"
                      style={{
                        color:
                          studentReport.summary.attendance_rate >= 85
                            ? "var(--color-success-600)"
                            : "var(--color-error-500)",
                      }}
                    >
                      {studentReport.summary.attendance_rate}%
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance Records */}
              <h3
                style={{
                  fontSize: "var(--font-size-lg)",
                  fontWeight: "var(--font-weight-semibold)",
                  marginBottom: "var(--space-4)",
                }}
              >
                Attendance History
              </h3>

              {studentReport.records.length === 0 ? (
                <div className="empty-state">
                  <FileText />
                  <p className="empty-state-title">No attendance records</p>
                  <p className="empty-state-text">
                    No attendance records found for this student
                  </p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Arrival Time</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentReport.records.map((record) => (
                        <tr key={record.id}>
                          <td>{new Date(record.date).toLocaleDateString()}</td>
                          <td>
                            <span className={`badge ${getStatusBadgeClass(record.status)}`}>
                              {record.status}
                            </span>
                          </td>
                          <td>{record.arrival_time || "-"}</td>
                          <td>{record.notes || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty state when no report generated */}
        {!dailyReport && !studentReport && (
          <div className="card">
            <div className="card-body">
              <div className="empty-state">
                <FileText />
                <p className="empty-state-title">No Report Generated</p>
                <p className="empty-state-text">
                  Select a report type and configure options above, then click "Generate Report"
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
