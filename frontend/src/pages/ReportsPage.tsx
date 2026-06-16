import { BASE } from '../api-client';
import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { generate_attendance_report, list_courses, list_students } from '../api-client';
import type { AttendanceReportResponse, AttendanceResponse, ReportParams, CourseResponse, StudentResponse } from '../types';
function ReportsPage() {
  const [report, setReport] = useState<AttendanceReportResponse | null>(null);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<ReportParams>({
    course_id: '',
    student_id: '',
    start_date: '',
    end_date: '',
    format: 'json'
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [c, s] = await Promise.all([list_courses({ page_size: 100 }), list_students({ page_size: 100 })]);
        setCourses(c.items);
        setStudents(s.items);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.start_date || !form.end_date) return;
    setLoading(true);
    try {
      const params: ReportParams = {
        start_date: form.start_date,
        end_date: form.end_date,
        format: form.format
      };
      if (form.course_id) params.course_id = form.course_id;
      if (form.student_id) params.student_id = form.student_id;
      if (form.format === 'csv') {
        const q = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
        const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
        window.open(`${BASE}/api/v1/reports/attendance?${q}`, '_blank');
      } else {
        const res = await generate_attendance_report(params);
        setReport(res);
      }
      setToast({ message: 'Report generated successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'attendance_date', header: 'Date' },
    { key: 'student_number', header: 'Student ID' },
    { key: 'student_name', header: 'Student' },
    { key: 'course_code', header: 'Course' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${v}`}>{v}</span> },
    { key: 'notes', header: 'Notes', render: v => v || '-' }
  ];
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate attendance reports</p>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <h3 className="card-title">Report Parameters</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label">Start Date <span className="required">*</span></label>
                <input type="date" className="form-input" required value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">End Date <span className="required">*</span></label>
                <input type="date" className="form-input" required value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Course (Optional)</label>
                <select className="form-select" value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value })}>
                  <option value="">All Courses</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Student (Optional)</label>
                <select className="form-select" value={form.student_id} onChange={e => setForm({ ...form, student_id: e.target.value })}>
                  <option value="">All Students</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.student_number} - {s.first_name} {s.last_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Format</label>
                <select className="form-select" value={form.format} onChange={e => setForm({ ...form, format: e.target.value as 'json' | 'csv' })}>
                  <option value="json">JSON (View in page)</option>
                  <option value="csv">CSV (Download)</option>
                </select>
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Generating...' : 'Generate Report'}</button>
              </div>
            </div>
          </form>
        </div>
      </div>
      {report && (
        <>
          <div className="report-summary">
            <div className="report-stat">
              <div className="report-stat-value">{report.summary.total_records}</div>
              <div className="report-stat-label">Total Records</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value">{report.summary.overall_attendance_rate.toFixed(1)}%</div>
              <div className="report-stat-label">Attendance Rate</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--success)' }}>{report.summary.by_status.present}</div>
              <div className="report-stat-label">Present</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--danger)' }}>{report.summary.by_status.absent}</div>
              <div className="report-stat-label">Absent</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--warning)' }}>{report.summary.by_status.late}</div>
              <div className="report-stat-label">Late</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--info)' }}>{report.summary.by_status.excused}</div>
              <div className="report-stat-label">Excused</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--purple)' }}>{report.summary.by_status.sick}</div>
              <div className="report-stat-label">Sick</div>
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Attendance Records ({report.report_period.start_date} to {report.report_period.end_date})</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <DataTable data={report.records} columns={columns} emptyMessage="No records in report" />
            </div>
          </div>
        </>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}
export default ReportsPage;