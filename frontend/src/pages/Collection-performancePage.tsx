import { useEffect, useState } from 'react';
import { get_collection_performance } from '../api-client';
import type { CollectionPerformanceResponse } from '../types';

interface PerformanceItem {
  period: string;
  total_due: number;
  total_collected: number;
  collection_rate: number;
  on_time_payments: number;
  late_payments: number;
}

export default function CollectionPerformancePage() {
  const [performance, setPerformance] = useState<CollectionPerformanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState('monthly');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_collection_performance(period);
        setPerformance(data);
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
  if (!performance) return <div className="error">No performance data</div>;

  const performanceItems = (performance as unknown as { performance?: PerformanceItem[] }).performance || [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Collection Performance</h1>
        <select value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>
      <div className="performance-list">
        {performanceItems.map((p: PerformanceItem, i: number) => (
          <div key={i} className="performance-item">
            <span>{p.period}</span>
            <span>Due: {p.total_due}</span>
            <span>Collected: {p.total_collected}</span>
            <span>Rate: {p.collection_rate}%</span>
            <span>On-time: {p.on_time_payments}</span>
            <span>Late: {p.late_payments}</span>
          </div>
        ))}
      </div>
    </div>
  );
}