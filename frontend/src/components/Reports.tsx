import { useState, useEffect } from 'react';
import {
  FileBarChart,
  Download,
  Calendar,
  User,
  BookOpen,
} from 'lucide-react';
import {
  Class,
  Student,
  StudentReport,
  ClassReport,
  DailyReport,
} from '../types';
import {
  getClasses,
  getStudents,
  getStudentReport,
  getClassReport,
  getDailyReport,
} from '../api-client';

type ReportType = 'daily' | 'student' | 'class';

function Reports() {
  const [reportType, setReportType] = useState<ReportType>('daily');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter options
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);

  // Report data
  const [dailyReportData, setDailyReportData] = useState<DailyReport | null>(null);
  const [studentReportData, setStudentReportData] = useState<StudentReport | null>(null);
  const [classReportData, setClassReportData] = useState<ClassReport | null>(null);

  // Load filter options
  useEffect(() => {
    Promise.all([
      getClasses({ is_active: true, page_size: 100 }),
      getStudents({ status: 'ACTIVE', page_size: 100 }),
    ]).then(([classesRes, studentsRes]) => {
      setClasses(classesRes.items);
      setStudents(studentsRes.items);
    }).catch(console.error);
  }, []);

  const handleGenerateReport = async () => {
    setLoading(true);
    setError(null);
    setDailyReportData(null);
    setStudentReportData(null);
    setClassReportData(null);

    try {
      switch (reportType) {
        case 'daily':
          const dailyData = await getDailyReport(reportDate);
          setDailyReportData(dailyData);
          break;
        case 'student':
          if (!selectedStudentId) {
            setError('Please select a student');
            break;
          }
          const studentData = await getStudentReport(selectedStudentId, {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
          });
          setStudentReportData(studentData);
          break;
        case 'class':
          if (!selectedClassId) {
            setError('Please select a class');
            break;
          }
          const classData = await getClassReport(selectedClassId, {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
          });
          setClassReportData(classData);
          break;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    let csvContent = '';
    let filename = '';

    if (reportType === 'daily' && dailyReportData) {
      filename = `daily-report-${dailyReportData.date}.csv`;
      csvContent = 'Class,Present,Absent,Late,Excused,Total,Attendance Rate\n';
      dailyReportData.class_breakdown.forEach((cls) => {
        const rate = cls.total > 0 ? Math.round(((cls.present + cls.late) / cls.total) * 100) : 0;
        csvContent += `"${cls.class_name}",${cls.present},${cls.absent},${cls.late},${cls.excused},${cls.total},${rate}%\n`;
      });
    } else if (reportType === 'student' && studentReportData) {
      filename = `student-report-${studentReportData.student.student_id}.csv`;
      csvContent = 'Date,Class,Status,Arrival Time,Notes\n';
      studentReportData.records.forEach((rec) => {
        csvContent += `${rec.date},"${rec.class_name}",${rec.status},${rec.arrival_time || ''},${rec.notes || ''}\n`;
      });
    } else if (reportType === 'class' && classReportData) {
      filename = `class-report-${classReportData.class_info.class_code}.csv`;
      csvContent = 'Student,Present,Absent,Late,Excused,Total,Attendance Rate\n';
      classReportData.student_breakdown.forEach((student) => {
        const rate = student.total > 0 ? Math.round(((student.present + student.late) / student.total) * 100) : 0;
        csvContent += `"${student.student_name}",${student.present},${student.absent},${student.late},${student.excused},${student.total},${rate}%\n`;
      });
    }

    if (csvContent) {
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const getAttendanceRateColor = (rate: number) => {
    if (rate >= 90) return 'var(--color-success-600)';
    if (rate >= 75) return 'var(--color-warning-600)';
    return 'var(--color-error-600)';
  };

  const getProgressClass = (rate: number) => {
    if (rate >= 90) return 'success';
    if (rate >= 75) return 'warning';
    return 'error';
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <p className="page-subtitle">Generate and export attendance reports</p>
      </div>
      <div className="page-content">
        {error && <div className="alert error">{error}</div>}

        {/* Report Type Selection */}
        <div className="card" style={{ marginBottom: 'var(--spacing-6)' }}>
          <div className="card-body">
            <div className="tabs">
              <button
                className={`tab ${reportType === 'daily' ? 'active' : ''}`}
                onClick={() => setReportType('daily')}
              >
                <Calendar size={16} style={{ marginRight: 'var(--spacing-2)' }} />
                Daily Report
              </button>
              <button
                className={`tab ${reportType === 'student' ? 'active' : ''}`}
                onClick={() => setReportType('student')}
              >
                <User size={16} style={{ marginRight: 'var(--spacing-2)' }} />
                Student Report
              </button>
              <button
                className={`tab ${reportType === 'class' ? 'active' : ''}`}
                onClick={() => setReportType('class')}
              >
                <BookOpen size={16} style={{ marginRight: 'var(--spacing-2)' }} />
                Class Report
              </button>
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: 'var(--spacing-4)', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: 'var(--spacing-4)' }}>
              {reportType === 'daily' && (
                <div className="form-group" style={{ marginBottom: 0, minWidth: '180px' }}>
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                  />
                </div>
              )}

              {reportType === 'student' && (
                <div className="form-group" style={{ marginBottom: 0, minWidth: '250px', flex: 1 }}>
                  <label className="form-label">Student</label>
                  <select
                    className="form-select"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                  >
                    <option value="">Select a student...</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.student_id} - {student.first_name} {student.last_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {reportType === 'class' && (
                <div className="form-group" style={{ marginBottom: 0, minWidth: '250px', flex: 1 }}>
                  <label className="form-label">Class</label>
                  <select
                    className="form-select"
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                  >
                    <option value="">Select a class...</option>
                    {classes.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.class_code} - {cls.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(reportType === 'student' || reportType === 'class') && (
                <>
                  <div className="form-group" style={{ marginBottom: 0, minWidth: '150px' }}>
                    <label className="form-label">Date From</label>
                    <input
                      type="date"
                      className="form-input"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0, minWidth: '150px' }}>
                    <label className="form-label">Date To</label>
                    <input
                      type="date"
                      className="form-input"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>
                </>
              )}

              <button className="btn btn-primary" onClick={handleGenerateReport} disabled={loading}>
                {loading ? 'Generating...' : 'Generate Report'}
              </button>
            </div>
          </div>
        </div>

        {/* Report Content */}
        {loading && (
          <div className="card">
            <div className="loading-container">
              <div className="loading-spinner" />
              <p className="loading-text">Generating report...</p>
            </div>
          </div>
        )}

        {!loading && !dailyReportData && !studentReportData && !classReportData && (
          <div className="card">
            <div className="empty-state">
              <FileBarChart className="empty-state-icon" />
              <h3 className="empty-state-title">No Report Generated</h3>
              <p className="empty-state-text">Select your report parameters and click Generate Report</p>
            </div>
          </div>
        )}

        {/* Daily Report */}
        {dailyReportData && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Daily Attendance Report - {dailyReportData.date}</h2>
              <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
                <Download size={16} />
                Export CSV
              </button>
            </div>
            <div className="card-body">
              <div className="report-summary">
                <div className="report-summary-item">
                  <div className="report-summary-value">{dailyReportData.total_classes}</div>
                  <div className="report-summary-label">Classes</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value">{dailyReportData.total_students}</div>
                  <div className="report-summary-label">Students</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-success-600)' }}>{dailyReportData.present}</div>
                  <div className="report-summary-label">Present</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-error-600)' }}>{dailyReportData.absent}</div>
                  <div className="report-summary-label">Absent</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-warning-600)' }}>{dailyReportData.late}</div>
                  <div className="report-summary-label">Late</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: getAttendanceRateColor(dailyReportData.attendance_rate) }}>
                    {dailyReportData.attendance_rate}%
                  </div>
                  <div className="report-summary-label">Attendance Rate</div>
                </div>
              </div>

              {dailyReportData.class_breakdown.length > 0 && (
                <div className="table-container" style={{ marginTop: 'var(--spacing-6)' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Late</th>
                        <th>Excused</th>
                        <th>Total</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReportData.class_breakdown.map((cls) => {
                        const rate = cls.total > 0 ? Math.round(((cls.present + cls.late) / cls.total) * 100) : 0;
                        return (
                          <tr key={cls.class_id}>
                            <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{cls.class_name}</td>
                            <td><span className="badge present">{cls.present}</span></td>
                            <td><span className="badge absent">{cls.absent}</span></td>
                            <td><span className="badge late">{cls.late}</span></td>
                            <td><span className="badge excused">{cls.excused}</span></td>
                            <td>{cls.total}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <div className="progress-bar" style={{ width: '80px' }}>
                                  <div
                                    className={`progress-bar-fill ${getProgressClass(rate)}`}
                                    style={{ width: `${rate}%` }}
                                  />
                                </div>
                                <span style={{ color: getAttendanceRateColor(rate), fontWeight: 'var(--font-weight-medium)' }}>{rate}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Student Report */}
        {studentReportData && (
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  Student Report - {studentReportData.student.first_name} {studentReportData.student.last_name}
                </h2>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', marginTop: 'var(--spacing-1)' }}>
                  {studentReportData.student.student_id} • {studentReportData.student.grade || 'No grade'}
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
                <Download size={16} />
                Export CSV
              </button>
            </div>
            <div className="card-body">
              <div className="report-summary">
                <div className="report-summary-item">
                  <div className="report-summary-value">{studentReportData.summary.total_records}</div>
                  <div className="report-summary-label">Total Records</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-success-600)' }}>{studentReportData.summary.present_count}</div>
                  <div className="report-summary-label">Present</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-error-600)' }}>{studentReportData.summary.absent_count}</div>
                  <div className="report-summary-label">Absent</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-warning-600)' }}>{studentReportData.summary.late_count}</div>
                  <div className="report-summary-label">Late</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-info-600)' }}>{studentReportData.summary.excused_count}</div>
                  <div className="report-summary-label">Excused</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: getAttendanceRateColor(studentReportData.summary.attendance_rate) }}>
                    {studentReportData.summary.attendance_rate}%
                  </div>
                  <div className="report-summary-label">Attendance Rate</div>
                </div>
              </div>

              {studentReportData.records.length > 0 && (
                <div className="table-container" style={{ marginTop: 'var(--spacing-6)' }}>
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
                      {studentReportData.records.map((record) => (
                        <tr key={record.id}>
                          <td>{record.date}</td>
                          <td>{record.class_name}</td>
                          <td>
                            <span className={`badge ${record.status.toLowerCase()}`}>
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
              )}
            </div>
          </div>
        )}

        {/* Class Report */}
        {classReportData && (
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Class Report - {classReportData.class_info.name}</h2>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-500)', marginTop: 'var(--spacing-1)' }}>
                  {classReportData.class_info.class_code} • {classReportData.class_info.subject || 'No subject'} • {classReportData.class_info.teacher_name || 'No teacher'}
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
                <Download size={16} />
                Export CSV
              </button>
            </div>
            <div className="card-body">
              <div className="report-summary">
                <div className="report-summary-item">
                  <div className="report-summary-value">{classReportData.summary.total_records}</div>
                  <div className="report-summary-label">Total Records</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-success-600)' }}>{classReportData.summary.present_count}</div>
                  <div className="report-summary-label">Present</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-error-600)' }}>{classReportData.summary.absent_count}</div>
                  <div className="report-summary-label">Absent</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-warning-600)' }}>{classReportData.summary.late_count}</div>
                  <div className="report-summary-label">Late</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: 'var(--color-info-600)' }}>{classReportData.summary.excused_count}</div>
                  <div className="report-summary-label">Excused</div>
                </div>
                <div className="report-summary-item">
                  <div className="report-summary-value" style={{ color: getAttendanceRateColor(classReportData.summary.attendance_rate) }}>
                    {classReportData.summary.attendance_rate}%
                  </div>
                  <div className="report-summary-label">Attendance Rate</div>
                </div>
              </div>

              {classReportData.student_breakdown.length > 0 && (
                <div className="table-container" style={{ marginTop: 'var(--spacing-6)' }}>
                  <h3 style={{ marginBottom: 'var(--spacing-4)', fontSize: 'var(--font-size-base)', fontWeight: 'var(--font-weight-semibold)' }}>
                    Student Breakdown
                  </h3>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Late</th>
                        <th>Excused</th>
                        <th>Total</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classReportData.student_breakdown.map((student) => {
                        const rate = student.total > 0 ? Math.round(((student.present + student.late) / student.total) * 100) : 0;
                        return (
                          <tr key={student.student_id}>
                            <td style={{ fontWeight: 'var(--font-weight-medium)' }}>{student.student_name}</td>
                            <td><span className="badge present">{student.present}</span></td>
                            <td><span className="badge absent">{student.absent}</span></td>
                            <td><span className="badge late">{student.late}</span></td>
                            <td><span className="badge excused">{student.excused}</span></td>
                            <td>{student.total}</td>
                            <td>
                              <div className="flex items-center gap-2">
                                <div className="progress-bar" style={{ width: '80px' }}>
                                  <div
                                    className={`progress-bar-fill ${getProgressClass(rate)}`}
                                    style={{ width: `${rate}%` }}
                                  />
                                </div>
                                <span style={{ color: getAttendanceRateColor(rate), fontWeight: 'var(--font-weight-medium)' }}>{rate}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default Reports;
