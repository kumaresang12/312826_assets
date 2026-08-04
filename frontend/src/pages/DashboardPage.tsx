import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { DashboardResponse, ExpenseResponse } from '../types';
import { get_dashboard_data } from '../api-client';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_dashboard_data();
      setDashboard(data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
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

  const handleCategoryClick = (category: string) => {
    navigate(`/expenses?category=${category}`);
  };

  const handleStatusClick = (status: string) => {
    navigate(`/expenses?status=${status}`);
  };

  const columns: Column<ExpenseResponse>[] = [
    { key: 'expense_number', header: 'Number' },
    { key: 'description', header: 'Description' },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(Number(value)) },
    { key: 'expense_date', header: 'Date', render: (value) => formatDate(String(value)) },
    { key: 'category', header: 'Category', render: (value) => getCategoryBadge(String(value)) },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
  ];

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!dashboard) {
    return <div className="error-message">No dashboard data available</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your expense management</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card" onClick={() => handleStatusClick('draft')}>
          <div className="stat-value">{dashboard.draft_count}</div>
          <div className="stat-label">Draft Expenses</div>
        </div>
        
        <div className="stat-card" onClick={() => handleStatusClick('submitted')}>
          <div className="stat-value">{dashboard.pending_approval_count}</div>
          <div className="stat-label">Pending Approvals</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(dashboard.total_expenses)}</div>
          <div className="stat-label">Total Expenses</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(dashboard.pending_amount)}</div>
          <div className="stat-label">Pending Amount</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(dashboard.approved_amount)}</div>
          <div className="stat-label">Approved Amount</div>
        </div>
        
        <div className="stat-card">
          <div className="stat-value">{formatCurrency(dashboard.reimbursed_amount)}</div>
          <div className="stat-label">Reimbursed Amount</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Category Breakdown</h2>
        </div>
        <div className="category-breakdown">
          {dashboard.category_breakdown.map((item) => (
            <div key={item.category} className="category-item" onClick={() => handleCategoryClick(item.category)}>
              <div className="category-item-name">
                {item.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              </div>
              <div className="category-item-amount">{formatCurrency(item.amount)}</div>
              <div className="category-item-count">{item.count} expenses</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Expenses</h2>
          <button className="btn btn-secondary" onClick={() => navigate('/expenses')}>
            View All
          </button>
        </div>
        <DataTable
          data={dashboard.recent_expenses}
          columns={columns}
          loading={false}
          emptyMessage="No recent expenses found."
        />
      </div>
    </div>
  );
}