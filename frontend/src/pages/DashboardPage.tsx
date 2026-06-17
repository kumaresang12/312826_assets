import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_today_attendance, check_in, check_out } from '../api-client';
import type { DashboardSummaryResponse, TodayAttendanceResponse } from '../types';
function formatDuration(minutes: number | null): string {
  if (minutes === null) return '--';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}
function formatTime(dateStr: string | null): string {
  if (!dateStr) return '--:--';
  return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [today, setToday] = useState<TodayAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkInDisabled, setCheckInDisabled] = useState(false);
  const [checkOutDisabled, setCheckOutDisabled] = useState(false);
  const [toast, setToast] = useState<{ type: string; message: string } | null>(null);
  const employeeId = localStorage.getItem('employee_id');
  useEffect(() => {
    if (!employeeId) {
      navigate('/login');
      return;
    }
    const loadData = async () => {
      try {
        setLoading(true);
        const [summaryData, todayData] = await Promise.all([
          get_dashboard_summary(),
          get_today_attendance(employeeId)
        ]);
        setSummary(summaryData);
        setToday(todayData);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [employeeId, navigate]);
  const handleCheckIn = async () => {
    if (!employeeId) return;
    setCheckInDisabled(true);
    try {
      await check_in({ employee_id: employeeId });
      const todayData = await get_today_attendance(employeeId);
      setToday(todayData);
      setToast({ type: 'success', message: 'Checked in successfully!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
    setTimeout(() => setCheckInDisabled(false), 2000);
    setTimeout(() => setToast(null), 3000);
  };
  const handleCheckOut = async () => {
    if (!employeeId) return;
    setCheckOutDisabled(true);
    try {
      await check_out({ employee_id: employeeId });
      const todayData = await get_today_attendance(employeeId);
      setToday(todayData);
      setToast({ type: 'success', message: 'Checked out successfully!' });
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    }
    setTimeout(() => setCheckOutDisabled(false), 2000);
    setTimeout(() => setToast(null), 3000);
  };
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
        <span>{summary?.date || new Date().toLocaleDateString()}</span>
      </div>
      <div className="checkin-section">
        <div className="checkin-card">
          <h3>Check In</h3>
          <div className="time">{formatTime(today?.check_in_time ?? null)}</div>
          <button
            className="btn btn-lg btn-success"
            onClick={handleCheckIn}
            disabled={checkInDisabled || today?.has_checked_in}
          >
            {today?.has_checked_in ? '✓ Checked In' : 'Check In'}
          </button>
        </div>
        <div className="checkin-card">
          <h3>Check Out</h3>
          <div className="time">{formatTime(today?.check_out_time ?? null)}</div>
          <button
            className="btn btn-lg btn-danger"
            onClick={handleCheckOut}
            disabled={checkOutDisabled || !today?.has_checked_in || today?.has_checked_out}
          >
            {today?.has_checked_out ? '✓ Checked Out' : 'Check Out'}
          </button>
        </div>
        <div className="checkin-card">
          <h3>Duration</h3>
          <div className="time">{formatDuration(today?.duration_minutes ?? null)}</div>
          <button className="btn btn-lg btn-primary" onClick={() => navigate('/corrections')}>
            Request Correction
          </button>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <h3>Total Employees</h3>
          <div className="value">{summary?.total_employees ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Checked In</h3>
          <div className="value" style={{ color: 'var(--success)' }}>{summary?.checked_in_count ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Checked Out</h3>
          <div className="value">{summary?.checked_out_count ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Late</h3>
          <div className="value" style={{ color: 'var(--warning)' }}>{summary?.late_count ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Absent</h3>
          <div className="value" style={{ color: 'var(--danger)' }}>{summary?.absent_count ?? 0}</div>
        </div>
        <div className="stat-card">
          <h3>Pending Corrections</h3>
          <div className="value" style={{ color: 'var(--orange)' }}>{summary?.pending_corrections ?? 0}</div>
        </div>
      </div>
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}