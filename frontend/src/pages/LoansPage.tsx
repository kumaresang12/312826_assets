import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { get_loans } from '../api-client';
import type { LoanResponse, LoanListParams } from '../types';

export default function LoansPage() {
  const navigate = useNavigate();
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanListParams>({});

  const loadLoans = async (params: LoanListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_loans(params);
      setLoans(data.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLoans(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof LoanListParams, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN')}`;
  const formatDate = (dateStr: string | null) => 
    dateStr ? new Date(dateStr).toLocaleDateString('en-IN') : '-';

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status.toLowerCase().replace('_', '-')}`}>
      {status}
    </span>
  );

  const columns: Column<LoanResponse>[] = [
    { key: 'loan_number', header: 'Loan #' },
    { key: 'customer_name', header: 'Customer' },
    { 
      key: 'principal_amount', 
      header: 'Principal Amount',
      render: (value) => formatCurrency(value as number)
    },
    { 
      key: 'monthly_emi', 
      header: 'Monthly EMI',
      render: (value) => formatCurrency(value as number)
    },
    { 
      key: 'outstanding_balance', 
      header: 'Outstanding Balance',
      render: (value) => formatCurrency(value as number)
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => getStatusPill(value as string)
    },
    { 
      key: 'next_due_date', 
      header: 'Next Due Date',
      render: (value) => formatDate(value as string | null)
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button 
            className="action-btn btn-primary"
            onClick={() => navigate(`/loans/${row.id}`)}
          >
            View Details
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Active Loans</h1>
        <button 
          className="refresh-btn"
          onClick={() => loadLoans(filters)}
          title="Refresh"
        >
          ↻
        </button>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            <option value="ACTIVE">Active</option>
            <option value="PAID_OFF">Paid Off</option>
            <option value="DEFAULTED">Defaulted</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Customer Name</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search by customer name"
            value={filters.customer_name || ''}
            onChange={(e) => handleFilterChange('customer_name', e.target.value)}
          />
        </div>
      </div>

      <DataTable
        data={loans}
        columns={columns}
        loading={loading}
        error={error}
        emptyMessage="No loans found"
      />
    </div>
  );
}