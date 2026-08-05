import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStatsResponse } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({
    start_date: '',
    end_date: ''
  });

  const loadStats = async (params: { start_date?: string; end_date?: string } = {}) => {
    try {
      setLoading(true);
      const data = await get_dashboard_stats(params);
      setStats(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats(dateRange);
  }, [dateRange]);

  const handleDateRangeChange = (key: 'start_date' | 'end_date', value: string) => {
    setDateRange(prev => ({
      ...prev,
      [key]: value || undefined
    }));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const handleStatCardClick = (type: string, value?: string) => {
    switch (type) {
      case 'total_expenses':
        navigate('/expenses');
        break;
      case 'pending_count':
        navigate('/expenses?status=pending');
        break;
      case 'approved_count':
        navigate('/expenses?status=approved');
        break;
      case 'rejected_count':
        navigate('/expenses?status=rejected');
        break;
      case 'category':
        navigate(`/expenses?category=${value}`);
        break;
      default:
        break;
    }
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Expense management overview</p>
        </div>
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Expense management overview</p>
        </div>
        <div className="error">{error}</div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Expense management overview</p>
      </div>

      <div className="filters" style={{ marginBottom: '32px' }}>
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input 
            type="date"
            className="form-input"
            value={dateRange.start_date}
            onChange={(e) => handleDateRangeChange('start_date', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input 
            type="date"
            className="form-input"
            value={dateRange.end_date}
            onChange={(e) => handleDateRangeChange('end_date', e.target.value)}
          />
        </div>

        <button className="btn btn-secondary" onClick={() => loadStats(dateRange)}>
          Refresh
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatCardClick('total_expenses')}>
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value">{formatCurrency(stats.total_expenses)}</div>
        </div>

        <div className="stat-card" onClick={() => handleStatCardClick('pending_count')}>
          <div className="stat-label">Pending Approvals</div>
          <div className="stat-value">{stats.pending_count}</div>
        </div>

        <div className="stat-card" onClick={() => handleStatCardClick('approved_count')}>
          <div className="stat-label">Approved</div>
          <div className="stat-value">{stats.approved_count}</div>
        </div>

        <div className="stat-card" onClick={() => handleStatCardClick('rejected_count')}>
          <div className="stat-label">Rejected</div>
          <div className="stat-value">{stats.rejected_count}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Expenses by Category</h3>
          {stats.expenses_by_category.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {stats.expenses_by_category.map((item) => (
                <div 
                  key={item.category}
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '12px',
                    backgroundColor: 'var(--gray-50)',
                    borderRadius: 'var(--border-radius)',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onClick={() => handleStatCardClick('category', item.category)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--gray-100)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--gray-50)';
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                    </div>
                    <div style={{ fontSize: '14px', color: 'var(--gray-500)' }}>
                      {item.count} expense{item.count !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '18px' }}>
                    {formatCurrency(item.amount)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No expense categories to display</p>
            </div>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginTop: 0 }}>Expenses by Employee</h3>
          {stats.expenses_by_employee.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {stats.expenses_by_employee.slice(0, 8).map((item) => (
                <div 
                  key={item.employee_name}
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '12px',
                    backgroundColor: 'var(--gray-50)',
                    borderRadius: 'var(--border-radius)'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.employee_name}</div>
                    <div style={{ fontSize: '14px', color: 'var(--gray-500)' }}>
                      {item.count} expense{item.count !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '18px' }}>
                    {formatCurrency(item.amount)}
                  </div>
                </div>
              ))}
              {stats.expenses_by_employee.length > 8 && (
                <div style={{ textAlign: 'center', color: 'var(--gray-500)', fontSize: '14px' }}>
                  ... and {stats.expenses_by_employee.length - 8} more
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <p>No employee expenses to display</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}