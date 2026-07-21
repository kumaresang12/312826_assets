import { useState, useEffect } from 'react';
import {
  getDailyReport,
  getInstitutionReport,
  getStudents,
  getClasses,
  getStudentReport,
  getClassReport,
  getAttendanceRecords,
} from '../api-client';
import type {
  DailyAttendanceReport,
  InstitutionReport,
  Student,
  ClassInfo,
  StudentAttendanceSummary,
  ClassAttendanceSummary,
  AttendanceRecord,
} from '../types';

type ReportType = 'daily' | 'student' | 'class' | 'institution';

function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('daily');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Date filters
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [startDate, setStartDate] = useState<string>(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [endDate, setEndDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  // Entity selectors
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');

  // Report data
  const [dailyReport, setDailyReport] = useState<DailyAttendanceReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceSummary | null>(null);
  const [classReport, setClassReport] = useState<ClassAttendanceSummary | null>(null);
  const [institutionReport, setInstitutionReport] = useState<InstitutionReport | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    loadEntities();
  }, []);

  useEffect(() => {
    loadReport();
  }, [reportType, selectedDate, startDate, endDate, selectedStudentId, selectedClassId]);

  async function loadEntities() {
    try {
      const [studentsData, classesData] = await Promise.all([
        getStudents({ page_size: 100 }),
        getClasses({ page_size: 100 }),
      ]);
      setStudents(studentsData.items);
      setClasses(classesData.items);
      if (studentsData.items.length > 0) {
        setSelectedStudentId(studentsData.items[0].id);
      }
      if (classesData.items.length > 0) {
        setSelectedClassId(classesData.items[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    }
  }

  async function loadReport() {
    try {
      setLoading(true);
      setError(null);

      switch (reportType) {
        case 'daily':
          const daily = await getDailyReport(selectedDate);
          setDailyReport(daily);
          const dailyRecords = await getAttendanceRecords({
            start_date: selectedDate,
            end_date: selectedDate,
            page_size: 100,
          });
          setAttendanceRecords(dailyRecords.items);
          break;

        case 'student':
          if (selectedStudentId) {
            const student = await getStudentReport(selectedStudentId, startDate, endDate);
            setStudentReport(student);
            const studentRecords = await getAttendanceRecords({
              student_id: selectedStudentId,
              start_date: startDate,
              end_date: endDate,
              page_size: 100,
            });
            setAttendanceRecords(studentRecords.items);
          }
          break;

        case 'class':
          if (selectedClassId) {
            const cls = await getClassReport(selectedClassId, startDate, endDate);
            setClassReport(cls);
            const classRecords = await getAttendanceRecords({
              class_id: selectedClassId,
              start_date: startDate,
              end_date: endDate,
              page_size: 100,
            });
            setAttendanceRecords(classRecords.items);
          }
          break;

        case 'institution':
          const inst = await getInstitutionReport(startDate, endDate);
          setInstitutionReport(inst);
          setAttendanceRecords([]);
          break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }

  function exportToCSV() {
    if (attendanceRecords.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = ['Date', 'Student Name', 'Class', 'Status', 'Arrival Time', 'Notes'];
    const rows = attendanceRecords.map((r) => [
      r.date,
      r.student_name,
      r.class_name,
      r.status,
      r.arrival_time || '',
      r.notes || '',
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <p className="page-subtitle">Generate and export attendance reports</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        <button
          className={`tab ${reportType === 'daily' ? 'active' : ''}`}
          onClick={() => setReportType('daily')}
        >
          Daily Report
        </button>
        <button
          className={`tab ${reportType === 'student' ? 'active' : ''}`}
          onClick={() => setReportType('student')}
        >
          Student Report
        </button>
        <button
          className={`tab ${reportType === 'class' ? 'active' : ''}`}
          onClick={() => setReportType('class')}
        >
          Class Report
        </button>
        <button
          className={`tab ${reportType === 'institution' ? 'active' : ''}`}
          onClick={() => setReportType('institution')}
        >
          Institution Report
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="report-filters">
            {reportType === 'daily' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                />
              </div>
            )}

            {reportType === 'student' && (
              <>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Student</label>
                  <select
                    className="form-select"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    style={{ minWidth: '200px' }}
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.first_name} {s.last_name} ({s.student_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            {reportType === 'class' && (
              <>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Class</label>
                  <select
                    className="form-select"
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    style={{ minWidth: '200px' }}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.class_code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            {reportType === 'institution' && (
              <>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}

            {attendanceRecords.length > 0 && (
              <button className="btn btn-primary" onClick={exportToCSV}>
                📥 Export CSV
              </button>
            )}
          </div>

          {loading ? (
            <div className="loading">
              <div className="spinner"></div>
            </div>
          ) : (
            <>
              {/* Daily Report */}
              {reportType === 'daily' && dailyReport && (
                <div>
                  <h3 style={{ marginBottom: 'var(--spacing-md)' }}>
                    Daily Report - {new Date(dailyReport.date).toLocaleDateString()}
                  </h3>
                  <div className="report-summary">
                    <div className="summary-item">
                      <div className="summary-value">{dailyReport.total_classes}</div>
                      <div className="summary-label">Classes</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value">{dailyReport.total_students}</div>
                      <div className="summary-label">Students</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value" style={{ color: 'var(--color-success)' }}>
                        {dailyReport.present}
                      </div>
                      <div className="summary-label">Present</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value" style={{ color: 'var(--color-danger)' }}>
                        {dailyReport.absent}
                      </div>
                      <div className="summary-label">Absent</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value" style={{ color: 'var(--color-warning)' }}>
                        {dailyReport.late}
                      </div>
                      <div className="summary-label">Late</div>
                    </div>
                    <div className="summary-item">
                      <div
                        className="summary-value"
                        style={{
                          color:
                            dailyReport.attendance_rate >= 85
                              ? 'var(--color-success)'
                              : dailyReport.attendance_rate >= 70
                              ? 'var(--color-warning)'
                              : 'var(--color-danger)',
                        }}
                      >
                        {dailyReport.attendance_rate.toFixed(1)}%
                      </div>
                      <div className="summary-label">Attendance Rate</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Student Report */}
              {reportType === 'student' && studentReport && (
                <div>
                  <h3 style={{ marginBottom: 'var(--spacing-md)' }}>
                    Student Report - {studentReport.student_name}
                  </h3>
                  <div className="report-summary">
                    <div className="summary-item">
                      <div className="summary-value">{studentReport.total_classes}</div>
                      <div className="summary-label">Total Classes</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value" style={{ color: 'var(--color-success)' }}>
                        {studentReport.present}
                      </div>
                      <div className="summary-label">Present</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value" style={{ color: 'var(--color-danger)' }}>
                        {studentReport.absent}
                      </div>
                      <div className="summary-label">Absent</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value" style={{ color: 'var(--color-warning)' }}>
                        {studentReport.late}
                      </div>
                      <div className="summary-label">Late</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value" style={{ color: 'var(--color-info)' }}>
                        {studentReport.excused}
                      </div>
                      <div className="summary-label">Excused</div>
                    </div>
                    <div className="summary-item">
                      <div
                        className="summary-value"
                        style={{
                          color:
                            studentReport.attendance_rate >= 85
                              ? 'var(--color-success)'
                              : studentReport.attendance_rate >= 70
                              ? 'var(--color-warning)'
                              : 'var(--color-danger)',
                        }}
                      >
                        {studentReport.attendance_rate.toFixed(1)}%
                      </div>
                      <div className="summary-label">Attendance Rate</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Class Report */}
              {reportType === 'class' && classReport && (
                <div>
                  <h3 style={{ marginBottom: 'var(--spacing-md)' }}>
                    Class Report - {classReport.class_name}
                  </h3>
                  <div className="report-summary">
                    <div className="summary-item">
                      <div className="summary-value">{classReport.total_sessions}</div>
                      <div className="summary-label">Total Sessions</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value">{classReport.total_enrolled}</div>
                      <div className="summary-label">Enrolled Students</div>
                    </div>
                    <div className="summary-item">
                      <div
                        className="summary-value"
                        style={{
                          color:
                            classReport.avg_attendance_rate >= 85
                              ? 'var(--color-success)'
                              : classReport.avg_attendance_rate >= 70
                              ? 'var(--color-warning)'
                              : 'var(--color-danger)',
                        }}
                      >
                        {classReport.avg_attendance_rate.toFixed(1)}%
                      </div>
                      <div className="summary-label">Avg Attendance Rate</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Institution Report */}
              {reportType === 'institution' && institutionReport && (
                <div>
                  <h3 style={{ marginBottom: 'var(--spacing-md)' }}>
                    Institution Report ({new Date(institutionReport.date_range_start).toLocaleDateString()} - {new Date(institutionReport.date_range_end).toLocaleDateString()})
                  </h3>
                  <div className="report-summary">
                    <div className="summary-item">
                      <div className="summary-value">{institutionReport.total_students}</div>
                      <div className="summary-label">Total Students</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value">{institutionReport.total_classes}</div>
                      <div className="summary-label">Total Classes</div>
                    </div>
                    <div className="summary-item">
                      <div className="summary-value">{institutionReport.total_attendance_records}</div>
                      <div className="summary-label">Attendance Records</div>
                    </div>
                    <div className="summary-item">
                      <div
                        className="summary-value"
                        style={{
                          color:
                            institutionReport.overall_attendance_rate >= 85
                              ? 'var(--color-success)'
                              : institutionReport.overall_attendance_rate >= 70
                              ? 'var(--color-warning)'
                              : 'var(--color-danger)',
                        }}
                      >
                        {institutionReport.overall_attendance_rate.toFixed(1)}%
                      </div>
                      <div className="summary-label">Overall Attendance</div>
                    </div>
                    <div className="summary-item">
                      <div
                        className="summary-value"
                        style={{
                          color: institutionReport.students_below_threshold > 0 ? 'var(--color-warning)' : 'var(--color-success)',
                        }}
                      >
                        {institutionReport.students_below_threshold}
                      </div>
                      <div className="summary-label">Below Threshold</div>
                    </div>
                  </div>

                  {institutionReport.classes.length > 0 && (
                    <div style={{ marginTop: 'var(--spacing-lg)' }}>
                      <h4 style={{ marginBottom: 'var(--spacing-md)' }}>Class Breakdown</h4>
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>Class</th>
                              <th>Sessions</th>
                              <th>Enrolled</th>
                              <th>Attendance Rate</th>
                            </tr>
                          </thead>
                          <tbody>
                            {institutionReport.classes.map((cls) => (
                              <tr key={cls.class_id}>
                                <td>{cls.class_name}</td>
                                <td>{cls.total_sessions}</td>
                                <td>{cls.total_enrolled}</td>
                                <td>
                                  <span
                                    style={{
                                      color:
                                        cls.avg_attendance_rate >= 85
                                          ? 'var(--color-success)'
                                          : cls.avg_attendance_rate >= 70
                                          ? 'var(--color-warning)'
                                          : 'var(--color-danger)',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {cls.avg_attendance_rate.toFixed(1)}%
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Attendance Records Table */}
              {attendanceRecords.length > 0 && reportType !== 'institution' && (
                <div style={{ marginTop: 'var(--spacing-lg)' }}>
                  <h4 style={{ marginBottom: 'var(--spacing-md)' }}>
                    Attendance Records ({attendanceRecords.length})
                  </h4>
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Student</th>
                          <th>Class</th>
                          <th>Status</th>
                          <th>Arrival Time</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceRecords.map((record) => (
                          <tr key={record.id}>
                            <td>{new Date(record.date).toLocaleDateString()}</td>
                            <td>{record.student_name}</td>
                            <td>{record.class_name}</td>
                            <td>
                              <span className={`badge badge-${record.status.toLowerCase()}`}>
                                {record.status}
                              </span>
                            </td>
                            <td>{record.arrival_time || '-'}</td>
                            <td>{record.notes || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Empty state */}
              {!loading &&
                ((reportType === 'daily' && !dailyReport) ||
                  (reportType === 'student' && !studentReport) ||
                  (reportType === 'class' && !classReport) ||
                  (reportType === 'institution' && !institutionReport)) && (
                  <div className="empty-state">
                    <div className="empty-state-icon">📈</div>
                    <h3 className="empty-state-title">No Data Available</h3>
                    <p>Select filters to generate a report.</p>
                  </div>
                )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default ReportsPage;
