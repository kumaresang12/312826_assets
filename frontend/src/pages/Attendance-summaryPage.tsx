import { useState, useEffect } from 'react';
import { get_attendance_summary, get_classes } from '../api-client';
import type { AttendanceSummaryResponse, AttendanceSummaryParams, ClassResponse } from '../types';

export default function AttendanceSummaryPage() {
  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<AttendanceSummaryParams>({
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0]
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadSummary = async (params: AttendanceSummaryParams = {}) => {
    try {
      const response = await get_attendance_summary(params);
      setSummary(response);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await get_classes();
      setClasses(response.classes);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => {
    loadSummary(filters);
  }, [filters]);

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleGenerateReport = () => {
    loadSummary(filters);
  };

  const handleExportPDF = async () => {
    try {
      await get_attendance_summary({ ...filters, format: 'pdf' });
      setToast('PDF export started - check your downloads');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleExportExcel = async () => {
    try {
      await get_attendance_summary({ ...filters, format: 'csv' });
      setToast('CSV export started - check your downloads');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const getAttendanceBadge = (percentage: number) => {
    let badgeClass = 'badge-success';
    if (percentage < 70) badgeClass = 'badge-error';
    else if (percentage < 85) badgeClass = 'badge-warning';

    return (
      <span className={`badge ${badgeClass}`}>
        {percentage.toFixed(1)}%
      </span>
    );
  };

  if (loading) {
    return <div className="loading">Loading attendance summary...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Reports</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={handleExportPDF}>
            Export PDF
          </button>
          <button className="btn btn-secondary" onClick={handleExportExcel}>
            Export Excel
          </button>
          <button className="btn btn-primary" onClick={handleGenerateReport}>
            Generate Report
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Report Filters</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <select
              className="filter-input"
              value={filters.class_id || ''}
              onChange={(e) => setFilters({ ...filters, class_id: e.target.value || undefined })}
            >
              <option value="">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </select>
            <input
              type="date"
              className="filter-input"
              value={filters.date_from || ''}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
            />
            <input
              type="date"
              className="filter-input"
              value={filters.date_to || ''}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
            />
          </div>
        </div>
      </div>

      {summary && (
        <>
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <div className="stat-card">
              <div className="stat-value">{summary.total_working_days}</div>
              <div className="stat-label">Working Days</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">{summary.class_summaries.length}</div>
              <div className="stat-label">Classes Included</div>
            </div>
            
            <div className="stat-card">
              <div className="stat-value">
                {summary.date_range.start_date} to {summary.date_range.end_date}
              </div>
              <div className="stat-label">Date Range</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Class-wise Attendance Summary</h2>
            </div>
            <div className="card-content">
              {summary.class_summaries.length === 0 ? (
                <div className="empty-state">
                  <p>No attendance data found for the selected period</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Class Name</th>
                        <th>Total Students</th>
                        <th>Average Attendance</th>
                        <th>Performance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.class_summaries.map((classSummary) => (
                        <tr key={classSummary.class_id}>
                          <td>{classSummary.class_name}</td>
                          <td>{classSummary.total_students}</td>
                          <td>{classSummary.average_attendance.toFixed(1)}%</td>
                          <td>{getAttendanceBadge(classSummary.average_attendance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Summary Statistics</h2>
            </div>
            <div className="card-content">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
                <div style={{ padding: '1rem', backgroundColor: 'var(--color-gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <h4>Overall Performance</h4>
                  <div style={{ marginTop: '0.5rem' }}>
                    <strong>Average Attendance:</strong> {' '}
                    {summary.class_summaries.length > 0 ? 
                      getAttendanceBadge(
                        summary.class_summaries.reduce((acc, cls) => acc + cls.average_attendance, 0) / summary.class_summaries.length
                      ) : 
                      'N/A'
                    }
                  </div>
                </div>

                <div style={{ padding: '1rem', backgroundColor: 'var(--color-gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <h4>Top Performing Classes</h4>
                  <div style={{ marginTop: '0.5rem' }}>
                    {summary.class_summaries
                      .sort((a, b) => b.average_attendance - a.average_attendance)
                      .slice(0, 3)
                      .map((cls, index) => (
                        <div key={cls.class_id} style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                          {index + 1}. {cls.class_name} - {cls.average_attendance.toFixed(1)}%
                        </div>
                      ))
                    }
                  </div>
                </div>

                <div style={{ padding: '1rem', backgroundColor: 'var(--color-gray-50)', borderRadius: 'var(--border-radius)' }}>
                  <h4>Total Students</h4>
                  <div style={{ marginTop: '0.5rem', fontSize: '1.5rem', fontWeight: '700', color: 'var(--color-primary)' }}>
                    {summary.class_summaries.reduce((acc, cls) => acc + cls.total_students, 0)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}