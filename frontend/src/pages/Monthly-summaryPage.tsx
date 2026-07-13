import { useState, useEffect } from 'react'
import { get_monthly_summary, get_chart_data } from '../api-client'
import type { MonthlySummaryResponse, MonthlyChartData } from '../types'

export default function MonthlySummaryPage() {
  const [summary, setSummary] = useState<MonthlySummaryResponse | null>(null);
  const [chartData, setChartData] = useState<MonthlyChartData[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSummary = async (month: string) => {
    try {
      setLoading(true);
      const response = await get_monthly_summary({ month });
      setSummary(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadChartData = async () => {
    try {
      const response = await get_chart_data({ months: 12 });
      setChartData(response.months);
    } catch (err) {
      console.error('Failed to load chart data:', err);
    }
  };

  useEffect(() => {
    loadSummary(selectedMonth);
  }, [selectedMonth]);

  useEffect(() => {
    loadChartData();
  }, []);

  const handlePreviousMonth = () => {
    const date = new Date(selectedMonth + '-01');
    date.setMonth(date.getMonth() - 1);
    setSelectedMonth(date.toISOString().slice(0, 7));
  };

  const handleNextMonth = () => {
    const date = new Date(selectedMonth + '-01');
    date.setMonth(date.getMonth() + 1);
    setSelectedMonth(date.toISOString().slice(0, 7));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatMonth = (monthStr: string) => {
    const date = new Date(monthStr + '-01');
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long' 
    });
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-description">Monthly summary and analytics</p>
      </div>

      <div className="month-selector">
        <button onClick={handlePreviousMonth}>
          ← Previous
        </button>
        <div className="month-display">
          {formatMonth(selectedMonth)}
        </div>
        <button onClick={handleNextMonth}>
          Next →
        </button>
      </div>

      {summary && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Income</div>
            <div className="stat-value positive">
              {formatCurrency(summary.total_income)}
            </div>
            <div className="stat-label">{summary.income_count} transactions</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Expenses</div>
            <div className="stat-value negative">
              {formatCurrency(summary.total_expenses)}
            </div>
            <div className="stat-label">{summary.expense_count} transactions</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Net Income</div>
            <div className={`stat-value ${summary.net_income >= 0 ? 'positive' : 'negative'}`}>
              {formatCurrency(summary.net_income)}
            </div>
            <div className="stat-label">
              {summary.net_income >= 0 ? 'Surplus' : 'Deficit'}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">12-Month Overview</h2>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Income</th>
                <th>Expenses</th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map(month => (
                <tr key={month.month}>
                  <td>{formatMonth(month.month)}</td>
                  <td style={{ color: 'var(--success-color)' }}>
                    {formatCurrency(month.income)}
                  </td>
                  <td style={{ color: 'var(--danger-color)' }}>
                    {formatCurrency(month.expenses)}
                  </td>
                  <td style={{ 
                    color: month.income - month.expenses >= 0 
                      ? 'var(--success-color)' 
                      : 'var(--danger-color)' 
                  }}>
                    {formatCurrency(month.income - month.expenses)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}