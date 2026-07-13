import { useState, useEffect } from 'react'
import { get_chart_data } from '../api-client'
import type { MonthlyChartData } from '../types'

export default function ChartDataPage() {
  const [chartData, setChartData] = useState<MonthlyChartData[]>([]);
  const [months, setMonths] = useState(12);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async (monthsParam: number) => {
    try {
      setLoading(true);
      const response = await get_chart_data({ months: monthsParam });
      setChartData(response.months);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(months);
  }, [months]);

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
      month: 'short' 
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
        <h1 className="page-title">Chart Data</h1>
        <p className="page-description">Historical income vs expenses data</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Income vs Expenses</h2>
          <div>
            <label className="form-label">Months to show:</label>
            <select 
              className="form-select"
              value={String(months)}
              onChange={(e) => setMonths(Number(e.target.value))}
              style={{ width: 'auto', display: 'inline-block', marginLeft: '0.5rem' }}
            >
              <option value="6">6 months</option>
              <option value="12">12 months</option>
              <option value="18">18 months</option>
              <option value="24">24 months</option>
            </select>
          </div>
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Income</th>
                <th>Expenses</th>
                <th>Net Income</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              {chartData.map(month => {
                const net = month.income - month.expenses;
                return (
                  <tr key={month.month}>
                    <td>{formatMonth(month.month)}</td>
                    <td style={{ color: 'var(--success-color)', fontWeight: '600' }}>
                      {formatCurrency(month.income)}
                    </td>
                    <td style={{ color: 'var(--danger-color)', fontWeight: '600' }}>
                      {formatCurrency(month.expenses)}
                    </td>
                    <td style={{ 
                      color: net >= 0 ? 'var(--success-color)' : 'var(--danger-color)',
                      fontWeight: '600'
                    }}>
                      {formatCurrency(net)}
                    </td>
                    <td>
                      <span className={`badge ${net >= 0 ? 'badge-success' : 'badge-danger'}`}>
                        {net >= 0 ? '↑ Positive' : '↓ Negative'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {chartData.length === 0 && (
          <div className="empty-state">
            <h3>No chart data available</h3>
            <p>No data found for the selected period.</p>
          </div>
        )}
      </div>
    </div>
  );
}