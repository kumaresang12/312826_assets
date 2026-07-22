import React, { useState, useEffect } from 'react';
import type { ExpenseSummaryResponse, CategoryBreakdownResponse, CategoryResponse, ReportPeriod, ExportFormat } from '../types';
import { get_expense_summary, get_category_breakdown, get_categories, export_expenses } from '../api-client';
import { REPORT_PERIOD_OPTIONS, EXPORT_FORMAT_OPTIONS } from '../types';

export default function ExportPage() {
  const [summary, setSummary] = useState<ExpenseSummaryResponse | null>(null);
  const [breakdown, setBreakdown] = useState<CategoryBreakdownResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    period: 'month' as ReportPeriod,
    date_from: '',
    date_to: '',
  });
  const [exportFilters, setExportFilters] = useState({
    format: 'csv' as ExportFormat,
    date_from: '',
    date_to: '',
    category_id: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadReports = async () => {
    try {
      setLoading(true);
      const [summaryRes, breakdownRes] = await Promise.all([
        get_expense_summary(filters),
        get_category_breakdown(filters),
      ]);
      setSummary(summaryRes);
      setBreakdown(breakdownRes);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await get_categories();
      setCategories(response);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadReports();
  }, [filters]);

  const handleFilterChange = (key: keyof typeof filters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
    }));
  };

  const handleExport = async () => {
    try {
      const blob = await export_expenses(exportFilters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses.${exportFilters.format}`;
      a.click();
      URL.revokeObjectURL(url);
      setToast('Export completed successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reports & Export</h1>
        <p className="page-subtitle">View analytics and export your data</p>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div className="card-header">
          <h2 className="card-title">Report Filters</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Period</label>
              <select
                className="form-select"
                value={filters.period}
                onChange={(e) => handleFilterChange('period', e.target.value)}
              >
                {REPORT_PERIOD_OPTIONS.map(period => (
                  <option key={period} value={period}>
                    {period.charAt(0).toUpperCase() + period.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_from}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input
                type="date"
                className="form-input"
                value={filters.date_to}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner" />
        </div>
      ) : (
        <>
          {summary && (
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-value">${summary.total_expenses.toFixed(2)}</div>
                <div className="stat-label">Total Expenses</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{summary.expense_count}</div>
                <div className="stat-label">Number of Expenses</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">${summary.average_expense.toFixed(2)}</div>
                <div className="stat-label">Average Expense</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">
                  {summary.period_start} - {summary.period_end}
                </div>
                <div className="stat-label">Report Period</div>
              </div>
            </div>
          )}

          {breakdown && (
            <div className="card" style={{ marginBottom: '2rem' }}>
              <div className="card-header">
                <h2 className="card-title">Category Breakdown</h2>
              </div>
              <div className="card-content">
                {breakdown.breakdown.length === 0 ? (
                  <div className="empty-state">
                    <p>No expense data for the selected period.</p>
                  </div>
                ) : (
                  <div>
                    {breakdown.breakdown.map(item => (
                      <div key={item.category.id} style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '1rem 0',
                        borderBottom: '1px solid var(--border)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div
                            style={{
                              width: '16px',
                              height: '16px',
                              backgroundColor: item.category.color,
                              borderRadius: '50%',
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: '500' }}>{item.category.name}</div>
                            <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                              {item.expense_count} expenses
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: '600' }}>${item.total_amount.toFixed(2)}</div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                            {item.percentage.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Export Data</h2>
        </div>
        <div className="card-content">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Format</label>
              <select
                className="form-select"
                value={exportFilters.format}
                onChange={(e) => setExportFilters(prev => ({ 
                  ...prev, 
                  format: e.target.value as ExportFormat 
                }))}
              >
                {EXPORT_FORMAT_OPTIONS.map(format => (
                  <option key={format} value={format}>
                    {format.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={exportFilters.category_id}
                onChange={(e) => setExportFilters(prev => ({ 
                  ...prev, 
                  category_id: e.target.value 
                }))}
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">From Date</label>
              <input
                type="date"
                className="form-input"
                value={exportFilters.date_from}
                onChange={(e) => setExportFilters(prev => ({ 
                  ...prev, 
                  date_from: e.target.value 
                }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date</label>
              <input
                type="date"
                className="form-input"
                value={exportFilters.date_to}
                onChange={(e) => setExportFilters(prev => ({ 
                  ...prev, 
                  date_to: e.target.value 
                }))}
              />
            </div>
            <div style={{ alignSelf: 'end' }}>
              <button
                onClick={handleExport}
                className="btn btn-primary"
              >
                Export Report
              </button>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button
            style={{ float: 'right', background: 'none', border: 'none' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}