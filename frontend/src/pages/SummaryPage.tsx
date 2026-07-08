import { useState, useEffect } from 'react';
import { get_daily_report, get_summary_report, get_classes, get_students } from '../api-client';
import type { DailyReport, SummaryReport, Class, Student } from '../types';

export default function SummaryPage() {
  const [reportType, setReportType] = useState<'DAILY' | 'SUMMARY'>('DAILY');
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [summaryReport, setSummaryReport] = useState<SummaryReport | null>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [filters, setFilters] = useState({
    date: new Date().toISOString().split('T')[0],
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0],
    class_id: '',
    student_id: ''
  });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const loadStudents = async () => {
    try {
      const response = await get_students();
      setStudents(response.students);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  useEffect(() => {
    loadClasses();
    loadStudents();
  }, []);

  const handleGenerateReport = async () => {
    setLoading(true);
    try {
      if (reportType === 'DAILY') {
        const report = await get_daily_report(
          filters.date,
          filters.class_id || undefined
        );
        setDailyReport(report as DailyReport);
        setSummaryReport(null);
      } else {
        const report = await get_summary_report(
          filters.date_from,
          filters.date_to,
          filters.class_id || undefined,
          filters.student_id || undefined
        );
        setSummaryReport(report as SummaryReport);
        setDailyReport(null);
      }
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      let csvData: string;
      if (reportType === 'DAILY') {
        csvData = await get_daily_report(
          filters.date,
          filters.class_id || undefined,
          'csv'
        ) as string;
      } else {
        csvData = await get_summary_report(
          filters.date_from,
          filters.date_to,
          filters.class_id || undefined,
          filters.student_id || undefined,
          'csv'
        ) as string;
      }
      
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reportType.toLowerCase()}_report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports</h1>
        <p className="page-description">Generate and view attendance reports</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Generate Report</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={handleGenerateReport}
              disabled={loading}
            >
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
            {(dailyReport || summaryReport) && (
              <button
                className="btn btn-secondary"
                onClick={handleExportCSV}
              >
                Export CSV
              </button>
            )}
          </div>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Report Type</label>
              <select
                className="select"
                value={reportType}
                onChange={(e) => setReportType(e.target.value as 'DAILY' | 'SUMMARY')}
              >
                <option value="DAILY">Daily Report</option>
                <option value="SUMMARY">Summary Report</option>
              </select>
            </div>

            {reportType === 'DAILY' ? (
              <div className="filter-group">
                <label className="filter-label">Date</label>
                <input
                  type="date"
                  className="input"
                  value={filters.date}
                  onChange={(e) => setFilters(prev => ({ ...prev, date: e.target.value }))}
                />
              </div>
            ) : (
              <>
                <div className="filter-group">
                  <label className="filter-label">From Date</label>
                  <input
                    type="date"
                    className="input"
                    value={filters.date_from}
                    onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value }))}
                  />
                </div>
                <div className="filter-group">
                  <label className="filter-label">To Date</label>
                  <input
                    type="date"
                    className="input"
                    value={filters.date_to}
                    onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value }))}
                  />
                </div>
              </>
            )}

            <div className="filter-group">
              <label className="filter-label">Class</label>
              <select
                className="select"
                value={filters.class_id}
                onChange={(e) => setFilters(prev => ({ ...prev, class_id: e.target.value }))}
              >
                <option value="">All Classes</option>
                {classes.map(classItem => (
                  <option key={classItem.id} value={classItem.id}>
                    {classItem.name} ({classItem.grade})
                  </option>
                ))}
              </select>
            </div>

            {reportType === 'SUMMARY' && (
              <div className="filter-group">
                <label className="filter-label">Student</label>
                <select
                  className="select"
                  value={filters.student_id}
                  onChange={(e) => setFilters(prev => ({ ...prev, student_id: e.target.value }))}
                >
                  <option value="">All Students</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>
                      {student.first_name} {student.last_name} ({student.class_name})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {dailyReport && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Daily Report - {dailyReport.date}</h2>
          </div>
          <div className="card-content">
            {dailyReport.summary && (
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>Summary</h3>
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                      {dailyReport.summary.total_students || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Total Students</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>
                      {dailyReport.summary.present_count || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Present</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--danger)' }}>
                      {dailyReport.summary.absent_count || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Absent</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                      {((dailyReport.summary.attendance_rate || 0) * 100).toFixed(1)}%
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Attendance Rate</div>
                  </div>
                </div>
              </div>
            )}

            {dailyReport.class_reports && dailyReport.class_reports.length > 0 && (
              <div>
                <h3 style={{ marginBottom: '1rem' }}>Class Breakdown</h3>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Teacher</th>
                        <th>Total</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReport.class_reports.map((classReport, index) => (
                        <tr key={index}>
                          <td>{classReport.class_name}</td>
                          <td>{classReport.teacher_name}</td>
                          <td>{classReport.total_students}</td>
                          <td>
                            <span className="badge badge-success">
                              {classReport.present_count}
                            </span>
                          </td>
                          <td>
                            <span className="badge badge-danger">
                              {classReport.absent_count}
                            </span>
                          </td>
                          <td>
                            {((classReport.attendance_rate || 0) * 100).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {summaryReport && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              Summary Report - {summaryReport.date_from} to {summaryReport.date_to}
            </h2>
          </div>
          <div className="card-content">
            {summaryReport.summary && (
              <div style={{ marginBottom: '2rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>Overall Summary</h3>
                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                      {summaryReport.summary.total_school_days || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>School Days</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--primary)' }}>
                      {summaryReport.summary.total_students || 0}
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Total Students</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--success)' }}>
                      {((summaryReport.summary.average_attendance_rate || 0) * 100).toFixed(1)}%
                    </div>
                    <div style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>Avg Attendance</div>
                  </div>
                </div>
              </div>
            )}

            {summaryReport.student_summaries && summaryReport.student_summaries.length > 0 && (
              <div>
                <h3 style={{ marginBottom: '1rem' }}>Student Summaries</h3>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Class</th>
                        <th>Total Days</th>
                        <th>Present</th>
                        <th>Absent</th>
                        <th>Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summaryReport.student_summaries.map((studentSummary, index) => (
                        <tr key={index}>
                          <td>{studentSummary.student_name}</td>
                          <td>{studentSummary.class_name}</td>
                          <td>{studentSummary.total_days}</td>
                          <td>
                            <span className="badge badge-success">
                              {studentSummary.present_days}
                            </span>
                          </td>
                          <td>
                            <span className="badge badge-danger">
                              {studentSummary.absent_days}
                            </span>
                          </td>
                          <td>
                            {((studentSummary.attendance_rate || 0) * 100).toFixed(1)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          <p>{toast}</p>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}