import { useState, useEffect } from 'react';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse, DashboardSummaryParams } from '../types';

export default function SummaryPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DashboardSummaryParams>({});

  const loadSummary = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_summary(filters);
      setSummary(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [filters]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="form-error">Error: {error}</div>
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="empty-state">
        <h3>No summary data available</h3>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Summary</h1>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label>From Date</label>
          <input 
            type="date" 
            value={filters.date_from || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input 
            type="date" 
            value={filters.date_to || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
          />
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">${summary.total_spent.toFixed(2)}</div>
          <div className="stat-label">Total Spent</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{summary.expense_count}</div>
          <div className="stat-label">Total Expenses</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Top Categories</h2>
        </div>
        {summary.top_categories.length === 0 ? (
          <div className="empty-state">
            <p>No category data available</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Total Amount</th>
                <th>Expense Count</th>
              </tr>
            </thead>
            <tbody>
              {summary.top_categories.map((category, index) => (
                <tr key={index}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div 
                        className="color-circle" 
                        style={{ backgroundColor: category.category_color }}
                      ></div>
                      {category.category_name}
                    </div>
                  </td>
                  <td>${category.total_amount.toFixed(2)}</td>
                  <td>{category.expense_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Expenses</h2>
        </div>
        {summary.recent_expenses.length === 0 ? (
          <div className="empty-state">
            <p>No recent expenses</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {summary.recent_expenses.map((expense) => (
                <tr key={expense.id}>
                  <td>{new Date(expense.date).toLocaleDateString()}</td>
                  <td>{expense.description}</td>
                  <td>
                    <span 
                      className="category-pill" 
                      style={{ backgroundColor: expense.category_color }}
                    >
                      {expense.category_name}
                    </span>
                  </td>
                  <td>${expense.amount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}