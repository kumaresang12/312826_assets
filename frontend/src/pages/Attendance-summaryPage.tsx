import React, { useState, useEffect } from 'react'
import { get_attendance_summary, get_classes } from '../api-client'
import type { AttendanceSummaryResponse, ClassResponse, AttendanceSummaryParams } from '../types'
import DataTable, { Column } from '../components/DataTable'

function AttendanceSummaryPage() {
  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null);
  const [classes, setClasses] = useState<ClassResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState<AttendanceSummaryParams>({
    date_from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    date_to: new Date().toISOString().split('T')[0]
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadSummary = async (params: AttendanceSummaryParams = {}) => {
    setLoading(true);
    try {
      const data = await get_attendance_summary(params);
      setSummary(data);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const data = await get_classes();
      setClasses(data.items);
    } catch (err) {
      console.error('Failed to load classes:', err);
    }
  };

  const exportCsv = async () => {
    try {
      const params = { ...filters, format: 'csv' as const };
      const response = await fetch(`${import.meta.env.BASE_URL.replace(/\/$/, '')}/api/v1/reports/attendance-summary?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]))}`);
      
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-summary-${filters.date_from}-${filters.date_to}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      setToast('Report exported successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => {
    loadClasses();
    loadSummary(filters);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const studentColumns: Column<any>[] = [
    { key: 'student_name', header: 'Student Name' },
    { key: 'present_days', header: 'Present Days' },
    { key: 'absent_days', header: 'Absent Days' },
    { key: 'late_days', header: 'Late Days' },
    { 
      key: 'attendance_rate', 
      header: 'Attendance Rate',
      render: (value) => `${Number(value).toFixed(1)}%`
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Attendance Reports</h1>
        <p className="page-description">View attendance analytics and export reports</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Report Filters</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button 
              onClick={() => loadSummary(filters)} 
              className="btn btn-secondary btn-sm"
              disabled={loading}
            >
              Refresh
            </button>
            <button 
              onClick={exportCsv} 
              className="btn btn-primary btn-sm"
            >
              Export CSV
            </button>
          </div>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={filters.class_id || ''}
                onChange={e => {
                  const newFilters = { ...filters, class_id: e.target.value || undefined };
                  setFilters(newFilters);
                  loadSummary(newFilters);
                }}
              >
                <option value="">All Classes</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} - Grade {cls.grade}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from || ''}
                onChange={e => {
                  const newFilters = { ...filters, date_from: e.target.value };
                  setFilters(newFilters);
                  loadSummary(newFilters);
                }}
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to || ''}
                onChange={e => {
                  const newFilters = { ...filters, date_to: e.target.value };
                  setFilters(newFilters);
                  loadSummary(newFilters);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{summary.summary_stats.total_students}</div>
              <div className="stat-label">Total Students</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{summary.summary_stats.total_days}</div>
              <div className="stat-label">Total Days</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{summary.summary_stats.overall_attendance_rate.toFixed(1)}%</div>
              <div className="stat-label">Overall Attendance Rate</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Student Attendance Summary</h2>
            </div>
            <div className="card-content">
              <DataTable
                data={summary.student_summaries}
                columns={studentColumns}
                loading={loading}
                emptyMessage="No attendance data found for the selected period"
              />
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className={`toast ${toast.includes('Error') ? 'toast-error' : 'toast-success'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}

export default AttendanceSummaryPage;