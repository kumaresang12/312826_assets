import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary, get_compliance_by_framework } from '../api-client';
import type { DashboardSummary, ComplianceByFramework } from '../types';
function formatPercent(val: number): string {
  return `${(val * 100).toFixed(1)}%`;
}
function getFrameworkPillClass(fw: string): string {
  const map: Record<string, string> = { SOX: 'pill-purple', HIPAA: 'pill-blue', GDPR: 'pill-teal', ISO_27001: 'pill-indigo', OSHA: 'pill-orange' };
  return map[fw] || 'pill-gray';
}
export default function DashboardPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [frameworks, setFrameworks] = useState<ComplianceByFramework[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, f] = await Promise.all([get_dashboard_summary(), get_compliance_by_framework()]);
      setSummary(s);
      setFrameworks(f.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, []);
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  if (error) return <div className="card card-body" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!summary) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Compliance Dashboard</h1>
        <button className="btn btn-secondary" onClick={loadData}>🔄 Refresh</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/employees')}>
          <div className="stat-value">{summary.total_employees}</div>
          <div className="stat-label">Total Employees</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/assignments')}>
          <div className="stat-value">{summary.total_assignments}</div>
          <div className="stat-label">Total Assignments</div>
        </div>
        <div className="stat-card success">
          <div className="stat-value">{summary.completed_assignments}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card danger" onClick={() => navigate('/assignments?status=overdue')}>
          <div className="stat-value">{summary.overdue_assignments}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-value">{summary.in_progress_assignments}</div>
          <div className="stat-label">In Progress</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/escalations?status=pending')}>
          <div className="stat-value">{summary.pending_escalations}</div>
          <div className="stat-label">Pending Escalations</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatPercent(summary.overall_completion_rate)}</div>
          <div className="stat-label">Completion Rate</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.assignments_due_this_week}</div>
          <div className="stat-label">Due This Week</div>
        </div>
      </div>
      <div className="card framework-table">
        <div className="card-header">Compliance by Framework</div>
        <div className="card-body">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Framework</th>
                  <th>Total</th>
                  <th>Completed</th>
                  <th>Overdue</th>
                  <th>Compliance Rate</th>
                </tr>
              </thead>
              <tbody>
                {frameworks.map(fw => (
                  <tr key={fw.framework} onClick={() => navigate(`/assignments?compliance_framework=${fw.framework}`)} style={{ cursor: 'pointer' }}>
                    <td><span className={`pill ${getFrameworkPillClass(fw.framework)}`}>{fw.framework}</span></td>
                    <td>{fw.total_assignments}</td>
                    <td>{fw.completed}</td>
                    <td>{fw.overdue}</td>
                    <td>{formatPercent(fw.compliance_rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}