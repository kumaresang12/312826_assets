import { useState, useEffect } from 'react';
import {
  Calendar,
  Download,
  FileText,
  Users,
  BookOpen,
  AlertTriangle,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  getDailyReport,
  getStudentReport,
  getClassReport,
  getAtRiskStudents,
  getStudents,
  getClasses,
} from '../api-client';
import {
  DailyReport,
  StudentAttendanceReport,
  ClassAttendanceReport,
  AtRiskReport,
  Student,
  ClassWithTeacher,
} from '../types';

type ReportType = 'daily' | 'student' | 'class' | 'at-risk';

export default function Reports() {
  const [activeTab, setActiveTab] = useState<ReportType>('daily');
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  // Data
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassWithTeacher[]>([]);
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceReport | null>(null);
  const [classReport, setClassReport] = useState<ClassAttendanceReport | null>(null);
  const [atRiskReport, setAtRiskReport] = useState<AtRiskReport | null>(null);

  useEffect(() => {
    loadDropdownData();
  }, []);

  useEffect(() => {
    if (activeTab === 'daily') {
      loadDailyReport();
    } else if (activeTab === 'at-risk') {
      loadAtRiskReport();
    }
  }, [activeTab, selectedDate]);

  async function loadDropdownData() {
    try {
      const [studentsData, classesData] = await Promise.all([
        getStudents({ status: 'ACTIVE' }),
        getClasses({ is_active: true }),
      ]);
      setStudents(studentsData);
      setClasses(classesData);
    } catch (error) {
      console.error('Failed to load dropdown data:', error);
    }
  }

  async function loadDailyReport() {
    setLoading(true);
    try {
      const report = await getDailyReport(selectedDate);
      setDailyReport(report);
    } catch (error) {
      console.error('Failed to load daily report:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadStudentReport() {
    if (!selectedStudentId) return;
    setLoading(true);
    try {
      const report = await getStudentReport(
        selectedStudentId,
        dateFrom || undefined,
        dateTo || undefined
      );
      setStudentReport(report);
    } catch (error) {
      console.error('Failed to load student report:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadClassReport() {
    if (!selectedClassId) return;
    setLoading(true);
    try {
      const report = await getClassReport(selectedClassId, selectedDate);
      setClassReport(report);
    } catch (error) {
      console.error('Failed to load class report:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadAtRiskReport() {
    setLoading(true);
    try {
      const report = await getAtRiskStudents(85);
      setAtRiskReport(report);
    } catch (error) {
      console.error('Failed to load at-risk report:', error);
    } finally {
      setLoading(false);
    }
  }

  function exportToCSV(data: unknown[], filename: string) {
    if (!data || data.length === 0) return;

    const headers = Object.keys(data[0] as object);
    const csvContent = [
      headers.join(','),
      ...data.map((row) =>
        headers.map((h) => {
          const value = (row as Record<string, unknown>)[h];
          return typeof value === 'string' && value.includes(',')
            ? `"${value}"`
            : value;
        }).join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  function getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'PRESENT':
        return 'badge-present';
      case 'ABSENT':
        return 'badge-absent';
      case 'LATE':
        return 'badge-late';
      case 'EXCUSED':
        return 'badge-excused';
      default:
        return '';
    }
  }

  function navigateDate(direction: 'prev' | 'next') {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + (direction === 'next' ? 1 : -1));
    const newDate = current.toISOString().split('T')[0];
    if (newDate <= new Date().toISOString().split('T')[0]) {
      setSelectedDate(newDate);
    }
  }

  return (
    <div>
      {/* Tabs */}
      <div className="tabs mb-6">
        <button
          className={`tab ${activeTab === 'daily' ? 'active' : ''}`}
          onClick={() => setActiveTab('daily')}
        >
          <Calendar size={16} style={{ marginRight: 'var(--spacing-2)' }} />
          Daily Report
        </button>
        <button
          className={`tab ${activeTab === 'student' ? 'active' : ''}`}
          onClick={() => setActiveTab('student')}
        >
          <Users size={16} style={{ marginRight: 'var(--spacing-2)' }} />
          Student Report
        </button>
        <button
          className={`tab ${activeTab === 'class' ? 'active' : ''}`}
          onClick={() => setActiveTab('class')}
        >
          <BookOpen size={16} style={{ marginRight: 'var(--spacing-2)' }} />
          Class Report
        </button>
        <button
          className={`tab ${activeTab === 'at-risk' ? 'active' : ''}`}
          onClick={() => setActiveTab('at-risk')}
        >
          <AlertTriangle size={16} style={{ marginRight: 'var(--spacing-2)' }} />
          At-Risk Students
        </button>
      </div>

      {/* Daily Report */}
      {activeTab === 'daily' && (
        <>
          <div className="card mb-6">
            <div className="card-body">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    className="btn btn-icon btn-secondary"
                    onClick={() => navigateDate('prev')}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <input
                    type="date"
                    className="form-input date-input"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                  />
                  <button
                    className="btn btn-icon btn-secondary"
                    onClick={() => navigateDate('next')}
                    disabled={selectedDate >= new Date().toISOString().split('T')[0]}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
                {dailyReport && dailyReport.by_class.length > 0 && (
                  <button
                    className="btn btn-secondary"
                    onClick={() =>
                      exportToCSV(
                        dailyReport.by_class.map((c) => ({
                          class: c.class_info.name,
                          present: c.present,
                          absent: c.absent,
                          late: c.late,
                          excused: c.excused,
                          rate: `${c.attendance_rate}%`,
                        })),
                        'daily_report'
                      )
                    }
                  >
                    <Download size={18} />
                    Export CSV
                  </button>
                )}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : dailyReport ? (
            <>
              {/* Summary Cards */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon primary">
                    <TrendingUp />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Attendance Rate</div>
                    <div className="stat-value">{dailyReport.attendance_rate}%</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon success">
                    <Users />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Present</div>
                    <div className="stat-value">{dailyReport.present}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon error">
                    <Users />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Absent</div>
                    <div className="stat-value">{dailyReport.absent}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon warning">
                    <Users />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Late</div>
                    <div className="stat-value">{dailyReport.late}</div>
                  </div>
                </div>
              </div>

              {/* By Class */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Attendance by Class</h3>
                </div>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Total</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Late</th>
                        <th>Excused</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReport.by_class.map((item) => (
                        <tr key={item.class_info.id}>
                          <td style={{ fontWeight: 'var(--font-weight-medium)' }}>
                            {item.class_info.name}
                            <div className="text-sm text-gray-500">
                              {item.class_info.class_code}
                            </div>
                          </td>
                          <td>{item.total_students}</td>
                          <td style={{ color: 'var(--color-success-600)' }}>{item.present}</td>
                          <td style={{ color: 'var(--color-error-600)' }}>{item.absent}</td>
                          <td style={{ color: 'var(--color-warning-600)' }}>{item.late}</td>
                          <td style={{ color: 'var(--color-info-600)' }}>{item.excused}</td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div
                                className="progress-bar"
                                style={{ width: '80px', height: '6px' }}
                              >
                                <div
                                  className={`progress-fill ${
                                    item.attendance_rate >= 90
                                      ? 'success'
                                      : item.attendance_rate >= 75
                                      ? 'warning'
                                      : 'error'
                                  }`}
                                  style={{ width: `${item.attendance_rate}%` }}
                                ></div>
                              </div>
                              <span className="text-sm">{item.attendance_rate}%</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="card">
              <div className="card-body">
                <div className="empty-state">
                  <FileText className="empty-state-icon" />
                  <div className="empty-state-title">No data available</div>
                  <div className="empty-state-text">
                    No attendance records found for this date.
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Student Report */}
      {activeTab === 'student' && (
        <>
          <div className="card mb-6">
            <div className="card-body">
              <div className="form-row">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Select Student</label>
                  <select
                    className="form-select"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                  >
                    <option value="">Choose a student...</option>
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.first_name} {student.last_name} ({student.student_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Date From</label>
                  <input
                    type="date"
                    className="form-input date-input"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Date To</label>
                  <input
                    type="date"
                    className="form-input date-input"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </div>
                <div
                  className="form-group"
                  style={{ marginBottom: 0, alignSelf: 'flex-end' }}
                >
                  <button
                    className="btn btn-primary"
                    onClick={loadStudentReport}
                    disabled={!selectedStudentId}
                  >
                    Generate Report
                  </button>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : studentReport ? (
            <>
              {/* Student Info & Summary */}
              <div className="card mb-6">
                <div className="card-body">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="avatar avatar-lg">
                      {studentReport.student.first_name[0]}
                      {studentReport.student.last_name[0]}
                    </div>
                    <div>
                      <h3
                        style={{
                          fontSize: 'var(--font-size-xl)',
                          fontWeight: 'var(--font-weight-semibold)',
                        }}
                      >
                        {studentReport.student.first_name} {studentReport.student.last_name}
                      </h3>
                      <div className="text-sm text-gray-500">
                        {studentReport.student.student_id} • Grade{' '}
                        {studentReport.student.grade || 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: 'var(--spacing-4)',
                      textAlign: 'center',
                    }}
                  >
                    <div
                      style={{
                        padding: 'var(--spacing-4)',
                        backgroundColor: 'var(--color-gray-50)',
                        borderRadius: 'var(--radius-lg)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 'var(--font-size-2xl)',
                          fontWeight: 'var(--font-weight-bold)',
                          color: 'var(--color-primary-600)',
                        }}
                      >
                        {studentReport.summary.total_classes}
                      </div>
                      <div className="text-sm text-gray-500">Total Classes</div>
                    </div>
                    <div
                      style={{
                        padding: 'var(--spacing-4)',
                        backgroundColor: 'var(--color-success-50)',
                        borderRadius: 'var(--radius-lg)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 'var(--font-size-2xl)',
                          fontWeight: 'var(--font-weight-bold)',
                          color: 'var(--color-success-600)',
                        }}
                      >
                        {studentReport.summary.present}
                      </div>
                      <div className="text-sm text-gray-500">Present</div>
                    </div>
                    <div
                      style={{
                        padding: 'var(--spacing-4)',
                        backgroundColor: 'var(--color-error-50)',
                        borderRadius: 'var(--radius-lg)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 'var(--font-size-2xl)',
                          fontWeight: 'var(--font-weight-bold)',
                          color: 'var(--color-error-600)',
                        }}
                      >
                        {studentReport.summary.absent}
                      </div>
                      <div className="text-sm text-gray-500">Absent</div>
                    </div>
                    <div
                      style={{
                        padding: 'var(--spacing-4)',
                        backgroundColor: 'var(--color-warning-50)',
                        borderRadius: 'var(--radius-lg)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 'var(--font-size-2xl)',
                          fontWeight: 'var(--font-weight-bold)',
                          color: 'var(--color-warning-600)',
                        }}
                      >
                        {studentReport.summary.late}
                      </div>
                      <div className="text-sm text-gray-500">Late</div>
                    </div>
                    <div
                      style={{
                        padding: 'var(--spacing-4)',
                        backgroundColor:
                          studentReport.summary.attendance_rate >= 85
                            ? 'var(--color-success-50)'
                            : 'var(--color-error-50)',
                        borderRadius: 'var(--radius-lg)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 'var(--font-size-2xl)',
                          fontWeight: 'var(--font-weight-bold)',
                          color:
                            studentReport.summary.attendance_rate >= 85
                              ? 'var(--color-success-600)'
                              : 'var(--color-error-600)',
                        }}
                      >
                        {studentReport.summary.attendance_rate}%
                      </div>
                      <div className="text-sm text-gray-500">Rate</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Attendance Records */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Attendance History</h3>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      exportToCSV(
                        studentReport.records.map((r) => ({
                          date: r.date,
                          status: r.status,
                          arrival_time: r.arrival_time || '',
                          notes: r.notes || '',
                        })),
                        `student_${studentReport.student.student_id}`
                      )
                    }
                  >
                    <Download size={16} />
                    Export
                  </button>
                </div>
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
                          <td>
                            {new Date(record.date).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>
                          <td>
                            <span className={`badge ${getStatusBadgeClass(record.status)}`}>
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
            </>
          ) : (
            <div className="card">
              <div className="card-body">
                <div className="empty-state">
                  <Users className="empty-state-icon" />
                  <div className="empty-state-title">Select a student</div>
                  <div className="empty-state-text">
                    Choose a student from the dropdown to view their attendance report.
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Class Report */}
      {activeTab === 'class' && (
        <>
          <div className="card mb-6">
            <div className="card-body">
              <div className="form-row">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Select Class</label>
                  <select
                    className="form-select"
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                  >
                    <option value="">Choose a class...</option>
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
                    className="form-input date-input"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div
                  className="form-group"
                  style={{ marginBottom: 0, alignSelf: 'flex-end' }}
                >
                  <button
                    className="btn btn-primary"
                    onClick={loadClassReport}
                    disabled={!selectedClassId}
                  >
                    Generate Report
                  </button>
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : classReport ? (
            <>
              {/* Summary */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon primary">
                    <Users />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Total Students</div>
                    <div className="stat-value">{classReport.total_students}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon success">
                    <Users />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Present</div>
                    <div className="stat-value">{classReport.present}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon error">
                    <Users />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Absent</div>
                    <div className="stat-value">{classReport.absent}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon primary">
                    <TrendingUp />
                  </div>
                  <div className="stat-content">
                    <div className="stat-label">Attendance Rate</div>
                    <div className="stat-value">{classReport.attendance_rate}%</div>
                  </div>
                </div>
              </div>

              {/* Records */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    {classReport.class_info.name} -{' '}
                    {new Date(classReport.date).toLocaleDateString()}
                  </h3>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      exportToCSV(
                        classReport.records.map((r) => ({
                          student: r.student
                            ? `${r.student.first_name} ${r.student.last_name}`
                            : 'Unknown',
                          student_id: r.student?.student_id || '',
                          status: r.status,
                          arrival_time: r.arrival_time || '',
                          notes: r.notes || '',
                        })),
                        `class_${classReport.class_info.class_code}`
                      )
                    }
                  >
                    <Download size={16} />
                    Export
                  </button>
                </div>
                {classReport.records.length === 0 ? (
                  <div className="card-body">
                    <div className="empty-state">
                      <FileText className="empty-state-icon" />
                      <div className="empty-state-title">No attendance records</div>
                      <div className="empty-state-text">
                        Attendance hasn't been marked for this class on this date.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="table-container">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Student ID</th>
                          <th>Status</th>
                          <th>Arrival Time</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {classReport.records.map((record) => (
                          <tr key={record.id}>
                            <td>
                              <div className="flex items-center gap-3">
                                <div className="avatar avatar-sm">
                                  {record.student?.first_name[0] || '?'}
                                  {record.student?.last_name[0] || '?'}
                                </div>
                                <span style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                  {record.student
                                    ? `${record.student.first_name} ${record.student.last_name}`
                                    : 'Unknown'}
                                </span>
                              </div>
                            </td>
                            <td>{record.student?.student_id || '-'}</td>
                            <td>
                              <span className={`badge ${getStatusBadgeClass(record.status)}`}>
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
            </>
          ) : (
            <div className="card">
              <div className="card-body">
                <div className="empty-state">
                  <BookOpen className="empty-state-icon" />
                  <div className="empty-state-title">Select a class</div>
                  <div className="empty-state-text">
                    Choose a class from the dropdown to view its attendance report.
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* At-Risk Students */}
      {activeTab === 'at-risk' && (
        <>
          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
            </div>
          ) : atRiskReport ? (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  Students Below {atRiskReport.threshold}% Attendance
                </h3>
                {atRiskReport.students.length > 0 && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      exportToCSV(
                        atRiskReport.students.map((s) => ({
                          name: `${s.student.first_name} ${s.student.last_name}`,
                          student_id: s.student.student_id,
                          grade: s.student.grade || '',
                          total_classes: s.summary.total_classes,
                          present: s.summary.present,
                          absent: s.summary.absent,
                          late: s.summary.late,
                          attendance_rate: `${s.summary.attendance_rate}%`,
                        })),
                        'at_risk_students'
                      )
                    }
                  >
                    <Download size={16} />
                    Export
                  </button>
                )}
              </div>
              {atRiskReport.students.length === 0 ? (
                <div className="card-body">
                  <div className="empty-state">
                    <TrendingUp className="empty-state-icon" />
                    <div className="empty-state-title">All students on track!</div>
                    <div className="empty-state-text">
                      No students are currently below the {atRiskReport.threshold}% attendance
                      threshold.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Grade</th>
                        <th>Total Classes</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Late</th>
                        <th>Attendance Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {atRiskReport.students.map((item) => (
                        <tr key={item.student.id}>
                          <td>
                            <div className="flex items-center gap-3">
                              <div className="avatar avatar-sm">
                                {item.student.first_name[0]}
                                {item.student.last_name[0]}
                              </div>
                              <div>
                                <div style={{ fontWeight: 'var(--font-weight-medium)' }}>
                                  {item.student.first_name} {item.student.last_name}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {item.student.student_id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>{item.student.grade || '-'}</td>
                          <td>{item.summary.total_classes}</td>
                          <td style={{ color: 'var(--color-success-600)' }}>
                            {item.summary.present}
                          </td>
                          <td style={{ color: 'var(--color-error-600)' }}>
                            {item.summary.absent}
                          </td>
                          <td style={{ color: 'var(--color-warning-600)' }}>
                            {item.summary.late}
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <div
                                className="progress-bar"
                                style={{ width: '60px', height: '6px' }}
                              >
                                <div
                                  className="progress-fill error"
                                  style={{ width: `${item.summary.attendance_rate}%` }}
                                ></div>
                              </div>
                              <span
                                style={{
                                  fontWeight: 'var(--font-weight-bold)',
                                  color: 'var(--color-error-600)',
                                }}
                              >
                                {item.summary.attendance_rate}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
