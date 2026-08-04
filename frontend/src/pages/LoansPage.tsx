import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import { get_loans } from '../api-client';
import type { LoanResponse, LoanListParams, LoanType, LoanStatus } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS } from '../types';

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<LoanListParams>({
    search: searchParams.get('search') || '',
    loan_type: (searchParams.get('loan_type') as LoanType) || undefined,
    status: (searchParams.get('status') as LoanStatus) || undefined,
  });

  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: LoanListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const data = await get_loans(params);
      setLoans(data.loans);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const updateFilters = (newFilters: Partial<LoanListParams>) => {
    const updated = { ...filters, ...newFilters };
    setFilters(updated);

    const params = new URLSearchParams();
    Object.entries(updated).forEach(([key, value]) => {
      if (value && value !== '') {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      updateFilters({ search: value });
    }, 300));
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '-';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-IN');
  };

  const columns = [
    { key: 'loan_number' as keyof LoanResponse, header: 'Loan No.' },
    { key: 'customer_name' as keyof LoanResponse, header: 'Customer' },
    {
      key: 'loan_type' as keyof LoanResponse,
      header: 'Loan Type',
      render: (value: LoanResponse[keyof LoanResponse]) => (
        <span className="pill pill-verified">{String(value)}</span>
      ),
    },
    {
      key: 'principal_amount' as keyof LoanResponse,
      header: 'Principal',
      render: (value: LoanResponse[keyof LoanResponse]) => formatCurrency(value as number),
    },
    {
      key: 'outstanding_balance' as keyof LoanResponse,
      header: 'Outstanding',
      render: (value: LoanResponse[keyof LoanResponse]) => formatCurrency(value as number),
    },
    {
      key: 'next_due_date' as keyof LoanResponse,
      header: 'Next Due',
      render: (value: LoanResponse[keyof LoanResponse]) => formatDate(value as string),
    },
    {
      key: 'status' as keyof LoanResponse,
      header: 'Status',
      render: (value: LoanResponse[keyof LoanResponse]) => (
        <span className={`pill pill-${value}`}>{String(value)}</span>
      ),
    },
    {
      key: 'id' as keyof LoanResponse,
      header: 'Actions',
      render: (value: LoanResponse[keyof LoanResponse], row: LoanResponse) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-sm btn-primary" onClick={() => navigate(`/loans/${row.id}`)}>
            View Details
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="topbar">
        <h1 className="page-title">Loans</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Loan List</h2>
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>
            Refresh
          </button>
        </div>

        <div className="card-content">
          <div className="filters">
            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input
                type="text"
                className="input"
                placeholder="Search loans..."
                defaultValue={filters.search}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
            </div>

            <div className="filter-group">
              <label className="filter-label">Loan Type</label>
              <select
                className="select"
                value={filters.loan_type || ''}
                onChange={(e) => updateFilters({ loan_type: e.target.value as LoanType || undefined })}
              >
                <option value="">All</option>
                {LOAN_TYPE_OPTIONS.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Status</label>
              <select
                className="select"
                value={filters.status || ''}
                onChange={(e) => updateFilters({ status: e.target.value as LoanStatus || undefined })}
              >
                <option value="">All</option>
                {LOAN_STATUS_OPTIONS.map(status => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          {error && <div className="error">Error: {error}</div>}

          <DataTable
            data={loans}
            columns={columns}
            loading={loading}
            emptyMessage="No loans found."
          />
        </div>
      </div>
    </div>
  );
}