import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_payments, download_receipt } from '../api-client';
import type { PaymentResponse, PaymentListParams, PaymentStatus, PaymentSummary } from '../types';
import { PAYMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(amount: number): string { return '₹' + amount.toLocaleString('en-IN'); }
function formatDate(dateStr: string | null): string { if (!dateStr) return '-'; return new Date(dateStr).toLocaleDateString('en-IN'); }
function getStatusPill(status: PaymentStatus): string { const map: Record<PaymentStatus, string> = { paid: 'pill-green', pending: 'pill-yellow', overdue: 'pill-red', bounced: 'pill-red' }; return map[status]; }
export default function PaymentsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<PaymentResponse[]>([]);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [filters, setFilters] = useState<PaymentListParams>({ loan_id: id || '', page: 1, page_size: 20 });
  const [dateRange, setDateRange] = useState('');
  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const params = { ...filters, loan_id: id };
      if (dateRange === 'last_6_months') {
        const d = new Date();
        d.setMonth(d.getMonth() - 6);
        params.from_date = d.toISOString().split('T')[0];
      } else if (dateRange === 'last_1_year') {
        const d = new Date();
        d.setFullYear(d.getFullYear() - 1);
        params.from_date = d.toISOString().split('T')[0];
      }
      const res = await list_payments(params);
      setData(res.items);
      setTotal(res.total);
      setSummary(res.summary);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, [id, filters, dateRange]);
  const handleDownloadReceipt = async (paymentId: string) => {
    setDownloading(paymentId);
    try {
      const res = await download_receipt(paymentId);
      window.open(res.download_url, '_blank');
    } catch (e) { setToast((e as Error).message); }
    finally { setDownloading(null); }
  };
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const columns: Column<PaymentResponse>[] = [
    { key: 'emi_number', header: 'EMI #' },
    { key: 'due_date', header: 'Due Date', render: v => formatDate(v as string) },
    { key: 'payment_date', header: 'Payment Date', render: v => formatDate(v as string | null) },
    { key: 'emi_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'principal_paid', header: 'Principal', render: v => formatCurrency(v as number) },
    { key: 'interest_paid', header: 'Interest', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPill(v as PaymentStatus)}`}>{String(v)}</span> },
    { key: 'id', header: 'Actions', render: (_, row) => row.status === 'paid' ? (
      <button className="btn btn-sm btn-secondary" onClick={() => handleDownloadReceipt(row.id)} disabled={downloading === row.id}>
        {downloading === row.id ? '...' : 'Receipt'}
      </button>
    ) : null }
  ];
  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/loans/${id}`)}>← Back</button>
          <h1 className="page-title">Payment History</h1>
        </div>
      </div>
      {summary && (
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-label">Total Paid</div><div className="stat-value success">{formatCurrency(summary.total_paid)}</div></div>
          <div className="stat-card"><div className="stat-label">Principal Paid</div><div className="stat-value">{formatCurrency(summary.principal_paid)}</div></div>
          <div className="stat-card"><div className="stat-label">Interest Paid</div><div className="stat-value">{formatCurrency(summary.interest_paid)}</div></div>
          <div className="stat-card"><div className="stat-label">Next EMI</div><div className="stat-value">{formatCurrency(summary.next_emi_amount)}<br /><span style={{ fontSize: '0.75rem', color: 'var(--gray-500)' }}>{formatDate(summary.next_emi_date)}</span></div></div>
        </div>
      )}
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as PaymentStatus || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {PAYMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Date Range</label>
          <select className="select" value={dateRange} onChange={e => { setDateRange(e.target.value); setFilters({ ...filters, page: 1 }); }}>
            <option value="">All Time</option>
            <option value="last_6_months">Last 6 Months</option>
            <option value="last_1_year">Last 1 Year</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error-text">{error}</div> : (
          <>
            <DataTable data={data} columns={columns} emptyMessage="No payments found." />
            {total > 0 && (
              <div className="pagination">
                <span className="pagination-info">Showing {data.length} of {total} payments</span>
                <div className="pagination-buttons">
                  <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                  <button className="btn btn-sm btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}