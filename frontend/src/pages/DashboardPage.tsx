import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Total Patients</div>
          <div className="stat-value">{summary.total_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Admitted Patients</div>
          <div className="stat-value">{summary.admitted_patients}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/staff')}>
          <div className="stat-label">Total Staff</div>
          <div className="stat-value">{summary.total_staff}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/staff?role=doctor')}>
          <div className="stat-label">Active Doctors</div>
          <div className="stat-value">{summary.active_doctors}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/staff?role=nurse')}>
          <div className="stat-label">Active Nurses</div>
          <div className="stat-value">{summary.active_nurses}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks?status=assigned')}>
          <div className="stat-label">Pending Tasks</div>
          <div className="stat-value">{summary.pending_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/tasks')}>
          <div className="stat-label">Overdue Tasks</div>
          <div className="stat-value danger">{summary.overdue_tasks}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/medications')}>
          <div className="stat-label">Medications Due Today</div>
          <div className="stat-value">{summary.medications_due_today}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Recent Admissions</div>
          <div className="stat-value">{summary.recent_admissions}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/patients')}>
          <div className="stat-label">Recent Discharges</div>
          <div className="stat-value">{summary.recent_discharges}</div>
        </div>
      </div>
    </div>
  );
}