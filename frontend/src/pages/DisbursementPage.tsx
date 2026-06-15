import { useEffect, useState } from 'react';
import { get_disbursement_report } from '../api-client';
import type { DisbursementReportResponse } from '../types';

interface MethodItem {
  method: string;
  count: number;
  amount: number;
}

export default function DisbursementPage() {
  const [report, setReport] = useState<DisbursementReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_disbursement_report(startDate || undefined, endDate || undefined);
        setReport(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [startDate, endDate]);

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;
  if (!report) return <div className="error">No report data</div>;

  const byMethodItems = (report as unknown as { by_method?: MethodItem[] }).by_method || [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Disbursement Report</h1>
        <div className="filters">
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><h3>Total Disbursements</h3><p>{report.total_disbursements}</p></div>
        <div className="stat-card"><h3>Total Amount</h3><p>{report.total_amount}</p></div>
      </div>
      <h2>By Method</h2>
      <div className="breakdown-list">
        {byMethodItems.map((m: MethodItem, i: number) => (
          <div key={i} className="breakdown-item">
            <span>{m.method}</span>
            <span>Count: {m.count}</span>
            <span>Amount: {m.amount}</span>
          </div>
        ))}
      </div>
    </div>
  );
}