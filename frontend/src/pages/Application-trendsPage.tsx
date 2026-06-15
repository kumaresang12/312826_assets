import { useEffect, useState } from 'react';
import { get_application_trends } from '../api-client';
import type { ApplicationTrendsResponse } from '../types';

interface TrendItem {
  period: string;
  application_count: number;
  approved_count: number;
  rejected_count: number;
  total_amount_requested: number;
}

export default function ApplicationTrendsPage() {
  const [trends, setTrends] = useState<ApplicationTrendsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('monthly');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_application_trends(period);
        setTrends(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!trends) return <div className="error">No trends data</div>;

  const trendItems = (trends as unknown as { trends?: TrendItem[] }).trends || [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Application Trends</h1>
        <select value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>
      <div className="trends-list">
        {trendItems.map((t: TrendItem, i: number) => (
          <div key={i} className="trend-item">
            <span>{t.period}</span>
            <span>Applications: {t.application_count}</span>
            <span>Approved: {t.approved_count}</span>
            <span>Rejected: {t.rejected_count}</span>
            <span>Amount: {t.total_amount_requested}</span>
          </div>
        ))}
      </div>
    </div>
  );
}