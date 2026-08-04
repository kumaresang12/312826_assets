import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { ReportResponse, ExpenseResponse, PersonalReportParams } from '../types';
import { get_personal_report } from '../api-client';
import { CATEGORY_OPTIONS } from '../types';

export default function PersonalPage() {
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<PersonalReportParams>({});

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_personal_report(filters);
      setReport(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const exportToCsv = () => {
    if (!report) return;
    
    const headers = ['Number', 'Description', 'Amount', 'Date', 'Category', 'Merchant', 'Project', 'Status'];
    const rows = report.expenses.map(expense => [
      expense.expense_number,
      expense.description,
      expense.amount.toString(),
      expense.expense_date,
      expense.category,
      expense.merchant || '',
      expense.project_name || '',
      expense.status,
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'personal-expense-report.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );

  const getCategoryBadge = (category: string) => (
    <span className={`category-badge category-${category}`}>
      {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
    </span>
  );

  const columns: Column<ExpenseResponse>[] = [
    { key: 'expense_number', header: 'Number' },
    { key: 'description', header: 'Description' },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(Number(value)) },
    { key: 'expense_date', header: 'Date', render: (value) => formatDate(String(value)) },
    { key: 'category', header: 'Category', render: (value) => getCategoryBadge(String(value)) },
    { key: 'merchant', header: 'Merchant' },
    { key: 'project_name', header: 'Project' },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Personal Reports</h1>
        <p className="page-subtitle">View and export your personal expense reports</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input
            type="date"
            className="input"
            value={filters.start_date || ''}
            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input
            type="date"
            className="input"
            value={filters.end_date || ''}
            onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value as any })}
          >
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>
                {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        <button className="btn btn-primary" onClick={exportToCsv} disabled={!report || report.expenses.length === 0}>
          Export CSV
        </button>
      </div>

      {report && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{report.total_count}</div>
            <div className="stat-label">Total Expenses</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-value">{formatCurrency(report.total_amount)}</div>
            <div className="stat-label">Total Amount</div>
          </div>
        </div>
      )}

      {report && report.category_totals.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Category Totals</h2>
          </div>
          <div className="category-breakdown">
            {report.category_totals.map((item) => (
              <div key={item.category} className="category-item">
                <div className="category-item-name">
                  {item.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </div>
                <div className="category-item-amount">{formatCurrency(item.amount)}</div>
                <div className="category-item-count">{item.count} expenses</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {report && report.status_totals.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Status Totals</h2>
          </div>
          <div className="category-breakdown">
            {report.status_totals.map((item) => (
              <div key={item.status} className="category-item">
                <div className="category-item-name">
                  {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                </div>
                <div className="category-item-amount">{formatCurrency(item.amount)}</div>
                <div className="category-item-count">{item.count} expenses</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <DataTable
        data={report?.expenses || []}
        columns={columns}
        loading={loading}
        emptyMessage="No expenses found for the selected criteria."
      />
    </div>
  );
}