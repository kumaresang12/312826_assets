import { useEffect, useState } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';

export default function SummaryPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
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

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!summary) return <div className="error">No summary data</div>;

  return (
    <div className="page">
      <h1>Report Summary</h1>
      <div className="stats-grid">
        <div className="stat-card"><h3>Total Applications</h3><p>{summary.total_applications}</p></div>
        <div className="stat-card"><h3>Pending Applications</h3><p>{summary.pending_applications}</p></div>
        <div className="stat-card"><h3>Approved Applications</h3><p>{summary.approved_applications}</p></div>
        <div className="stat-card"><h3>Rejected Applications</h3><p>{summary.rejected_applications}</p></div>
        <div className="stat-card"><h3>Total Disbursed</h3><p>{summary.total_disbursed_amount}</p></div>
        <div className="stat-card"><h3>Total Outstanding</h3><p>{summary.total_outstanding_amount}</p></div>
        <div className="stat-card"><h3>Active Loans</h3><p>{summary.active_loans}</p></div>
        <div className="stat-card"><h3>Overdue EMIs</h3><p>{summary.overdue_emis}</p></div>
        <div className="stat-card"><h3>Collection Rate</h3><p>{summary.collection_rate}%</p></div>
      </div>
    </div>
  );
}