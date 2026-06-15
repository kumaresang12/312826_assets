import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_loan_status_history } from '../api-client';
import type { LoanStatusHistoryResponse } from '../types';
import DataTable from '../components/DataTable';

export default function StatusHistoryPage() {
  const { loanId } = useParams<{ loanId: string }>();
  const navigate = useNavigate();
  const [history, setHistory] = useState<LoanStatusHistoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!loanId) return;
      try {
        const data = await get_loan_status_history(loanId);
        setHistory(Array.isArray(data) ? data : [data]);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [loanId]);

  const columns = [
    { key: 'id' as keyof LoanStatusHistoryResponse, header: 'ID' },
    { key: 'old_status' as keyof LoanStatusHistoryResponse, header: 'Old Status' },
    { key: 'new_status' as keyof LoanStatusHistoryResponse, header: 'New Status' },
    { key: 'changed_at' as keyof LoanStatusHistoryResponse, header: 'Changed At' },
    { key: 'changed_by' as keyof LoanStatusHistoryResponse, header: 'Changed By' },
  ];

  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="page">
      <div className="page-header">
        <button onClick={() => navigate(-1)} className="btn btn-secondary">Back</button>
        <h1>Loan Status History</h1>
      </div>
      {history.length === 0 ? <p>No status history found.</p> : (
        <DataTable data={history} columns={columns} />
      )}
    </div>
  );
}