import React, { useState, useEffect } from 'react';
import { get_student_attendance_report, get_class_roster } from '../api-client';
import type { StudentAttendanceReportResponse, StudentAttendanceReportParams, StudentResponse } from '../types';

export default function StudentAttendancePage() {
  const [report, setReport] = useState<StudentAttendanceReportResponse | null>(null);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<StudentAttendanceReportParams>({
    student_id: '',
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0]
  });

  const loadReport = async (params: StudentAttendanceReportParams) => {
    if (!params.student_id) return;
    try {
      setLoading(true);
      const data = await get_student_attendance_report(params);
      setReport(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async () => {
    try {
      const responses = await Promise.all([
        get_class_roster('dummy-class-1'),
        get_class_roster('dummy-class-2')
      ].map(async (promise) => {
        try {
          const response = await promise;
          return response.items;
        } catch {
          return [];
        }
      }));
      
      const allStudents = responses.flat();
      const uniqueStudents = allStudents.filter((student, index, self) =>
        index === self.findIndex(s => s.id === student.id)
      );
      setStudents(uniqueStudents);
    } catch (err) {
      console.error('Failed to load students:', err);
    }
  };

  useEffect(() => {
    if (filters.student_id && filters.date_from && filters.date_to) {
      loadReport(filters);
    }
  }, [filters]);

  useEffect(() => {
    loadStudents();
  }, []);

  const handleSearch = () => {
    if (filters.student_id && filters.date_from && filters.date_to) {
      loadReport(filters);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Attendance Report</h1>
        <p className="page-subtitle">Detailed attendance history for individual students</p>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h3>Search Parameters</h3>
        </div>
        <div className="card-content">
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group">
              <label className="form-label">Student</label>
              <select
                className="form-select"
                value={filters.student_id}
                onChange={(e) => setFilters({ ...filters, student_id: e.target.value })}
              >
                <option value="">Select a student</option>
                {students.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.first_name} {student.last_name} ({student.student_number})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from}
                onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to}
                onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
              />
            </div>
            <button
              className="btn btn-primary"
              onClick={handleSearch}
              disabled={loading || !filters.student_id}
            >
              {loading ? 'Loading...' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast toast-error">
          Error: {error}
        </div>
      )}

      {report && (
        <>
          <div className="card" style={{ marginBottom: '2rem' }}>
            <div className="card-header">
              <h3>Student Information</h3>
            </div>
            <div className="card-content">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2rem' }}>
                <div>
                  <h4>{report.student.first_name} {report.student.last_name}</h4>
                  <p>Student #: {report.student.student_number}</p>
                  <p>Grade: {report.student.grade} - {report.student.section}</p>
                  <p>Status: <span className={`pill pill-${report.student.status}`}>{report.student.status}</span></p>
                </div>
                <div>
                  <p><strong>Report Period:</strong></p>
                  <p>{new Date(report.date_range.from).toLocaleDateString()} - {new Date(report.date_range.to).toLocaleDateString()}</p>
                  <p><strong>Attendance Rate:</strong></p>
                  <p style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                    {report.attendance_rate.toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p><strong>Total Days:</strong> {report.total_days}</p>
                  <p style={{ color: 'var(--success-color)' }}><strong>Present:</strong> {report.present_days}</p>
                  <p style={{ color: 'var(--error-color)' }}><strong>Absent:</strong> {report.absent_days}</p>
                  <p style={{ color: 'var(--warning-color)' }}><strong>Tardy:</strong> {report.tardy_days}</p>
                  <p style={{ color: 'var(--primary-color)' }}><strong>Excused:</strong> {report.excused_days}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Attendance History</h3>
              <button className="btn btn-secondary">
                Export CSV
              </button>
            </div>
            <div className="card-content">
              <div style={{ display: 'grid', gap: '0.5rem' }}>
                {report.records.length === 0 ? (
                  <div className="empty-state">No attendance records found for this period</div>
                ) : (
                  <div className="card">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.records.map((record, index) => (
                          <tr key={index}>
                            <td>{new Date(record.date).toLocaleDateString()}</td>
                            <td>
                              <span className={`pill pill-${record.status}`}>
                                {record.status}
                              </span>
                            </td>
                            <td>{record.notes || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {!report && !loading && (
        <div className="empty-state">
          Select a student and date range to generate a report
        </div>
      )}
    </div>
  );
}