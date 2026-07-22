import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_summary } from '../api-client';
import type { DashboardSummaryResponse } from '../types';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const navigate = useNavigate();

  const loadSummary = async () => {
    setLoading(true);
    try {
      const data = await get_dashboard_summary({ 
        date_from: dateFrom || undefined, 
        date_to: dateTo || undefined 
      });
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
  }, [dateFrom, dateTo]);

  const handleThisMonth = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    setDateFrom(start.toISOString().split('T')[0]);
    setDateTo(end.toISOString().split('T')[0]);
  };

  const handleLast30Days = () => {
    const now = new Date();
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    setDateFrom(start.toISOString().split('T')[0]);
    setDateTo(now.toISOString().split('T')[0]);
  };

  const handleCategoryClick = (categoryName: string) => {
    navigate(`/expenses?search=${encodeURIComponent(categoryName)}`);
  };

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
        <h3>No data available</h3>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={handleThisMonth}>
            This Month
          </button>
          <button className="btn btn-secondary" onClick={handleLast30Days}>
            Last 30 Days
          </button>
          <button className="btn btn-primary" onClick={() => navigate('/expenses')}>
            View All Expenses
          </button>
        </div>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label>From Date</label>
          <input 
            type="date" 
            value={dateFrom} 
            onChange={(e) => setDateFrom(e.target.value)} 
          />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input 
            type="date" 
            value={dateTo} 
            onChange={(e) => setDateTo(e.target.value)} 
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
          <div style={{ display: 'grid', gap: '1rem' }}>
            {summary.top_categories.map((category, index) => (
              <div 
                key={index} 
                style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  padding: '1rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: '0.5rem',
                  cursor: 'pointer'
                }}
                onClick={() => handleCategoryClick(category.category_name)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div 
                    className="color-circle" 
                    style={{ backgroundColor: category.category_color }}
                  ></div>
                  <span>{category.category_name}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: '600' }}>${category.total_amount.toFixed(2)}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    {category.expense_count} expenses
                  </div>
                </div>
              </div>
            ))}
          </div>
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