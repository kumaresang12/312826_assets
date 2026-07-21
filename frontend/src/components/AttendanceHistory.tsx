import { useEffect, useState } from 'react';
import {
  Search,
  Calendar,
  Download,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  X,
  FileText,
  BarChart3,
} from 'lucide-react';
import {
  getAttendance,
  getStudents,
  getClasses,
  getClassReport,
  getStudentReport,
} from '../api-client';
import type {
  AttendanceRecord,
  Student,
  ClassModel,
  AttendanceStatus,
  ClassAttendanceReport,
  StudentAttendanceReport,
} from '../types';

const PAGE_SIZE = 15;

type ViewMode = 'records' | 'class-report' | 'student-report';

export default function AttendanceHistory() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<ClassModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [dateFrom, setDateFrom] = useState(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<AttendanceStatus | ''>('');
  const [classFilter, setClassFilter] = useState('');
  const [studentFilter, setStudentFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // View mode
  const [viewMode, setViewMode] = useState<ViewMode>('records');
  const [classReport, setClassReport] = useState<ClassAttendanceReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (viewMode === 'records') {
      fetchRecords();
    }
  }, [dateFrom, dateTo, statusFilter, classFilter, studentFilter, viewMode]);

  async function fetchInitialData() {
    try {
      setLoading(true);
      const [studentsData, classesData] = await Promise.all([
        getStudents(),
        getClasses(),
      ]);
      setStudents(studentsData);
      setClasses(classesData);
      await fetchRecords();
    } catch (err) {
      setError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchRecords() {
    try {
      const data = await getAttendance({
        date_from: dateFrom,
        date_to: dateTo,
        status: statusFilter || undefined,
        class_id: classFilter || undefined,
        student_id: studentFilter || undefined,
      });
      setRecords(data);
      setCurrentPage(1);
    } catch (err) {
      setError('Failed to load attendance records');
      console.error(err);
    }
  }

  async function loadClassReport() {
    if (!classFilter) {
      setError('Please select a class first');
      return;
    }
    try {
      setLoadingReport(true);
      const report = await getClassReport(classFilter, dateFrom, dateTo);
      setClassReport(report);
      setViewMode('class-report');
    } catch (err) {
      setError('Failed to load class report');
      console.error(err);
    } finally {
      setLoadingReport(false);
    }
  }

  async function loadStudentReport() {
    if (!studentFilter) {
      setError('Please select a student first');
      return;
    }
    try {
      setLoadingReport(true);
      const report = await getStudentReport(studentFilter, dateFrom, dateTo);
      setStudentReport(report);
      setViewMode('student-report');
    } catch (err) {
      setError('Failed to load student report');
      console.error(err);
    } finally {
      setLoadingReport(false);
    }
  }

  function getStudentName(studentId: string): string {
    const student = students.find((s) => s.id === studentId);
    return student ? `${student.first_name} ${student.last_name}` : 'Unknown';
  }

  function getClassName(classId: string): string {
    const cls = classes.find((c) => c.id === classId);
    return cls ? cls.name : 'Unknown';
  }

  function exportToCSV() {
    const headers = ['Date', 'Student', 'Class', 'Status', 'Arrival Time', 'Notes'];
    const rows = filteredRecords.map((r) => [
      r.date,
      getStudentName(r.student_id),
      getClassName(r.class_id),
      r.status,
      r.arrival_time || '',
      r.notes || '',
    ]);

    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${dateFrom}_to_${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Filter records by search
  const filteredRecords = records.filter((r) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const studentName = getStudentName(r.student_id).toLowerCase();
    const className = getClassName(r.class_id).toLowerCase();
    return studentName.includes(query) || className.includes(query);
  });

  const totalPages = Math.ceil(filteredRecords.length / PAGE_SIZE);
  const paginatedRecords = filteredRecords.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Calculate summary
  const summary = {
    total: filteredRecords.length,
    present: filteredRecords.filter((r) => r.status === 'PRESENT').length,
    absent: filteredRecords.filter((r) => r.status === 'ABSENT').length,
    late: filteredRecords.filter((r) => r.status === 'LATE').length,
    excused: filteredRecords.filter((r) => r.status === 'EXCUSED').length,
  };

  const attendanceRate =
    summary.total > 0
      ? (((summary.present + summary.late) / summary.total) * 100).toFixed(1)
      : '0.0';

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-skeleton" style={{ height: '48px', marginBottom: '24px' }} />
        <div className="loading-skeleton" style={{ height: '400px' }} />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Attendance History</h1>
        <p className="page-subtitle">View and analyze attendance records</p>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 'var(--spacing-4)' }}>
            <AlertTriangle className="alert-icon" />
            <div className="alert-content">
              <div className="alert-description">{error}</div>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setError(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="tabs">
          <div className="tabs-list">
            <button
              className={`tab-btn ${viewMode === 'records' ? 'active' : ''}`}
              onClick={() => setViewMode('records')}
            >
              <FileText size={16} style={{ marginRight: '8px' }} />
              All Records
            </button>
            <button
              className={`tab-btn ${viewMode === 'class-report' ? 'active' : ''}`}
              onClick={() => {
                if (classFilter) {
                  loadClassReport();
                } else {
                  setError('Please select a class first');
                }
              }}
              disabled={loadingReport}
            >
              <BarChart3 size={16} style={{ marginRight: '8px' }} />
              Class Report
            </button>
            <button
              className={`tab-btn ${viewMode === 'student-report' ? 'active' : ''}`}
              onClick={() => {
                if (studentFilter) {
                  loadStudentReport();
                } else {
                  setError('Please select a student first');
                }
              }}
              disabled={loadingReport}
            >
              <BarChart3 size={16} style={{ marginRight: '8px' }} />
              Student Report
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="toolbar">
          <div className="toolbar-left" style={{ flexWrap: 'wrap' }}>
            <div className="filter-group">
              <label className="filter-label">From:</label>
              <input
                type="date"
                className="form-input"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                style={{ width: '150px' }}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">To:</label>
              <input
                type="date"
                className="form-input"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                style={{ width: '150px' }}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Class:</label>
              <select
                className="form-select"
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                style={{ width: '180px' }}
              >
                <option value="">All Classes</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Student:</label>
              <select
                className="form-select"
                value={studentFilter}
                onChange={(e) => setStudentFilter(e.target.value)}
                style={{ width: '180px' }}
              >
                <option value="">All Students</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.first_name} {student.last_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status:</label>
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AttendanceStatus | '')}
                style={{ width: '130px' }}
              >
                <option value="">All</option>
                <option value="PRESENT">Present</option>
                <option value="ABSENT">Absent</option>
                <option value="LATE">Late</option>
                <option value="EXCUSED">Excused</option>
              </select>
            </div>
          </div>

          <div className="toolbar-right">
            {viewMode === 'records' && (
              <button className="btn btn-secondary" onClick={exportToCSV}>
                <Download size={18} />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {viewMode === 'records' && (
          <>
            {/* Summary Cards */}
            <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Total Records</div>
                  <div className="stat-value">{summary.total}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Present</div>
                  <div className="stat-value" style={{ color: 'var(--color-success-600)' }}>
                    {summary.present}
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Absent</div>
                  <div className="stat-value" style={{ color: 'var(--color-error-600)' }}>
                    {summary.absent}
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-content">
                  <div className="stat-label">Attendance Rate</div>
                  <div className="stat-value">{attendanceRate}%</div>
                </div>
              </div>
            </div>

            {/* Search */}
            <div className="search-input-wrapper" style={{ marginBottom: 'var(--spacing-4)' }}>
              <Search />
              <input
                type="text"
                className="form-input search-input"
                placeholder="Search by student or class name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ maxWidth: '400px' }}
              />
            </div>

            {/* Records Table */}
            <div className="card">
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
                    {paginatedRecords.length === 0 ? (
                      <tr>
                        <td colSpan={6}>
                          <div className="empty-state">
                            <Calendar className="empty-state-icon" />
                            <h3 className="empty-state-title">No attendance records</h3>
                            <p className="empty-state-description">
                              No records found for the selected filters
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginatedRecords.map((record) => (
                        <tr key={record.id}>
                          <td className="font-medium">
                            {new Date(record.date).toLocaleDateString()}
                          </td>
                          <td>{getStudentName(record.student_id)}</td>
                          <td className="text-secondary">{getClassName(record.class_id)}</td>
                          <td>
                            <span className={`badge badge-${record.status.toLowerCase()}`}>
                              {record.status}
                            </span>
                          </td>
                          <td className="text-secondary">{record.arrival_time || '—'}</td>
                          <td className="text-secondary truncate" style={{ maxWidth: '200px' }}>
                            {record.notes || '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <div className="pagination-info">
                    Showing {(currentPage - 1) * PAGE_SIZE + 1} to{' '}
                    {Math.min(currentPage * PAGE_SIZE, filteredRecords.length)} of{' '}
                    {filteredRecords.length} records
                  </div>
                  <div className="pagination-buttons">
                    <button
                      className="pagination-btn"
                      onClick={() => setCurrentPage((p) => p - 1)}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let page: number;
                      if (totalPages <= 5) {
                        page = i + 1;
                      } else if (currentPage <= 3) {
                        page = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        page = totalPages - 4 + i;
                      } else {
                        page = currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={page}
                          className={`pagination-btn ${currentPage === page ? 'active' : ''}`}
                          onClick={() => setCurrentPage(page)}
                        >
                          {page}
                        </button>
                      );
                    })}
                    <button
                      className="pagination-btn"
                      onClick={() => setCurrentPage((p) => p + 1)}
                      disabled={currentPage === totalPages}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {viewMode === 'class-report' && classReport && (
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">{classReport.class_info.name}</h3>
                <p className="text-sm text-secondary">
                  {new Date(classReport.start_date).toLocaleDateString()} -{' '}
                  {new Date(classReport.end_date).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="card-body">
              {/* Summary */}
              <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Total Classes</div>
                    <div className="stat-value">{classReport.summary.total_classes}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Present</div>
                    <div className="stat-value" style={{ color: 'var(--color-success-600)' }}>
                      {classReport.summary.present}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Absent</div>
                    <div className="stat-value" style={{ color: 'var(--color-error-600)' }}>
                      {classReport.summary.absent}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Attendance Rate</div>
                    <div className="stat-value">{classReport.summary.attendance_rate}%</div>
                  </div>
                </div>
              </div>

              {/* Daily breakdown */}
              <h4 style={{ marginBottom: 'var(--spacing-4)' }}>Daily Breakdown</h4>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                      <th>Excused</th>
                      <th>Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classReport.daily_reports.map((day) => (
                      <tr key={day.date}>
                        <td className="font-medium">
                          {new Date(day.date).toLocaleDateString()}
                        </td>
                        <td>
                          <span className="badge badge-present">{day.present}</span>
                        </td>
                        <td>
                          <span className="badge badge-absent">{day.absent}</span>
                        </td>
                        <td>
                          <span className="badge badge-late">{day.late}</span>
                        </td>
                        <td>
                          <span className="badge badge-excused">{day.excused}</span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div className="progress-bar" style={{ width: '60px' }}>
                              <div
                                className={`progress-fill ${
                                  day.attendance_rate >= 90
                                    ? 'success'
                                    : day.attendance_rate >= 75
                                    ? 'warning'
                                    : 'error'
                                }`}
                                style={{ width: `${day.attendance_rate}%` }}
                              />
                            </div>
                            <span className="text-sm">{day.attendance_rate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'student-report' && studentReport && (
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  {studentReport.student.first_name} {studentReport.student.last_name}
                </h3>
                <p className="text-sm text-secondary">
                  {studentReport.student.student_id} • Grade {studentReport.student.grade || '—'}
                </p>
              </div>
            </div>
            <div className="card-body">
              {/* Summary */}
              <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Total Classes</div>
                    <div className="stat-value">{studentReport.summary.total_classes}</div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Present</div>
                    <div className="stat-value" style={{ color: 'var(--color-success-600)' }}>
                      {studentReport.summary.present}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Absent</div>
                    <div className="stat-value" style={{ color: 'var(--color-error-600)' }}>
                      {studentReport.summary.absent}
                    </div>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-content">
                    <div className="stat-label">Attendance Rate</div>
                    <div className="stat-value">{studentReport.summary.attendance_rate}%</div>
                  </div>
                </div>
              </div>

              {/* Attendance records */}
              <h4 style={{ marginBottom: 'var(--spacing-4)' }}>Attendance Records</h4>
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
                        <td className="font-medium">
                          {new Date(record.date).toLocaleDateString()}
                        </td>
                        <td>{getClassName(record.class_id)}</td>
                        <td>
                          <span className={`badge badge-${record.status.toLowerCase()}`}>
                            {record.status}
                          </span>
                        </td>
                        <td className="text-secondary">{record.arrival_time || '—'}</td>
                        <td className="text-secondary truncate" style={{ maxWidth: '200px' }}>
                          {record.notes || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
