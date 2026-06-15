import React, { useState, useEffect } from 'react';
import { get_attendance_summary, export_attendance_summary, list_classes, list_students, get_student_attendance_report } from '../api-client';
import type { AttendanceSummaryReport, Class, Student, StudentAttendanceReport, GroupBy } from '../types';
import { GROUP_BY_OPTIONS } from '../types';
const AttendanceSummaryPage: React.FC = () => {
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [report, setReport] = useState<AttendanceSummaryReport | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceReport | null>(null);
  const [filters, setFilters] = useState({
    class_id: '',
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0],
    group_by: 'day' as GroupBy
  });
  const [selectedStudent, setSelectedStudent] = useState('');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadInitialData();
  }, []);
  useEffect(() => {
    if (filters.date_from && filters.date_to) {
      loadReport();
    }
  }, [filters]);
  useEffect(() => {
    if (selectedStudent) {
      loadStudentReport();
    } else {
      setStudentReport(null);
    }
  }, [selectedStudent]);
  const loadInitialData = async () => {
    try {
      const [classRes, studentRes] = await Promise.all([
        list_classes({ page_size: 100 }),
        list_students({ page_size: 100 })
      ]);
      setClasses(classRes.items);
      setStudents(studentRes.items);
    } catch (e) { console.error(e); }
  };
  const loadReport = async () => {
    setLoading(true);
    try {
      const data = await get_attendance_summary({
        class_id: filters.class_id || undefined,
        date_from: filters.date_from,
        date_to: filters.date_to,
        group_by: filters.group_by
      });
      setReport(data);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadStudentReport = async () => {
    try {
      const data = await get_student_attendance_report(selectedStudent, {
        date_from: filters.date_from,
        date_to: filters.date_to
      });
      setStudentReport(data);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await export_attendance_summary({
        class_id: filters.class_id || undefined,
        date_from: filters.date_from,
        date_to: filters.date_to
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'attendance-summary.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setExporting(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Reports</h1>
          <p className="page-subtitle">Analyze attendance patterns and trends</p>
        </div>
        <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
          {exporting ? <span className="loading-spinner" /> : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export CSV
            </>
          )}
        </button>
      </div>
      <div className="filters-bar">
        <div className="input-group">
          <label className="input-label">Class</label>
          <select className="input" value={filters.class_id} onChange={(e) => setFilters({ ...filters, class_id: e.target.value })}>
            <option value="">All Classes</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label">From Date</label>
          <input type="date" className="input" value={filters.date_from} onChange={(e) => setFilters({ ...filters, date_from: e.target.value })} />
        </div>
        <div className="input-group">
          <label className="input-label">To Date</label>
          <input type="date" className="input" value={filters.date_to} onChange={(e) => setFilters({ ...filters, date_to: e.target.value })} />
        </div>
        <div className="input-group">
          <label className="input-label">Group By</label>
          <select className="input" value={filters.group_by} onChange={(e) => setFilters({ ...filters, group_by: e.target.value as GroupBy })}>
            {GROUP_BY_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label">Individual Student</label>
          <select className="input" value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}>
            <option value="">Select student...</option>
            {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
          </select>
        </div>
      </div>
      {selectedStudent && studentReport ? (
        <div className="detail-grid">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '20px' }}>
              {studentReport.student.first_name} {studentReport.student.last_name}
            </h3>
            <div className="detail-row">
              <span className="detail-label">Student ID</span>
              <span className="detail-value">{studentReport.student.student_number}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Grade Level</span>
              <span className="detail-value">{studentReport.student.grade_level}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Class</span>
              <span className="detail-value">{studentReport.student.class_name || '—'}</span>
            </div>
          </div>
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '20px' }}>Attendance Summary</h3>
            <div className="detail-row">
              <span className="detail-label">Total School Days</span>
              <span className="detail-value">{studentReport.total_school_days}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Days Present</span>
              <span className="detail-value" style={{ color: 'var(--color-success)' }}>{studentReport.days_present}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Days Absent</span>
              <span className="detail-value" style={{ color: 'var(--color-error)' }}>{studentReport.days_absent}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Days Late</span>
              <span className="detail-value" style={{ color: 'var(--color-warning)' }}>{studentReport.days_late}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Days Excused</span>
              <span className="detail-value">{studentReport.days_excused}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Attendance Rate</span>
              <span className="detail-value" style={{ color: studentReport.attendance_rate >= 90 ? 'var(--color-success)' : 'var(--color-warning)' }}>
                {studentReport.attendance_rate.toFixed(1)}%
              </span>
            </div>
          </div>
          {studentReport.recent_absences.length > 0 && (
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <h3 className="card-title" style={{ marginBottom: '20px' }}>Recent Absences</h3>
              <table className="table">
                <thead>
                  <tr><th>Date</th><th>Status</th><th>Class</th><th>Notes</th></tr>
                </thead>
                <tbody>
                  {studentReport.recent_absences.map(a => (
                    <tr key={a.id}>
                      <td>{a.attendance_date}</td>
                      <td><span className={`pill ${a.status}`}>{a.status}</span></td>
                      <td>{a.class_name}</td>
                      <td>{a.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : loading ? (
        <div className="loading-container"><span className="loading-spinner" style={{ width: '40px', height: '40px' }} /></div>
      ) : report ? (
        <div>
          <div className="stats-grid" style={{ marginBottom: '24px' }}>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-icon primary">📅</div>
              <div className="stat-value">{report.total_school_days}</div>
              <div className="stat-label">School Days</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-icon success">📊</div>
              <div className="stat-value">{report.overall_attendance_rate.toFixed(1)}%</div>
              <div className="stat-label">Overall Rate</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-icon success">✓</div>
              <div className="stat-value">{report.summary_by_status.present}</div>
              <div className="stat-label">Present</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-icon error">✗</div>
              <div className="stat-value">{report.summary_by_status.absent}</div>
              <div className="stat-label">Absent</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-icon warning">⏱</div>
              <div className="stat-value">{report.summary_by_status.late}</div>
              <div className="stat-label">Late</div>
            </div>
            <div className="stat-card" style={{ cursor: 'default' }}>
              <div className="stat-icon info">📝</div>
              <div className="stat-value">{report.summary_by_status.excused}</div>
              <div className="stat-label">Excused</div>
            </div>
          </div>
          {report.data.length > 0 && (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: '20px' }}>Attendance by {filters.group_by}</h3>
              <div className="chart-container" style={{ height: '250px' }}>
                {report.data.slice(0, 14).map((item, i) => {
                  const height = Math.max(20, (item.attendance_rate / 100) * 180);
                  return (
                    <div key={i} className="chart-bar-wrapper">
                      <div className="chart-value">{item.attendance_rate.toFixed(0)}%</div>
                      <div className="chart-bar" style={{ height: `${height}px` }} />
                      <div className="chart-label">{item.period.substring(5)}</div>
                    </div>
                  );
                })}
              </div>
              <div className="table-container" style={{ marginTop: '24px' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>Total</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                      <th>Excused</th>
                      <th>Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.data.map((item, i) => (
                      <tr key={i}>
                        <td>{item.period}</td>
                        <td>{item.total_records}</td>
                        <td style={{ color: 'var(--color-success)' }}>{item.present}</td>
                        <td style={{ color: 'var(--color-error)' }}>{item.absent}</td>
                        <td style={{ color: 'var(--color-warning)' }}>{item.late}</td>
                        <td>{item.excused}</td>
                        <td><strong>{item.attendance_rate.toFixed(1)}%</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-title">No report data</div>
            <p>Select a date range to generate a report</p>
          </div>
        </div>
      )}
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
};
export default AttendanceSummaryPage;