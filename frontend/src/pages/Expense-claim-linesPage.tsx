import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_expense_claim_lines } from '../api-client';
import type { ExpenseClaimLineResponse, ExpenseClaimLineListParams, ValidationStatus } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ExpenseClaimLinesPage() {
  const [searchParams] = useSearchParams();
  const claimId = searchParams.get('expense_claim_id') || '';
  const [lines, setLines] = useState<ExpenseClaimLineResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<ExpenseClaimLineListParams>({ expense_claim_id: claimId });
  useEffect(() => { if (params.expense_claim_id) loadData(); }, [params]);
  const loadData = async () => {
    setLoading(true);
    try { const data = await list_expense_claim_lines(params); setLines(data.items); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  const getValidationPillClass = (status: ValidationStatus) => {
    const map: Record<ValidationStatus, string> = { PENDING: 'pill-gray', VALID: 'pill-green', INVALID: 'pill-red', REQUIRES_REVIEW: 'pill-yellow' };
    return map[status];
  };
  const columns: Column<ExpenseClaimLineResponse>[] = [
    { key: 'category_name', header: 'Category' },
    { key: 'description', header: 'Description' },
    { key: 'amount', header: 'Amount', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'expense_date', header: 'Date', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'merchant_name', header: 'Merchant', render: v => (v as string) || '-' },
    { key: 'validation_status', header: 'Validation', render: v => <span className={`pill ${getValidationPillClass(v as ValidationStatus)}`}>{v as string}</span> }
  ];
  if (!claimId) return <div className="empty-state"><p>No expense claim specified</p></div>;
  if (loading) return <div className="loading">Loading line items...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Expense Claim Lines</h1></div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Claim ID" value={params.expense_claim_id} onChange={e => setParams({ ...params, expense_claim_id: e.target.value })} />
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
      </div>
      <div className="card">
        {lines.length === 0 ? <div className="empty-state"><p>No line items found</p></div> : <DataTable data={lines} columns={columns} keyField="id" />}
      </div>
    </div>
  );
}