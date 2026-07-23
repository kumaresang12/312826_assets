import { useEffect, useState } from 'react';
import { Download, FileBarChart, Users, Calendar } from 'lucide-react';
import {
  getClasses,
  getStudents,
  getClassAttendanceReport,
  getStudentAttendanceHistory,
  exportAttendance,
} from '../api-client';
import type { Class, Student, ClassAttendanceReport, StudentAttendanceHistory, User } from '../types';

interface ReportsPageProps {
  user: User;
}

type ReportType = 'class' | 'student';

export function ReportsPage({ user }: ReportsPageProps) {
  // User could be used for role-based filtering in future
  void user;
  const [reportType, setReportType] = useState<ReportType>('class');
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [classReport, setClassReport] = useState<ClassAttendanceReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceHistory | null>(null);

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [classesData, studentsData] = await Promise.all([
          getClasses(true),
          getStudents({ is_active: true }),
        ]);
        setClasses(classesData);
        setStudents(studentsData.items);
        if (classesData.length > 0) {
          setSelectedClassId(classesData[0].id);
        }
        if (studentsData.items.length > 0) {
          setSelectedStudentId(studentsData.items[0].id);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
      }
    };

    fetchInitialData();
  }, []);

  const handleGenerateReport = async () => {
    setLoading(true);
    setClassReport(null);
    setStudentReport(null);

    try {
      if (reportType === 'class' && selectedClassId) {
        const report = await getClassAttendanceReport(selectedClassId, startDate, endDate);
        setClassReport(report);
      } else if (reportType === 'student' && selectedStudentId) {
        const report = await getStudentAttendanceHistory(selectedStudentId, startDate, endDate);
        setStudentReport(report);
      }
    } catch (error) {
      console.error('Failed to generate report:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await exportAttendance(
        startDate,
        endDate,
        reportType === 'class' ? selectedClassId : undefined
      );

      // Create and download file
      const blob = new Blob([response.content], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = response.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export CSV:', error);
    }
  };

  const getAttendanceBarClass = (percentage: number) => {
    if (percentage >= 90) return 'success';
    if (percentage >= 75) return 'warning';
    return 'error';
  };

  return (
    <div>
      {/* Report Configuration */}
      <div className="card mb-6">
        <div className="card-header">
          <h3 className="card-title">Generate Report</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Report Type</label>
              <select
                className="form-select"
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
              >
                <option value="class">Class Attendance Report</option>
                <option value="student">Student Attendance History</option>
              </select>
            </div>

            {reportType === 'class' ? (
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Select Class</label>
                <select
                  className="form-select"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Select Student</label>
                <select
                  className="form-select"
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                >
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.first_name} {student.last_name} ({student.student_id})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-input"
                value={endDate}
                min={startDate}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <button className="btn btn-primary" onClick={handleGenerateReport} disabled={loading}>
              <FileBarChart size={16} />
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
            <button className="btn btn-secondary" onClick={handleExportCSV}>
              <Download size={16} />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Class Report */}
      {classReport && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">{classReport.class_info.name} - Attendance Report</h3>
              <p className="text-sm text-gray-500">
                {classReport.start_date} to {classReport.end_date} ({classReport.total_days} school days)
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p className="text-sm text-gray-500">Average Attendance</p>
              <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 'var(--font-weight-bold)', color: 'var(--color-primary-600)' }}>
                {classReport.average_attendance_percentage}%
              </p>
            </div>
          </div>

          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Days Present</th>
                  <th>Total Days</th>
                  <th>Attendance %</th>
                  <th style={{ width: '200px' }}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {classReport.student_summaries.map((summary) => (
                  <tr key={summary.student_id}>
                    <td className="font-medium">{summary.student_name}</td>
                    <td>{summary.present_days}</td>
                    <td>{summary.total_days}</td>
                    <td>
                      <span
                        className={`badge ${
                          summary.attendance_percentage >= 90
                            ? 'badge-success'
                            : summary.attendance_percentage >= 75
                            ? 'badge-warning'
                            : 'badge-error'
                        }`}
                      >
                        {summary.attendance_percentage}%
                      </span>
                    </td>
                    <td>
                      <div className="progress-bar">
                        <div
                          className={`progress-bar-fill ${getAttendanceBarClass(summary.attendance_percentage)}`}
                          style={{ width: `${summary.attendance_percentage}%` }}
                        ></div>
                      </div>
                    </td>
                  </tr>
                ))}
                {classReport.student_summaries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center text-gray-500">
                      No attendance data for this period
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Student Report */}
      {studentReport && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                {studentReport.student.first_name} {studentReport.student.last_name} - Attendance History
              </h3>
              <p className="text-sm text-gray-500">
                Student ID: {studentReport.student.student_id}
              </p>
            </div>
          </div>
          <div className="card-body">
            {/* Stats */}
            <div className="stats-grid" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon success">
                    <Calendar size={24} />
                  </div>
                </div>
                <div className="stat-card-value">{studentReport.total_days}</div>
                <div className="stat-card-label">Total Days</div>
              </div>

              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon success">
                    <Users size={24} />
                  </div>
                </div>
                <div className="stat-card-value">{studentReport.present_days}</div>
                <div className="stat-card-label">Days Present</div>
              </div>

              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon error">
                    <Users size={24} />
                  </div>
                </div>
                <div className="stat-card-value">{studentReport.absent_days}</div>
                <div className="stat-card-label">Days Absent</div>
              </div>

              <div className="stat-card">
                <div className="stat-card-header">
                  <div className="stat-card-icon primary">
                    <FileBarChart size={24} />
                  </div>
                </div>
                <div className="stat-card-value">{studentReport.attendance_percentage}%</div>
                <div className="stat-card-label">Attendance Rate</div>
              </div>
            </div>

            {/* Attendance Summary */}
            <div className="attendance-summary" style={{ marginBottom: 'var(--space-6)' }}>
              <div className="summary-item">
                <div className="summary-dot present"></div>
                <span className="summary-label">Present:</span>
                <span className="summary-value">{studentReport.present_days}</span>
              </div>
              <div className="summary-item">
                <div className="summary-dot absent"></div>
                <span className="summary-label">Absent:</span>
                <span className="summary-value">{studentReport.absent_days}</span>
              </div>
              <div className="summary-item">
                <div className="summary-dot late"></div>
                <span className="summary-label">Late:</span>
                <span className="summary-value">{studentReport.late_days}</span>
              </div>
              <div className="summary-item">
                <div className="summary-dot excused"></div>
                <span className="summary-label">Excused:</span>
                <span className="summary-value">{studentReport.excused_days}</span>
              </div>
            </div>

            {/* Attendance Records Table */}
            <h4 style={{ marginBottom: 'var(--space-4)', fontWeight: 'var(--font-weight-semibold)' }}>
              Attendance Records
            </h4>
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
                  {studentReport.records.map((record) => (
                    <tr key={record.id}>
                      <td>{new Date(record.date).toLocaleDateString()}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            record.status === 'P'
                              ? 'present'
                              : record.status === 'A'
                              ? 'absent'
                              : record.status === 'L'
                              ? 'late'
                              : 'excused'
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td className="text-gray-500">{record.notes || '-'}</td>
                    </tr>
                  ))}
                  {studentReport.records.length === 0 && (
                    <tr>
                      <td colSpan={3} className="text-center text-gray-500">
                        No attendance records for this period
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!classReport && !studentReport && !loading && (
        <div className="card">
          <div className="empty-state">
            <FileBarChart className="empty-state-icon" />
            <h3 className="empty-state-title">No report generated</h3>
            <p className="empty-state-description">
              Select a report type and date range, then click "Generate Report" to view attendance data.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
