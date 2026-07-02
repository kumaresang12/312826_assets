import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_class, get_attendance_summary } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ClassResponse, AttendanceSummaryResponse, StudentSummary, AttendanceSummaryParams } from '../types';
export default function ReportsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [classData, setClassData] = useState<ClassResponse | null>(null);
  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceSummaryParams>({ start_date: '', end_date: '' });
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [c, s] = await Promise.all([get_class(id), get_attendance_summary(id, filters)]);
      setClassData(c);
      setSummary(s);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData();
  }, [id, filters]);
  const getRateClass = (rate: number) => {
    if (rate >= 90) return 'rate-good';
    if (rate >= 70) return 'rate-warning';
    return 'rate-danger';
  };
  const columns: Column<StudentSummary>[] = [
    { key: 'student_name', header: 'Student' },
    { key: 'days_present', header: 'Present' },
    { key: 'days_absent', header: 'Absent' },
    {
      key: 'attendance_rate',
      header: 'Rate',
      render: (v) => <span className={getRateClass(v as number)}>{(v as number).toFixed(1)}%</span>
    }
  ];
  if (error) {
    return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  }
  return (
    <div>
      <div className="detail-header">
        <button className="back-btn" onClick={() => navigate(`/classes/${id}`)}>←</button>
        <div className="detail-info">
          <h1 className="detail-title">Attendance Report</h1>
          <p className="detail-meta">{classData?.name}</p>
        </div>
      </div>
      <div className="filters">
        <input
          type="date"
          className="filter-input"
          value={filters.start_date || ''}
          onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
        />
        <input
          type="date"
          className="filter-input"
          value={filters.end_date || ''}
          onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
        />
      </div>
      {summary && (
        <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
          <div className="stat-card">
            <div className="stat-value">{summary.total_students}</div>
            <div className="stat-label">Total Students</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.total_days}</div>
            <div className="stat-label">Days Tracked</div>
          </div>
          <div className="stat-card">
            <div className={`stat-value ${getRateClass(summary.overall_attendance_rate)}`}>
              {summary.overall_attendance_rate.toFixed(1)}%
            </div>
            <div className="stat-label">Overall Rate</div>
          </div>
        </div>
      )}
      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Student Breakdown</h3>
        <DataTable data={summary?.student_summaries || []} columns={columns} loading={loading} />
        {!loading && (!summary?.student_summaries || summary.student_summaries.length === 0) && (
          <div className="empty-state">
            <p>No attendance data available.</p>
          </div>
        )}
      </div>
    </div>
  );
}