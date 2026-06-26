import { useState, useEffect } from 'react';
import { get_attendance_summary_report, get_students, get_classes } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { AttendanceSummaryReport, AttendanceSummaryParams, StudentResponse, ClassResponse, StudentSummary } from '../types';
export default function ReportsPage() {
  const [students, setStudents] = useState<StudentResponse[]>([]);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [report, setReport] = useState<AttendanceSummaryReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [params, setParams] = useState<AttendanceSummaryParams>({ date_from: '', date_to: '' });
  const [toast, setToast] = useState<string | null>(null);
  const loadDropdowns = async () => {
    try {
      const [studentsRes, classesRes] = await Promise.all([get_students({ page_size: 100 }), get_classes({ page_size: 100 })]);
      setStudents(studentsRes.items);
      setClasses(classesRes.items);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { loadDropdowns(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleGenerate = async () => {
    if (!params.date_from || !params.date_to) {
      setToast('Please select both dates');
      return;
    }
    setLoading(true);
    try {
      const data = await get_attendance_summary_report({ ...params, format: 'json' }) as AttendanceSummaryReport;
      setReport(data);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleExportCsv = async () => {
    if (!params.date_from || !params.date_to) {
      setToast('Please select both dates');
      return;
    }
    try {
      const csv = await get_attendance_summary_report({ ...params, format: 'csv' }) as string;
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-report-${params.date_from}-${params.date_to}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (e) { setToast((e as Error).message); }
  };
  const summaryColumns: Column<StudentSummary>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'present_days', header: 'Present' },
    { key: 'absent_days', header: 'Absent' },
    { key: 'late_days', header: 'Late' },
    { key: 'excused_days', header: 'Excused' },
    { key: 'attendance_rate', header: 'Rate', render: v => `${(v as number).toFixed(1)}%` }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
      </div>
      <div className="card" style={{ padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 className="section-title">Attendance Summary Report</h2>
        <div className="filters" style={{ boxShadow: 'none', padding: 0 }}>
          <div className="filter-group">
            <label className="filter-label">Class (Optional)</label>
            <select className="filter-select" value={params.class_id || ''} onChange={e => setParams(p => ({ ...p, class_id: e.target.value || undefined }))}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Student (Optional)</label>
            <select className="filter-select" value={params.student_id || ''} onChange={e => setParams(p => ({ ...p, student_id: e.target.value || undefined }))}>
              <option value="">All Students</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">From Date *</label>
            <input type="date" className="filter-input" value={params.date_from} onChange={e => setParams(p => ({ ...p, date_from: e.target.value }))} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To Date *</label>
            <input type="date" className="filter-input" value={params.date_to} onChange={e => setParams(p => ({ ...p, date_to: e.target.value }))} />
          </div>
          <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>{loading ? 'Loading...' : 'Generate Report'}</button>
          </div>
          <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
            <button className="btn btn-secondary" onClick={handleExportCsv}>Export CSV</button>
          </div>
        </div>
      </div>
      {report && (
        <div className="report-results">
          <div className="report-summary">
            <div className="report-stat">
              <div className="report-stat-value">{report.total_records}</div>
              <div className="report-stat-label">Total Records</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value">{report.overall_attendance_rate.toFixed(1)}%</div>
              <div className="report-stat-label">Overall Rate</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--success)' }}>{report.status_breakdown.present}</div>
              <div className="report-stat-label">Present</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--danger)' }}>{report.status_breakdown.absent}</div>
              <div className="report-stat-label">Absent</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--warning)' }}>{report.status_breakdown.late}</div>
              <div className="report-stat-label">Late</div>
            </div>
            <div className="report-stat">
              <div className="report-stat-value" style={{ color: 'var(--info)' }}>{report.status_breakdown.excused}</div>
              <div className="report-stat-label">Excused</div>
            </div>
          </div>
          <h2 className="section-title">Student Summaries</h2>
          <div className="table-container">
            <DataTable<StudentSummary> data={report.student_summaries} columns={summaryColumns} emptyMessage="No data for selected period" />
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}