import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { get_loans, get_customers } from '../api-client'
import { LOAN_STATUS_OPTIONS, LOAN_TYPE_OPTIONS } from '../types'
import type { Loan, LoanListParams, Customer } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanListParams>({});
  const [selectedLoanTypes, setSelectedLoanTypes] = useState<string[]>([]);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    loadCustomers();
    const statusParam = searchParams.get('status');
    if (statusParam) {
      setFilters(prev => ({ ...prev, status: statusParam as any }));
    }
  }, [searchParams]);

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadCustomers = async () => {
    try {
      const data = await get_customers({ page_size: 1000 });
      setCustomers(data.data);
    } catch (e) {
      console.error('Failed to load customers:', e);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_loans(filters);
      setLoans(data.data);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoanTypeChange = (type: string, checked: boolean) => {
    const newTypes = checked
      ? [...selectedLoanTypes, type]
      : selectedLoanTypes.filter(t => t !== type);
    setSelectedLoanTypes(newTypes);
    setFilters(prev => ({ ...prev, loan_type: newTypes as any }));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN');
  };

  const getCustomerName = (customerId: string) => {
    const customer = customers.find(c => c.id === customerId);
    return customer ? customer.name : 'Unknown Customer';
  };

  const columns: Column<Loan>[] = [
    { key: 'loan_number', header: 'Loan #' },
    {
      key: 'customer_id',
      header: 'Customer',
      render: (value) => getCustomerName(value as string)
    },
    {
      key: 'loan_type',
      header: 'Type',
      render: (value) => String(value).toUpperCase()
    },
    {
      key: 'principal_amount',
      header: 'Principal',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'emi_amount',
      header: 'EMI',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'outstanding_balance',
      header: 'Outstanding',
      render: (value) => formatCurrency(value as number)
    },
    {
      key: 'next_emi_date',
      header: 'Next EMI',
      render: (value) => formatDate(value as string | null)
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`status-pill status-${value}`}>
          {String(value).toUpperCase()}
        </span>
      )
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button
          className="btn btn-sm btn-primary"
          onClick={() => navigate(`/loans/${row.id}`)}
        >
          View Details
        </button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
      </div>

      <div className="filter-bar">
        <div className="form-group">
          <label className="form-label">Customer</label>
          <select
            className="form-select"
            value={filters.customer_id || ''}
            onChange={e => setFilters(prev => ({ ...prev, customer_id: e.target.value }))}
          >
            <option value="">All Customers</option>
            {customers.map(customer => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-select"
            value={filters.status || ''}
            onChange={e => setFilters(prev => ({ ...prev, status: e.target.value as any }))}
          >
            <option value="">All Statuses</option>
            {LOAN_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Loan Type</label>
          <div className="checkbox-group">
            {LOAN_TYPE_OPTIONS.map(type => (
              <div key={type} className="checkbox-item">
                <input
                  type="checkbox"
                  id={`loan-type-${type}`}
                  checked={selectedLoanTypes.includes(type)}
                  onChange={e => handleLoanTypeChange(type, e.target.checked)}
                />
                <label htmlFor={`loan-type-${type}`}>
                  {type.toUpperCase()}
                </label>
              </div>
            ))}
          </div>
        </div>

        <button className="btn btn-secondary" onClick={loadData}>
          Refresh
        </button>
      </div>

      {loading && <div>Loading loans...</div>}
      {error && <div style={{ color: 'var(--danger-color)' }}>Error: {error}</div>}
      {!loading && !error && (
        <DataTable
          data={loans}
          columns={columns}
          emptyMessage="No loans found"
        />
      )}
    </div>
  );
}