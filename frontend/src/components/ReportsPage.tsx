import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  FileText,
  Users,
  BookOpen,
  TrendingUp,
  Download,
} from "lucide-react";
import {
  getStudents,
  getClasses,
  getDailyReport,
  getStudentReport,
  getClassReport,
} from "../api-client";
import type {
  Student,
  Class,
  DailyReport,
  StudentAttendanceReport,
  ClassAttendanceReport,
} from "../types";

type ReportType = "daily" | "student" | "class";

function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("daily");
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [reportDate, setReportDate] = useState(new Date().toISOString().split("T")[0]);

  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceReport | null>(null);
  const [classReport, setClassReport] = useState<ClassAttendanceReport | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const [studentsData, classesData] = await Promise.all([
          getStudents({ status: "ACTIVE" }),
          getClasses({ is_active: true }),
        ]);
        setStudents(studentsData);
        setClasses(classesData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      }
    }
    fetchData();
  }, []);

  const generateReport = async () => {
    setLoading(true);
    setError(null);
    setDailyReport(null);
    setStudentReport(null);
    setClassReport(null);

    try {
      switch (reportType) {
        case "daily":
          const daily = await getDailyReport(reportDate);
          setDailyReport(daily);
          break;
        case "student":
          if (!selectedStudentId) {
            setError("Please select a student");
            return;
          }
          const student = await getStudentReport(selectedStudentId, startDate, endDate);
          setStudentReport(student);
          break;
        case "class":
          if (!selectedClassId) {
            setError("Please select a class");
            return;
          }
          const classRep = await getClassReport(selectedClassId, startDate, endDate);
          setClassReport(classRep);
          break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    let csvContent = "";
    let filename = "";

    if (dailyReport) {
      filename = `daily-report-${reportDate}.csv`;
      csvContent = "Class,Total,Present,Absent,Late,Excused,Attendance Rate\n";
      dailyReport.classes.forEach((cls) => {
        csvContent += `"${cls.class_name}",${cls.total_classes},${cls.present},${cls.absent},${cls.late},${cls.excused},${cls.attendance_rate}%\n`;
      });
      csvContent += `\nTotal,${dailyReport.total_students},${dailyReport.present},${dailyReport.absent},${dailyReport.late},${dailyReport.excused},${dailyReport.attendance_rate}%\n`;
    } else if (studentReport) {
      filename = `student-report-${studentReport.student.student_id}-${startDate}-to-${endDate}.csv`;
      csvContent = "Date,Class,Status,Arrival Time,Notes\n";
      studentReport.records.forEach((record) => {
        csvContent += `${record.date},"${record.class_name}",${record.status},${record.arrival_time || ""},${record.notes || ""}\n`;
      });
    } else if (classReport) {
      filename = `class-report-${classReport.class_info.class_code}-${startDate}-to-${endDate}.csv`;
      csvContent = "Student,Total Classes,Present,Absent,Late,Excused,Attendance Rate\n";
      classReport.student_summaries.forEach((student) => {
        csvContent += `"${student.student_name}",${student.total_classes},${student.present},${student.absent},${student.late},${student.excused},${student.attendance_rate}%\n`;
      });
    }

    if (csvContent) {
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
    }
  };

  const getAttendanceColor = (rate: number) => {
    if (rate >= 90) return "var(--color-success-600)";
    if (rate >= 75) return "var(--color-warning-600)";
    return "var(--color-error-600)";
  };

  const getAttendanceBarColor = (rate: number) => {
    if (rate >= 90) return "success";
    if (rate >= 75) return "warning";
    return "error";
  };

  return (
    <div>
      {error && (
        <div className="alert error">
          <AlertTriangle className="alert-icon" />
          <div className="alert-content">
            <div className="alert-message">{error}</div>
          </div>
        </div>
      )}

      {/* Report Type Tabs */}
      <div className="tabs">
        <button
          className={`tab ${reportType === "daily" ? "active" : ""}`}
          onClick={() => setReportType("daily")}
        >
          <Calendar size={16} style={{ marginRight: "var(--spacing-2)" }} />
          Daily Report
        </button>
        <button
          className={`tab ${reportType === "student" ? "active" : ""}`}
          onClick={() => setReportType("student")}
        >
          <Users size={16} style={{ marginRight: "var(--spacing-2)" }} />
          Student Report
        </button>
        <button
          className={`tab ${reportType === "class" ? "active" : ""}`}
          onClick={() => setReportType("class")}
        >
          <BookOpen size={16} style={{ marginRight: "var(--spacing-2)" }} />
          Class Report
        </button>
      </div>

      {/* Report Controls */}
      <div className="card" style={{ marginBottom: "var(--spacing-6)" }}>
        <div className="card-body">
          <div style={{ display: "flex", gap: "var(--spacing-4)", flexWrap: "wrap", alignItems: "flex-end" }}>
            {reportType === "daily" ? (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Report Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </div>
            ) : (
              <>
                {reportType === "student" && (
                  <div className="form-group" style={{ marginBottom: 0, minWidth: "250px" }}>
                    <label className="form-label">Select Student</label>
                    <select
                      className="form-input form-select"
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                    >
                      <option value="">Choose a student...</option>
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.student_id} - {student.first_name} {student.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {reportType === "class" && (
                  <div className="form-group" style={{ marginBottom: 0, minWidth: "250px" }}>
                    <label className="form-label">Select Class</label>
                    <select
                      className="form-input form-select"
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                    >
                      <option value="">Choose a class...</option>
                      {classes.map((cls) => (
                        <option key={cls.id} value={cls.id}>
                          {cls.class_code} - {cls.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            <button
              className="btn btn-primary"
              onClick={generateReport}
              disabled={loading}
            >
              <TrendingUp size={16} />
              {loading ? "Generating..." : "Generate Report"}
            </button>
          </div>
        </div>
      </div>

      {/* Report Results */}
      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : dailyReport ? (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <FileText size={20} style={{ marginRight: "var(--spacing-2)" }} />
              Daily Report - {dailyReport.date}
            </h3>
            <button className="btn btn-secondary" onClick={exportToCSV}>
              <Download size={16} />
              Export CSV
            </button>
          </div>
          <div className="card-body">
            {/* Summary Stats */}
            <div className="stats-grid" style={{ marginBottom: "var(--spacing-6)" }}>
              <div className="stat-card">
                <div className="stat-icon primary">
                  <Users size={24} />
                </div>
                <div className="stat-content">
                  <div className="stat-label">Total Records</div>
                  <div className="stat-value">{dailyReport.total_students}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon success">
                  <TrendingUp size={24} />
                </div>
                <div className="stat-content">
                  <div className="stat-label">Attendance Rate</div>
                  <div className="stat-value" style={{ color: getAttendanceColor(dailyReport.attendance_rate) }}>
                    {dailyReport.attendance_rate.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Status Breakdown */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--spacing-4)", marginBottom: "var(--spacing-6)" }}>
              <div style={{ textAlign: "center", padding: "var(--spacing-4)", backgroundColor: "var(--color-success-50)", borderRadius: "var(--radius-lg)" }}>
                <div style={{ fontSize: "var(--font-size-2xl)", fontWeight: "var(--font-weight-bold)", color: "var(--color-success-600)" }}>
                  {dailyReport.present}
                </div>
                <div style={{ fontSize: "var(--font-size-sm)", color: "var(--color-success-700)" }}>Present</div>
              </div>
              <div style={{ textAlign: "center", padding: "var(--spacing-4)", backgroundColor: "var(--color-error-50)", borderRadius: "var(--radius-lg)" }}>
                <div style={{ fontSize: "var(--font-size-2xl)", fontWeight: "var(--font-weight-bold)", color: "var(--color-error-600)" }}>
                  {dailyReport.absent}
                </div>
                <div style={{ fontSize: "var(--font-size-sm)", color: "var(--color-error-700)" }}>Absent</div>
              </div>
              <div style={{ textAlign: "center", padding: "var(--spacing-4)", backgroundColor: "var(--color-warning-50)", borderRadius: "var(--radius-lg)" }}>
                <div style={{ fontSize: "var(--font-size-2xl)", fontWeight: "var(--font-weight-bold)", color: "var(--color-warning-600)" }}>
                  {dailyReport.late}
                </div>
                <div style={{ fontSize: "var(--font-size-sm)", color: "var(--color-warning-600)" }}>Late</div>
              </div>
              <div style={{ textAlign: "center", padding: "var(--spacing-4)", backgroundColor: "var(--color-info-50)", borderRadius: "var(--radius-lg)" }}>
                <div style={{ fontSize: "var(--font-size-2xl)", fontWeight: "var(--font-weight-bold)", color: "var(--color-info-600)" }}>
                  {dailyReport.excused}
                </div>
                <div style={{ fontSize: "var(--font-size-sm)", color: "var(--color-info-700)" }}>Excused</div>
              </div>
            </div>

            {/* Per-Class Breakdown */}
            {dailyReport.classes.length > 0 && (
              <>
                <h4 style={{ marginBottom: "var(--spacing-4)", fontWeight: "var(--font-weight-semibold)" }}>
                  Class Breakdown
                </h4>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Late</th>
                        <th>Excused</th>
                        <th>Attendance Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReport.classes.map((cls) => (
                        <tr key={cls.class_id}>
                          <td><strong>{cls.class_name}</strong></td>
                          <td>{cls.present}</td>
                          <td>{cls.absent}</td>
                          <td>{cls.late}</td>
                          <td>{cls.excused}</td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                              <div className="progress-bar" style={{ width: "100px" }}>
                                <div
                                  className={`progress-bar-fill ${getAttendanceBarColor(cls.attendance_rate)}`}
                                  style={{ width: `${cls.attendance_rate}%` }}
                                />
                              </div>
                              <span style={{ color: getAttendanceColor(cls.attendance_rate), fontWeight: "var(--font-weight-medium)" }}>
                                {cls.attendance_rate.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      ) : studentReport ? (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <FileText size={20} style={{ marginRight: "var(--spacing-2)" }} />
              Student Report - {studentReport.student.first_name} {studentReport.student.last_name}
            </h3>
            <button className="btn btn-secondary" onClick={exportToCSV}>
              <Download size={16} />
              Export CSV
            </button>
          </div>
          <div className="card-body">
            {/* Student Info */}
            <div style={{ display: "flex", gap: "var(--spacing-6)", marginBottom: "var(--spacing-6)", padding: "var(--spacing-4)", backgroundColor: "var(--color-gray-50)", borderRadius: "var(--radius-lg)" }}>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Student ID</div>
                <div style={{ fontWeight: "var(--font-weight-semibold)" }}>{studentReport.student.student_id}</div>
              </div>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Grade</div>
                <div style={{ fontWeight: "var(--font-weight-semibold)" }}>{studentReport.student.grade || "-"}</div>
              </div>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Period</div>
                <div style={{ fontWeight: "var(--font-weight-semibold)" }}>{studentReport.start_date} to {studentReport.end_date}</div>
              </div>
            </div>

            {/* Summary */}
            <div className="stats-grid" style={{ marginBottom: "var(--spacing-6)" }}>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Total Classes</div>
                  <div className="stat-value">{studentReport.summary.total_classes}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Attendance Rate</div>
                  <div className="stat-value" style={{ color: getAttendanceColor(studentReport.summary.attendance_rate) }}>
                    {studentReport.summary.attendance_rate.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Status Summary */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--spacing-4)", marginBottom: "var(--spacing-6)" }}>
              <div style={{ textAlign: "center" }}>
                <span className="badge status-present" style={{ fontSize: "var(--font-size-lg)", padding: "var(--spacing-2) var(--spacing-4)" }}>
                  {studentReport.summary.present} Present
                </span>
              </div>
              <div style={{ textAlign: "center" }}>
                <span className="badge status-absent" style={{ fontSize: "var(--font-size-lg)", padding: "var(--spacing-2) var(--spacing-4)" }}>
                  {studentReport.summary.absent} Absent
                </span>
              </div>
              <div style={{ textAlign: "center" }}>
                <span className="badge status-late" style={{ fontSize: "var(--font-size-lg)", padding: "var(--spacing-2) var(--spacing-4)" }}>
                  {studentReport.summary.late} Late
                </span>
              </div>
              <div style={{ textAlign: "center" }}>
                <span className="badge status-excused" style={{ fontSize: "var(--font-size-lg)", padding: "var(--spacing-2) var(--spacing-4)" }}>
                  {studentReport.summary.excused} Excused
                </span>
              </div>
            </div>

            {/* Records Table */}
            {studentReport.records.length > 0 && (
              <>
                <h4 style={{ marginBottom: "var(--spacing-4)", fontWeight: "var(--font-weight-semibold)" }}>
                  Attendance Records
                </h4>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Class</th>
                        <th>Status</th>
                        <th>Arrival Time</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentReport.records.map((record) => (
                        <tr key={record.id}>
                          <td>{record.date}</td>
                          <td>{record.class_name}</td>
                          <td>
                            <span className={`badge status-${record.status.toLowerCase()}`}>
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
              </>
            )}
          </div>
        </div>
      ) : classReport ? (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <FileText size={20} style={{ marginRight: "var(--spacing-2)" }} />
              Class Report - {classReport.class_info.name}
            </h3>
            <button className="btn btn-secondary" onClick={exportToCSV}>
              <Download size={16} />
              Export CSV
            </button>
          </div>
          <div className="card-body">
            {/* Class Info */}
            <div style={{ display: "flex", gap: "var(--spacing-6)", marginBottom: "var(--spacing-6)", padding: "var(--spacing-4)", backgroundColor: "var(--color-gray-50)", borderRadius: "var(--radius-lg)" }}>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Class Code</div>
                <div style={{ fontWeight: "var(--font-weight-semibold)" }}>{classReport.class_info.class_code}</div>
              </div>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Subject</div>
                <div style={{ fontWeight: "var(--font-weight-semibold)" }}>{classReport.class_info.subject || "-"}</div>
              </div>
              <div>
                <div style={{ fontSize: "var(--font-size-xs)", color: "var(--color-text-secondary)" }}>Period</div>
                <div style={{ fontWeight: "var(--font-weight-semibold)" }}>{classReport.start_date} to {classReport.end_date}</div>
              </div>
            </div>

            {/* Summary */}
            <div className="stats-grid" style={{ marginBottom: "var(--spacing-6)" }}>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Total Records</div>
                  <div className="stat-value">{classReport.summary.total_classes}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Overall Attendance Rate</div>
                  <div className="stat-value" style={{ color: getAttendanceColor(classReport.summary.attendance_rate) }}>
                    {classReport.summary.attendance_rate.toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            {/* Student Summaries */}
            {classReport.student_summaries.length > 0 && (
              <>
                <h4 style={{ marginBottom: "var(--spacing-4)", fontWeight: "var(--font-weight-semibold)" }}>
                  Student Attendance Summary
                </h4>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Total</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Late</th>
                        <th>Excused</th>
                        <th>Attendance Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classReport.student_summaries.map((student) => (
                        <tr key={student.student_id}>
                          <td><strong>{student.student_name}</strong></td>
                          <td>{student.total_classes}</td>
                          <td>{student.present}</td>
                          <td>{student.absent}</td>
                          <td>{student.late}</td>
                          <td>{student.excused}</td>
                          <td>
                            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
                              <div className="progress-bar" style={{ width: "100px" }}>
                                <div
                                  className={`progress-bar-fill ${getAttendanceBarColor(student.attendance_rate)}`}
                                  style={{ width: `${student.attendance_rate}%` }}
                                />
                              </div>
                              <span style={{ color: getAttendanceColor(student.attendance_rate), fontWeight: "var(--font-weight-medium)" }}>
                                {student.attendance_rate.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            <div className="empty-state">
              <FileText className="empty-state-icon" />
              <h3 className="empty-state-title">Generate a Report</h3>
              <p className="empty-state-description">
                Select report type, choose your filters, and click "Generate Report" to view attendance data.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsPage;
