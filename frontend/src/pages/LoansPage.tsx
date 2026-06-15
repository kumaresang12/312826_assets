import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_loans } from '../api-client';
import type { LoanResponse, LoanListParams } from '../types';
import DataTable from '../components/DataTable';

export default function LoansPage() {
  const navigate = useNavigate();
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanListParams>({});

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_loans(filters);
      setLoans(data.items || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [filters]);

  const columns = [
    { key: 'id' as keyof LoanResponse, header: 'ID' },
    { key: 'customer_id' as keyof LoanResponse, header: 'Customer ID' },
    { key: 'loan_amount' as keyof LoanResponse, header: 'Amount' },
    { key: 'interest_rate' as keyof LoanResponse, header: 'Rate' },
    { key: 'tenure_months' as keyof LoanResponse, header: 'Tenure' },
    { key: 'status' as keyof LoanResponse, header: 'Status' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Loans</h1>
      </div>
      <div className="filters">
        <input placeholder="Customer ID" value={filters.customer_id || ''} onChange={e => setFilters({ ...filters, customer_id: e.target.value })} />
        <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as LoanListParams['status'] || undefined })}>
          <option value="">All Status</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="CLOSED">CLOSED</option>
          <option value="DEFAULTED">DEFAULTED</option>
          <option value="WRITTEN_OFF">WRITTEN_OFF</option>
        </select>
      </div>
      {loans.length === 0 ? <p>No loans found.</p> : (
        <DataTable data={loans} columns={columns} onRowClick={(l) => navigate(`/loans/${l.id}`)} />
      )}
    </div>
  );
}