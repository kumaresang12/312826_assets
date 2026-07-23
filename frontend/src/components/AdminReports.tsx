import { useState, useEffect } from 'react';
import { Download, Search, AlertTriangle, Filter } from 'lucide-react';
import { getAttendanceReport, exportAttendanceReport, getAllClasses, getAllStudents, getGradeLevels } from '../api-client';
import type { AttendanceRecordResponse, Class, Student, AttendanceStatus, AttendanceReportFilters } from '../types';

const STATUS_OPTIONS: { value: AttendanceStatus | ''; label: string }[] = [
  { value: '', label: 'All Statuses' },
  { value: 'PRESENT', label: 'Present' },
  { value: 'ABSENT', label: 'Absent' },
  { value: 'LATE', label: 'Late' },
  { value: 'EXCUSED', label: 'Excused' },
];

export default function AdminReports() {
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [gradeLevels, setGradeLevels] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState<AttendanceReportFilters>({
    start_date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    class_id: '',
    grade_level: '',
    student_id: '',
    status: undefined,
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      const [classesData, studentsData, gradeLevelsData] = await Promise.all([
        getAllClasses(),
        getAllStudents(),
        getGradeLevels(),
      ]);
      setClasses(classesData);
      setStudents(studentsData);
      setGradeLevels(gradeLevelsData);
      await loadRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
      setLoading(false);
    }
  };

  const loadRecords = async () => {
    setLoading(true);
    setError('');
    try {
      const cleanFilters: AttendanceReportFilters = {
        ...filters,
        class_id: filters.class_id || undefined,
        grade_level: filters.grade_level || undefined,
        student_id: filters.student_id || undefined,
        status: filters.status || undefined,
      };
      const data = await getAttendanceReport(cleanFilters);
      setRecords(data);
      setCurrentPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance records');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const cleanFilters: AttendanceReportFilters = {
        ...filters,
        class_id: filters.class_id || undefined,
        grade_level: filters.grade_level || undefined,
        student_id: filters.student_id || undefined,
        status: filters.status || undefined,
      };
      const blob = await exportAttendanceReport(cleanFilters);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  const getStatusBadgeClass = (status: AttendanceStatus) => {
    switch (status) {
      case 'PRESENT':
        return 'badge-present';
      case 'ABSENT':
        return 'badge-absent';
      case 'LATE':
        return 'badge-late';
      case 'EXCUSED':
        return 'badge-excused';
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(records.length / pageSize);
  const paginatedRecords = records.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Reports</h1>
        <p className="page-subtitle">View and export attendance records</p>
      </div>

      <div className="page-content">
        {error && (
          <div className="alert alert-error">
            <AlertTriangle size={20} />
            {error}
          </div>
        )}

        {/* Filters */}
        <div className="filters-bar">
          <div className="filter-group">
            <label className="filter-label">Start Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.start_date || ''}
              onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">End Date</label>
            <input
              type="date"
              className="form-input"
              value={filters.end_date || ''}
              onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
            />
          </div>

          <div className="filter-group">
            <label className="filter-label">Class</label>
            <select
              className="form-select"
              value={filters.class_id || ''}
              onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}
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
            <label className="filter-label">Grade Level</label>
            <select
              className="form-select"
              value={filters.grade_level || ''}
              onChange={(e) => setFilters({ ...filters, grade_level: e.target.value })}
            >
              <option value="">All Grades</option>
              {gradeLevels.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Student</label>
            <select
              className="form-select"
              value={filters.student_id || ''}
              onChange={(e) => setFilters({ ...filters, student_id: e.target.value })}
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
            <label className="filter-label">Status</label>
            <select
              className="form-select"
              value={filters.status || ''}
              onChange={(e) => setFilters({ ...filters, status: e.target.value as AttendanceStatus || undefined })}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-actions">
            <button className="btn btn-primary" onClick={loadRecords} disabled={loading}>
              <Search size={16} />
              Search
            </button>
            <button className="btn btn-secondary" onClick={handleExport} disabled={exporting || records.length === 0}>
              <Download size={16} />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>

        {/* Results Table */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Results ({records.length} records)</h2>
          </div>
          {loading ? (
            <div className="card-body">
              <div className="loading">
                <div className="spinner"></div>
              </div>
            </div>
          ) : records.length === 0 ? (
            <div className="card-body">
              <div className="empty-state">
                <Filter size={48} className="empty-state-icon" />
                <h3 className="empty-state-title">No Records Found</h3>
                <p className="empty-state-text">
                  Try adjusting your filters to find attendance records.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Student</th>
                      <th>Class</th>
                      <th>Status</th>
                      <th>Reason</th>
                      <th>Marked By</th>
                      <th>Marked At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedRecords.map((record) => (
                      <tr key={record.id}>
                        <td>{new Date(record.date).toLocaleDateString()}</td>
                        <td style={{ fontWeight: 'var(--font-weight-medium)' }}>
                          {record.student_name}
                        </td>
                        <td>{record.class_name}</td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(record.status)}`}>
                            {record.status}
                          </span>
                        </td>
                        <td>
                          {record.reason_code ? (
                            <span style={{ fontSize: 'var(--font-size-sm)' }}>
                              {record.reason_code.replace(/_/g, ' ')}
                              {record.reason_notes && (
                                <span style={{ color: 'var(--text-secondary)' }}>
                                  {' - '}{record.reason_notes}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>-</span>
                          )}
                        </td>
                        <td>{record.marked_by_name}</td>
                        <td style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)' }}>
                          {new Date(record.marked_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>
                  <span className="pagination-info">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="pagination-btn"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
