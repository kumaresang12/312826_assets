import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_classes, get_attendance_report } from '../api-client';
import { BASE } from '../api-client';
import type { Class, AttendanceReport } from '../types';
export default function ReportsPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Class[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [report, setReport] = useState<AttendanceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  useEffect(() => {
    const loadClasses = async () => {
      try {
        const res = await list_classes({ page_size: 100 });
        setClasses(res.items);
      } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
      finally { setInitialLoading(false); }
    };
    loadClasses();
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleGenerate = async () => {
    if (!dateFrom || !dateTo) {
      setToast({ message: 'Please select date range', type: 'error' });
      return;
    }
    setLoading(true);
    try {
      const res = await get_attendance_report({
        class_id: selectedClass || undefined,
        date_from: dateFrom,
        date_to: dateTo
      });
      setReport(res);
    } catch (e) { setToast({ message: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };
  const handleExportCSV = () => {
    if (!dateFrom || !dateTo) return;
    const params = new URLSearchParams();
    if (selectedClass) params.set('class_id', selectedClass);
    params.set('date_from', dateFrom);
    params.set('date_to', dateTo);
    params.set('format', 'csv');
    window.open(`${BASE}/api/v1/reports/attendance?${params}`, '_blank');
  };
  if (initialLoading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">Generate attendance reports and analytics</p>
        </div>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 className="section-title">Report Parameters</h3>
        <div className="filters-bar" style={{ marginBottom: 0 }}>
          <div className="filter-group">
            <label className="filter-label">Class (Optional)</label>
            <select className="select" value={selectedClass} onChange={e => setSelectedClass(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.grade_level})</option>)}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">From Date *</label>
            <input type="date" className="input" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div className="filter-group">
            <label className="filter-label">To Date *</label>
            <input type="date" className="input" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading || !dateFrom || !dateTo} style={{ alignSelf: 'flex-end' }}>
            {loading ? 'Generating...' : 'Generate Report'}
          </button>
          {report && (
            <button className="btn btn-secondary" onClick={handleExportCSV} style={{ alignSelf: 'flex-end' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export CSV
            </button>
          )}
        </div>
      </div>
      {report && (
        <>
          <div className="report-summary">
            <div className="report-card">
              <div className="report-value">{report.total_days}</div>
              <div className="report-label">Total Days</div>
            </div>
            <div className="report-card">
              <div className="report-value" style={{ color: 'var(--accent-green)' }}>{report.overall_attendance_rate.toFixed(1)}%</div>
              <div className="report-label">Overall Attendance Rate</div>
            </div>
            <div className="report-card">
              <div className="report-value">{report.by_class.length}</div>
              <div className="report-label">Classes Analyzed</div>
            </div>
            <div className="report-card">
              <div className="report-value" style={{ color: 'var(--accent-red)' }}>{report.chronic_absentees.length}</div>
              <div className="report-label">Chronic Absentees</div>
            </div>
          </div>
          <div className="detail-grid">
            <div className="card">
              <h3 className="section-title">Attendance by Class</h3>
              {report.by_class.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-state-text">No class data available</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Rate</th>
                        <th>Present</th>
                        <th>Absent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.by_class.map(c => (
                        <tr key={c.class_id}>
                          <td style={{ fontWeight: 500 }}>{c.class_name}</td>
                          <td>
                            <span className={`badge ${c.attendance_rate >= 90 ? 'badge-green' : c.attendance_rate >= 75 ? 'badge-yellow' : 'badge-red'}`}>
                              {c.attendance_rate.toFixed(1)}%
                            </span>
                          </td>
                          <td>{c.total_present}</td>
                          <td>{c.total_absent}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="card">
              <h3 className="section-title">Chronic Absentees</h3>
              {report.chronic_absentees.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">✓</div>
                  <p className="empty-state-text">No chronic absentees found</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Class</th>
                        <th>Absences</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.chronic_absentees.map(a => (
                        <tr key={a.student_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/students/${a.student_id}`)}>
                          <td style={{ fontWeight: 500 }}>{a.student_name}</td>
                          <td>{a.class_name}</td>
                          <td><span className="badge badge-red">{a.absence_count}</span></td>
                          <td>{a.absence_rate.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
      {!report && !loading && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📊</div>
            <div className="empty-state-title">Generate a Report</div>
            <p className="empty-state-text">Select a date range and click Generate Report to view attendance analytics</p>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}