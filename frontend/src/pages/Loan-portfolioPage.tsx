import { useEffect, useState } from 'react';
import { get_loan_portfolio_report } from '../api-client';
import type { LoanPortfolioReportResponse } from '../types';

interface StatusItem {
  status: string;
  count: number;
  total_amount: number;
}

interface ProductItem {
  product_type: string;
  count: number;
  total_amount: number;
}

export default function LoanPortfolioPage() {
  const [portfolio, setPortfolio] = useState<LoanPortfolioReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_loan_portfolio_report();
        setPortfolio(data);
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
  if (!portfolio) return <div className="error">No portfolio data</div>;

  const byStatusItems = (portfolio as unknown as { by_status?: StatusItem[] }).by_status || [];
  const byProductItems = (portfolio as unknown as { by_product?: ProductItem[] }).by_product || [];

  return (
    <div className="page">
      <h1>Loan Portfolio</h1>
      <div className="stats-grid">
        <div className="stat-card"><h3>Total Loans</h3><p>{portfolio.total_loan_count}</p></div>
        <div className="stat-card"><h3>Total Principal</h3><p>{portfolio.total_principal_amount}</p></div>
        <div className="stat-card"><h3>Total Outstanding</h3><p>{portfolio.total_outstanding_amount}</p></div>
        <div className="stat-card"><h3>Average Loan Size</h3><p>{portfolio.average_loan_size}</p></div>
        <div className="stat-card"><h3>Average Interest Rate</h3><p>{portfolio.average_interest_rate}%</p></div>
        <div className="stat-card"><h3>Average Tenure</h3><p>{portfolio.average_tenure} months</p></div>
      </div>
      <h2>By Status</h2>
      <div className="breakdown-list">
        {byStatusItems.map((s: StatusItem, i: number) => (
          <div key={i} className="breakdown-item">
            <span>{s.status}</span>
            <span>Count: {s.count}</span>
            <span>Amount: {s.total_amount}</span>
          </div>
        ))}
      </div>
      <h2>By Product</h2>
      <div className="breakdown-list">
        {byProductItems.map((p: ProductItem, i: number) => (
          <div key={i} className="breakdown-item">
            <span>{p.product_type}</span>
            <span>Count: {p.count}</span>
            <span>Amount: {p.total_amount}</span>
          </div>
        ))}
      </div>
    </div>
  );
}