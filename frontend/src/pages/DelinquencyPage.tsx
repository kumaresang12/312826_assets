import { useEffect, useState } from 'react';
import { get_delinquency_report } from '../api-client';
import type { DelinquencyReportResponse } from '../types';

interface AgingBucketItem {
  bucket: string;
  count: number;
  amount: number;
}

export default function DelinquencyPage() {
  const [report, setReport] = useState<DelinquencyReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_delinquency_report();
        setReport(data);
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
  if (!report) return <div className="error">No delinquency data</div>;

  const agingBuckets = (report as unknown as { by_aging_bucket?: AgingBucketItem[] }).by_aging_bucket || [];

  return (
    <div className="page">
      <h1>Delinquency Report</h1>
      <div className="stats-grid">
        <div className="stat-card"><h3>Total Delinquent</h3><p>{report.total_delinquent_loans}</p></div>
        <div className="stat-card"><h3>Delinquent Amount</h3><p>{report.total_delinquent_amount}</p></div>
        <div className="stat-card"><h3>Delinquency Rate</h3><p>{report.delinquency_rate}%</p></div>
      </div>
      <h2>By Aging Bucket</h2>
      <div className="breakdown-list">
        {agingBuckets.map((b: AgingBucketItem, i: number) => (
          <div key={i} className="breakdown-item">
            <span>{b.bucket}</span>
            <span>Count: {b.count}</span>
            <span>Amount: {b.amount}</span>
          </div>
        ))}
      </div>
    </div>
  );
}