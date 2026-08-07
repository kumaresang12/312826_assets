import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_approvals } from '../api-client';
import type { ApprovalResponse, ApprovalListParams, ApprovalStatus } from '../types';
import { APPROVAL_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ApprovalsPage() {
  const navigate = useNavigate();
  const [approvals, setApprovals] = useState<ApprovalResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApprovalListParams>({});
  const [total, setTotal] = useState(0);
  useEffect(() => { loadData(); }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try { const data = await list_approvals(filters); setApprovals(data.items); setTotal(data.total); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const formatCurrency = (amount: number, currency = 'USD') => `${currency} ${amount.toFixed(2)}`;
  const getApprovalPillClass = (status: ApprovalStatus) => {
    const map: Record<ApprovalStatus, string> = { PENDING: 'pill-yellow', APPROVED: 'pill-green', REJECTED: 'pill-red' };
    return map[status];
  };
  const columns: Column<ApprovalResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'claimant_name', header: 'Claimant' },
    { key: 'total_amount', header: 'Amount', render: (v, row) => <span className="amount">{formatCurrency(v as number, row.currency)}</span> },
    { key: 'approval_level', header: 'Level' },
    { key: 'due_date', header: 'Due Date', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'is_overdue', header: 'Overdue', render: v => v ? <span className="badge-overdue">OVERDUE</span> : null },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getApprovalPillClass(v as ApprovalStatus)}`}>{v as string}</span> }
  ];
  if (loading && approvals.length === 0) return <div className="loading">Loading approvals...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Approvals</h1></div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ApprovalStatus || undefined })}>
          <option value="">All Statuses</option>
          {APPROVAL_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
        <span style={{ marginLeft: 'auto', color: 'var(--color-text-muted)' }}>{total} approvals</span>
      </div>
      <div className="card">
        {approvals.length === 0 ? <div className="empty-state"><p>No approvals pending</p></div> : <DataTable data={approvals} columns={columns} keyField="id" onRowClick={row => navigate(`/approvals/${row.id}`)} />}
      </div>
    </div>
  );
}