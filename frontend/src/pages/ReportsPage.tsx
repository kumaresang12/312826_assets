import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { generate_attendance_report, list_students, list_courses } from '../api-client';
import type { AttendanceReport, AttendanceResponse, StudentResponse, CourseResponse, ReportFormat } from '../types';
import { REPORT_FORMAT_OPTIONS } from '../types';
const statusPillClass: Record<string, string> = { present: 'pill-green', absent: 'pill-red', late: 'pill-yellow', excused: 'pill-blue' };
function ReportsPage() {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [courseId, setCourseId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [format, setFormat] = useState<ReportFormat>('json');
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const [studentsRes, coursesRes] = await Promise.all([list_students({ page_size: 100 }), list_courses({ page_size: 100 })]);
        setStudents(studentsRes.items);
        setCourses(coursesRes.items);
      } catch (e) { showToast((e as Error).message, 'error'); }
    };
    load();
  }, []);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleGenerate = async () => {
    if (!dateFrom || !dateTo) {
      showToast('Please select date range', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await generate_attendance_report({
        date_from: dateFrom,
        date_to: dateTo,
        course_id: courseId || undefined,
        student_id: studentId || undefined,
        format
      });
      setReport(res);
      showToast('Report generated', 'success');
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const columns: Column<AttendanceResponse>[] = [
    { key: 'recorded_at', header: 'Date', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'student_name', header: 'Student' },
    { key: 'course_name', header: 'Course' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusPillClass[v as string]}`}>{String(v)}</span> },
    { key: 'method', header: 'Method', render: v => String(v).replace('_', ' ') }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '20px' }}>Generate Attendance Report</h3>
        <div className="filters-bar" style={{ background: 'transparent', border: 'none', padding: 0 }}>
          <div className="form-group">
            <label className="form-label">From Date *</label>
            <input className="form-input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">To Date *</label>
            <input className="form-input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Course</label>
            <select className="form-select" value={courseId} onChange={e => setCourseId(e.target.value)}>
              <option value="">All Courses</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Student</label>
            <select className="form-select" value={studentId} onChange={e => setStudentId(e.target.value)}>
              <option value="">All Students</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Format</label>
            <select className="form-select" value={format} onChange={e => setFormat(e.target.value as ReportFormat)}>
              {REPORT_FORMAT_OPTIONS.map(f => <option key={f} value={f}>{f.toUpperCase()}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ alignSelf: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>
      {report && (
        <>
          <div className="stats-grid">
            <div className="card stat-card">
              <div className="stat-value">{report.summary.total_records}</div>
              <div className="stat-label">Total Records</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value" style={{ color: 'var(--success)' }}>{report.summary.present_count}</div>
              <div className="stat-label">Present</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value" style={{ color: 'var(--danger)' }}>{report.summary.absent_count}</div>
              <div className="stat-label">Absent</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value" style={{ color: 'var(--warning)' }}>{report.summary.late_count}</div>
              <div className="stat-label">Late</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value" style={{ color: 'var(--info)' }}>{report.summary.excused_count}</div>
              <div className="stat-label">Excused</div>
            </div>
            <div className="card stat-card">
              <div className="stat-value">{(report.summary.overall_attendance_rate * 100).toFixed(1)}%</div>
              <div className="stat-label">Attendance Rate</div>
            </div>
          </div>
          <div className="card" style={{ marginBottom: '24px' }}>
            <p style={{ color: 'var(--text-secondary)' }}>Report Period: {report.report_period.from} to {report.report_period.to}</p>
          </div>
          <DataTable data={report.records} columns={columns} keyExtractor={r => r.id} emptyMessage="No records in this period" />
        </>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
export default ReportsPage;