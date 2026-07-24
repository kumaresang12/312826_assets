import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_attendance_summary, get_correction_requests } from '../api-client';
import type { AttendanceSummaryResponse, CorrectionRequestListResponse } from '../types';

function AttendanceSummaryPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null);
  const [pendingCorrections, setPendingCorrections] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = async () => {
    try {
      const today = new Date();
      const thirtyDaysAgo = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
      
      const summaryParams = {
        date_from: thirtyDaysAgo.toISOString().split('T')[0],
        date_to: today.toISOString().split('T')[0]
      };

      const [summaryResponse, correctionsResponse] = await Promise.all([
        get_attendance_summary(summaryParams),
        get_correction_requests({ status: 'pending' })
      ]);

      setSummary(summaryResponse);
      setPendingCorrections(correctionsResponse.total);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
    setToast('Dashboard refreshed');
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleAttendanceClick = () => {
    navigate('/attendance');
  };

  const handleCorrectionsClick = () => {
    navigate('/corrections?status=pending');
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Attendance overview and system status</p>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={handleAttendanceClick}>
          <div className="stat-number">{summary?.attendance_rate.toFixed(1)}%</div>
          <div className="stat-label">Overall Attendance Rate</div>
        </div>
        
        <div className="stat-card" onClick={handleAttendanceClick}>
          <div className="stat-number">{summary?.present_days || 0}</div>
          <div className="stat-label">Present Days</div>
        </div>

        <div className="stat-card" onClick={handleAttendanceClick}>
          <div className="stat-number">{summary?.absent_days || 0}</div>
          <div className="stat-label">Absent Days</div>
        </div>

        <div className="stat-card" onClick={handleCorrectionsClick}>
          <div className="stat-number">{pendingCorrections}</div>
          <div className="stat-label">Pending Corrections</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{summary?.late_days || 0}</div>
          <div className="stat-label">Late Days</div>
        </div>

        <div className="stat-card">
          <div className="stat-number">{summary?.excused_days || 0}</div>
          <div className="stat-label">Excused Days</div>
        </div>
      </div>

      {summary?.class_breakdown && summary.class_breakdown.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Class Breakdown (Last 30 Days)</h2>
          </div>
          <div className="card-content">
            <table className="table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Late</th>
                  <th>Excused</th>
                  <th>Rate</th>
                </tr>
              </thead>
              <tbody>
                {summary.class_breakdown.map(classData => (
                  <tr key={classData.class_id}>
                    <td>{classData.class_name}</td>
                    <td><span className="status-pill status-present">{classData.present}</span></td>
                    <td><span className="status-pill status-absent">{classData.absent}</span></td>
                    <td><span className="status-pill status-late">{classData.late}</span></td>
                    <td><span className="status-pill status-excused">{classData.excused}</span></td>
                    <td>{classData.rate.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          <div>{toast}</div>
          <button onClick={() => setToast(null)}>×</button>
        </div>
      )}
    </div>
  );
}

export default AttendanceSummaryPage;