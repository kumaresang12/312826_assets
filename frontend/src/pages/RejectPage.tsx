import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  ExpenseResponse, 
  ExpenseListParams,
  EXPENSE_CATEGORY_OPTIONS
} from '../types';
import { get_expenses } from '../api-client';

function RejectPage() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExpenseListParams>({ status: 'rejected' });

  const loadExpenses = async (params: ExpenseListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_expenses(params);
      setExpenses(response.expenses);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof ExpenseListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const getCategoryBadge = (category: string) => {
    return (
      <span className="category-badge">
        {category}
      </span>
    );
  };

  const columns: Column<ExpenseResponse>[] = [
    {
      key: 'employee_name',
      header: 'Employee',
      render: (value) => <span>{value || 'Unknown'}</span>
    },
    {
      key: 'reference_number',
      header: 'Reference',
      render: (value) => <span>{value || 'N/A'}</span>
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => <span>{formatDate(value as string)}</span>
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => getCategoryBadge(value as string)
    },
    {
      key: 'description',
      header: 'Description'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value, row) => <span>{formatCurrency(value as number, row.currency)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(value as string)
    },
    {
      key: 'receipts',
      header: 'Receipts',
      render: (value) => {
        const receipts = value as ExpenseResponse['receipts'];
        return <span>{receipts.length > 0 ? `${receipts.length} file(s)` : 'None'}</span>;
      }
    },
    {
      key: 'rejection_reason',
      header: 'Rejection Reason',
      render: (value) => <span>{value || 'N/A'}</span>
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{formatDate(value as string)}</span>
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Rejected Expenses</h1>
        <p className="page-subtitle">View all rejected expense reports</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Category</label>
          <select
            className="form-control form-select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Employee ID</label>
          <input
            type="text"
            className="form-control"
            value={filters.employee_id || ''}
            onChange={(e) => handleFilterChange('employee_id', e.target.value)}
            placeholder="Employee UUID"
          />
        </div>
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
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Rejected Expenses</h2>
        </div>
        <div className="card-body">
          <DataTable
            data={expenses}
            columns={columns}
            loading={loading}
            error={error}
          />
        </div>
      </div>
    </div>
  );
}

export default RejectPage;