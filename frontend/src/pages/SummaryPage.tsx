import React, { useState, useEffect } from 'react';
import { 
  ExpenseSummaryResponse, 
  ExpenseSummaryParams,
  EXPENSE_STATUS_OPTIONS,
  EXPENSE_CATEGORY_OPTIONS
} from '../types';
import { get_expense_summary } from '../api-client';

function SummaryPage() {
  const [summary, setSummary] = useState<ExpenseSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExpenseSummaryParams>({});
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  const loadSummary = async (params: ExpenseSummaryParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_expense_summary(params);
      setSummary(response);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params: ExpenseSummaryParams = {
      ...filters
    };
    if (selectedStatuses.length > 0) {
      params.status = selectedStatuses.join(',');
    }
    if (selectedCategories.length > 0) {
      params.category = selectedCategories.join(',');
    }
    loadSummary(params);
  }, [filters, selectedStatuses, selectedCategories]);

  const handleFilterChange = (key: keyof ExpenseSummaryParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleStatusChange = (status: string, checked: boolean) => {
    setSelectedStatuses(prev => 
      checked 
        ? [...prev, status]
        : prev.filter(s => s !== status)
    );
  };

  const handleCategoryChange = (category: string, checked: boolean) => {
    setSelectedCategories(prev => 
      checked 
        ? [...prev, category]
        : prev.filter(c => c !== category)
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      draft: 'var(--gray-500)',
      submitted: 'var(--primary)',
      approved: 'var(--success)',
      rejected: 'var(--danger)',
      needs_info: 'var(--warning)'
    };
    return colors[status] || 'var(--gray-500)';
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      travel: '#8b5cf6',
      meals: '#06b6d4',
      supplies: '#10b981',
      equipment: '#f59e0b',
      training: '#ef4444',
      other: '#6b7280'
    };
    return colors[category] || 'var(--gray-500)';
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Expense Reports</h1>
          <p className="page-subtitle">Summary and analytics</p>
        </div>
        <div className="loading">Loading summary data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Expense Reports</h1>
          <p className="page-subtitle">Summary and analytics</p>
        </div>
        <div className="error">{error}</div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expense Reports</h1>
        <p className="page-subtitle">Summary and analytics dashboard</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-control"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-control"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Status Filters</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {EXPENSE_STATUS_OPTIONS.map(status => (
              <label key={status} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  checked={selectedStatuses.includes(status)}
                  onChange={(e) => handleStatusChange(status, e.target.checked)}
                />
                {status.replace('_', ' ')}
              </label>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Category Filters</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {EXPENSE_CATEGORY_OPTIONS.map(category => (
              <label key={category} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(category)}
                  onChange={(e) => handleCategoryChange(category, e.target.checked)}
                />
                {category}
              </label>
            ))}
          </div>
        </div>
      </div>

      {summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{formatCurrency(summary.total_amount)}</div>
              <div className="stat-label">Total Amount</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{summary.total_count.toLocaleString()}</div>
              <div className="stat-label">Total Expenses</div>
            </div>
            <div className="stat-card">
              <div className="stat-value">
                {summary.total_count > 0 
                  ? formatCurrency(summary.total_amount / summary.total_count)
                  : formatCurrency(0)
                }
              </div>
              <div className="stat-label">Average Amount</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">By Status</h2>
              </div>
              <div className="card-body">
                {Object.entries(summary.by_status).map(([status, data]) => (
                  <div key={status} style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '0.75rem',
                    marginBottom: '0.5rem',
                    backgroundColor: 'var(--gray-50)',
                    borderRadius: 'var(--border-radius)',
                    borderLeft: `4px solid ${getStatusColor(status)}`
                  }}>
                    <div>
                      <div style={{ fontWeight: '500', textTransform: 'capitalize' }}>
                        {status.replace('_', ' ')}
                      </div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                        {data.count} expenses
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: '600' }}>
                        {formatCurrency(data.amount)}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                        {summary.total_amount > 0 
                          ? Math.round((data.amount / summary.total_amount) * 100)
                          : 0
                        }%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">By Category</h2>
              </div>
              <div className="card-body">
                {Object.entries(summary.by_category).map(([category, data]) => (
                  <div key={category} style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '0.75rem',
                    marginBottom: '0.5rem',
                    backgroundColor: 'var(--gray-50)',
                    borderRadius: 'var(--border-radius)',
                    borderLeft: `4px solid ${getCategoryColor(category)}`
                  }}>
                    <div>
                      <div style={{ fontWeight: '500', textTransform: 'capitalize' }}>
                        {category}
                      </div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>
                        {data.count} expenses
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: '600' }}>
                        {formatCurrency(data.amount)}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>
                        {summary.total_amount > 0 
                          ? Math.round((data.amount / summary.total_amount) * 100)
                          : 0
                        }%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default SummaryPage;