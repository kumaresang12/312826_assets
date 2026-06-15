import { useEffect, useState } from 'react';
import { get_disbursement_stats } from '../api-client';
import type { DisbursementStatsResponse } from '../types';

interface StatItem {
  period: string;
  disbursement_count: number;
  total_amount: number;
  success_count: number;
  failed_count: number;
}

export default function DisbursementStatsPage() {
  const [stats, setStats] = useState<DisbursementStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('monthly');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_disbursement_stats(period);
        setStats(data);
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
  if (!stats) return <div className="error">No stats data</div>;

  const statItems = (stats as unknown as { stats?: StatItem[] }).stats || [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Disbursement Stats</h1>
        <select value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>
      <div className="stats-list">
        {statItems.map((s: StatItem, i: number) => (
          <div key={i} className="stat-item">
            <span>{s.period}</span>
            <span>Count: {s.disbursement_count}</span>
            <span>Amount: {s.total_amount}</span>
            <span>Success: {s.success_count}</span>
            <span>Failed: {s.failed_count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}