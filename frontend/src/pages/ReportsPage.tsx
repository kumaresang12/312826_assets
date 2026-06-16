import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_enrollment_report, get_attendance_report, list_classes } from '../api-client';
import type { EnrollmentReport, AttendanceReport, Class } from '../types';
export default function ReportsPage() {
  const navigate = useNavigate();
  const [reportType, setReportType] = useState<'enrollment' | 'attendance'>('enrollment');
  const [classes, setClasses] = useState<Class[]>([]);
  const [classId, setClassId] = useState('');
  const [dateFrom, setDateFrom] = useState(() => { const d = new Date(); d.setMonth(d.getMonth() - 1); return d.toISOString().split('T')[0]; });
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear().toString());
  const [enrollmentReport, setEnrollmentReport] = useState<EnrollmentReport | null>(null);
  const [attendanceReport, setAttendanceReport] = useState<AttendanceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  useEffect(() => {
    const loadClasses = async () => {
      try { const res = await list_classes({ page_size: 100 }); setClasses(res.items); }
      catch (e) { showToast((e as Error).message, 'error'); }
    };
    loadClasses();
  }, []);
  const handleGenerate = async () => {
    setLoading(true);
    setEnrollmentReport(null);
    setAttendanceReport(null);
    try {
      if (reportType === 'enrollment') {
        const res = await get_enrollment_report({ academic_year: academicYear || undefined, class_id: classId || undefined });
        setEnrollmentReport(res);
      } else {
        const res = await get_attendance_report({ date_from: dateFrom, date_to: dateTo, class_id: classId || undefined });
        setAttendanceReport(res);
      }
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const handleExportCSV = () => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    if (reportType === 'enrollment') {
      window.open(`${base}/api/v1/reports/enrollment?format=csv&academic_year=${academicYear}${classId ? `&class_id=${classId}` : ''}`, '_blank');
    } else {
      window.open(`${base}/api/v1/reports/attendance?format=csv&date_from=${dateFrom}&date_to=${dateTo}${classId ? `&class_id=${classId}` : ''}`, '_blank');
    }
  };
  const statusPill = (status: string) => {
    const map: Record<string, string> = { Prospective: 'pill-gray', Enrolled: 'pill-blue', Active: 'pill-green', Inactive: 'pill-yellow', Graduated: 'pill-purple', Transferred: 'pill-orange' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Reports</h1><p className="page-subtitle">Generate enrollment and attendance reports</p></div>
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-body">
          <div className="filter-bar">
            <div className="filter-group"><label className="filter-label">Report Type</label><select className="input" value={reportType} onChange={(e) => setReportType(e.target.value as 'enrollment' | 'attendance')}><option value="enrollment">Enrollment Report</option><option value="attendance">Attendance Report</option></select></div>
            {reportType === 'enrollment' && (
              <div className="filter-group"><label className="filter-label">Academic Year</label><input className="input" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} /></div>
            )}
            {reportType === 'attendance' && (
              <>
                <div className="filter-group"><label className="filter-label">Date From</label><input type="date" className="input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></div>
                <div className="filter-group"><label className="filter-label">Date To</label><input type="date" className="input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></div>
              </>
            )}
            <div className="filter-group"><label className="filter-label">Class (Optional)</label><select className="input" value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">All Classes</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
              <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>{loading ? 'Generating...' : 'Generate Report'}</button>
            </div>
          </div>
        </div>
      </div>
      {enrollmentReport && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Enrollment Report - {enrollmentReport.academic_year}</h3>
            <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>📥 Export CSV</button>
          </div>
          <div className="card-body">
            <div className="report-summary">
              <div className="report-stat"><div className="report-stat-value">{enrollmentReport.total_enrollments}</div><div className="report-stat-label">Total Enrollments</div></div>
              {enrollmentReport.by_status.map(s => (
                <div key={s.status} className="report-stat"><div className="report-stat-value">{s.count}</div><div className="report-stat-label">{s.status}</div></div>
              ))}
            </div>
            <h4 className="section-title" style={{ marginTop: 24 }}>By Class</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {enrollmentReport.by_class.map(c => (
                <div key={c.class_id} className="list-card" onClick={() => navigate(`/classes/${c.class_id}`)}>
                  <div className="list-card-info"><div className="list-card-title">{c.class_name}</div><div className="list-card-subtitle">{c.enrolled} / {c.capacity} enrolled • {c.fill_rate.toFixed(1)}% full</div></div>
                  <div style={{ width: 120, height: 8, background: 'var(--bg-tertiary)', borderRadius: 4, overflow: 'hidden' }}><div style={{ width: `${Math.min(c.fill_rate, 100)}%`, height: '100%', background: c.fill_rate >= 90 ? 'var(--accent-danger)' : c.fill_rate >= 70 ? 'var(--accent-warning)' : 'var(--accent-success)' }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {attendanceReport && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Attendance Report: {attendanceReport.date_from} to {attendanceReport.date_to}</h3>
            <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>📥 Export CSV</button>
          </div>
          <div className="card-body">
            <div className="report-summary">
              <div className="report-stat"><div className="report-stat-value">{attendanceReport.total_records}</div><div className="report-stat-label">Total Records</div></div>
              <div className="report-stat"><div className="report-stat-value">{attendanceReport.overall_rate.toFixed(1)}%</div><div className="report-stat-label">Overall Rate</div></div>
            </div>
            {attendanceReport.chronic_absentees.length > 0 && (
              <>
                <h4 className="section-title" style={{ marginTop: 24, color: 'var(--accent-danger)' }}>⚠️ Chronic Absentees</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {attendanceReport.chronic_absentees.map(s => (
                    <div key={s.student_id} className="list-card" onClick={() => navigate(`/students/${s.student_id}`)}>
                      <div className="list-card-info"><div className="list-card-title">{s.student_name}</div><div className="list-card-subtitle">{s.absence_count} absences • {s.absence_rate.toFixed(1)}% absence rate</div></div>
                      <span className="pill pill-red">{s.absence_count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {attendanceReport.by_day.length > 0 && (
              <>
                <h4 className="section-title" style={{ marginTop: 24 }}>Daily Breakdown</h4>
                <div className="table-container">
                  <table>
                    <thead><tr><th>Date</th><th>Present</th><th>Absent</th><th>Late</th><th>Leave</th><th>Rate</th></tr></thead>
                    <tbody>
                      {attendanceReport.by_day.slice(0, 10).map(d => (
                        <tr key={d.date}><td>{d.date}</td><td><span className="pill pill-green">{d.present}</span></td><td><span className="pill pill-red">{d.absent}</span></td><td><span className="pill pill-yellow">{d.late}</span></td><td><span className="pill pill-blue">{d.leave}</span></td><td>{d.rate.toFixed(1)}%</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {!enrollmentReport && !attendanceReport && !loading && (
        <div className="card"><div className="empty-state"><div className="empty-state-icon">📈</div><div className="empty-state-text">Configure filters and generate a report</div></div></div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}