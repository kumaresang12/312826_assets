import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_disbursements, get_disbursement } from '../api-client';
import type { DisbursementResponse, DisbursementListParams, DisbursementStatus } from '../types';
import { DISBURSEMENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatCurrency = (v: number) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');
export default function DisbursementsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DisbursementResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DisbursementListParams>({ status: undefined, page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [selected, setSelected] = useState<DisbursementResponse | null>(null);
  const loadData = async (f: DisbursementListParams) => {
    setLoading(true);
    try { const res = await list_disbursements(f); setData(res.items); setTotal(res.total); }
    catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleRowClick = async (r: DisbursementResponse) => {
    try { const d = await get_disbursement(r.id); setSelected(d); }
    catch (e) { setToast({ type: 'error', message: (e as Error).message }); }
  };
  const columns: Column<DisbursementResponse>[] = [
    { key: 'disbursement_number', header: 'Disb #' },
    { key: 'applicant_name', header: 'Applicant' },
    { key: 'amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => <span className={`status-pill status-${v}`}>{v as string}</span> },
    { key: 'scheduled_date', header: 'Scheduled', render: v => formatDate(v as string) },
    { key: 'first_payment_due', header: 'First Payment', render: v => formatDate(v as string) },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Disbursements</h1>
        <button className="btn btn-secondary btn-icon" onClick={() => loadData(filters)} title="Refresh">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
        </button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label>Status</label>
          <select className="select" value={filters.status ?? ''} onChange={e => setFilters({ ...filters, status: (e.target.value as DisbursementStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {DISBURSEMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <>
            <DataTable columns={columns} data={data} onRowClick={handleRowClick} emptyMessage="No disbursements found" />
            <div className="pagination">
              <div className="pagination-info">Showing {data.length} of {total}</div>
              <div className="pagination-buttons">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages || totalPages === 0} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Disbursement {selected.disbursement_number}</h3>
              <button className="modal-close" onClick={() => setSelected(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-item"><span className="detail-label">Applicant</span><span className="detail-value">{selected.applicant_name}</span></div>
              <div className="detail-item"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(selected.amount)}</span></div>
              <div className="detail-item"><span className="detail-label">Status</span><span className="detail-value"><span className={`status-pill status-${selected.status}`}>{selected.status}</span></span></div>
              <div className="detail-item"><span className="detail-label">Bank Account</span><span className="detail-value">****{selected.bank_account_last_four}</span></div>
              <div className="detail-item"><span className="detail-label">Scheduled</span><span className="detail-value">{formatDate(selected.scheduled_date)}</span></div>
              <div className="detail-item"><span className="detail-label">First Payment Due</span><span className="detail-value">{formatDate(selected.first_payment_due)}</span></div>
              {selected.completed_at && <div className="detail-item"><span className="detail-label">Completed</span><span className="detail-value">{new Date(selected.completed_at).toLocaleString()}</span></div>}
              {selected.failure_reason && <div className="detail-item"><span className="detail-label">Failure Reason</span><span className="detail-value" style={{ color: 'var(--danger)' }}>{selected.failure_reason}</span></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}