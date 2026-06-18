import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_disbursements, get_disbursement } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DisbursementResponse, DisbursementListParams, DisbursementStatus } from '../types';
import { DISBURSEMENT_STATUS_OPTIONS } from '../types';
export default function DisbursementsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [disbursements, setDisbursements] = useState<DisbursementResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DisbursementListParams>({ status: searchParams.get('status') as DisbursementStatus || undefined });
  const [showDetail, setShowDetail] = useState<DisbursementResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [filters, page]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_disbursements({ ...filters, page, page_size: 20 });
      setDisbursements(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const viewDetail = async (id: string) => {
    try {
      const data = await get_disbursement(id);
      setShowDetail(data);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (val: number) => '$' + val.toLocaleString('en-US', { minimumFractionDigits: 2 });
  const formatDate = (val: string) => new Date(val).toLocaleDateString('en-US');
  const getStatusPill = (status: DisbursementStatus) => {
    const styles: Record<DisbursementStatus, string> = { pending: 'pill-yellow', processing: 'pill-blue', completed: 'pill-green', failed: 'pill-red' };
    return <span className={`pill ${styles[status]}`}>{status}</span>;
  };
  const columns: Column<DisbursementResponse>[] = [
    { key: 'applicant_name', header: 'Applicant' },
    { key: 'disbursement_amount', header: 'Amount', render: v => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as DisbursementStatus) },
    { key: 'scheduled_date', header: 'Scheduled', render: v => formatDate(v as string) },
    { key: 'completed_at', header: 'Completed', render: v => v ? formatDate(v as string) : '-' },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <button className="btn btn-sm btn-secondary" onClick={() => viewDetail(row.id)}>View</button>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Disbursements</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <span className="filter-label">Status</span>
          <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as DisbursementStatus || undefined })); setPage(1); }}>
            <option value="">All</option>
            {DISBURSEMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable data={disbursements} columns={columns} loading={loading} emptyMessage="No disbursements found." />
        {totalPages > 1 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-buttons">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Disbursement Details</h2>
              <button className="modal-close" onClick={() => setShowDetail(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="detail-row"><span className="detail-label">Applicant</span><span className="detail-value">{showDetail.applicant_name}</span></div>
              <div className="detail-row"><span className="detail-label">Amount</span><span className="detail-value">{formatCurrency(showDetail.disbursement_amount)}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span>{getStatusPill(showDetail.status)}</div>
              <div className="detail-row"><span className="detail-label">Bank Account</span><span className="detail-value">••••{showDetail.bank_account_last_four}</span></div>
              <div className="detail-row"><span className="detail-label">Scheduled</span><span className="detail-value">{formatDate(showDetail.scheduled_date)}</span></div>
              <div className="detail-row"><span className="detail-label">First Payment Due</span><span className="detail-value">{formatDate(showDetail.first_payment_due_date)}</span></div>
              {showDetail.completed_at && <div className="detail-row"><span className="detail-label">Completed</span><span className="detail-value">{formatDate(showDetail.completed_at)}</span></div>}
              {showDetail.stripe_transfer_id && <div className="detail-row"><span className="detail-label">Transfer ID</span><span className="detail-value">{showDetail.stripe_transfer_id}</span></div>}
              {showDetail.failure_reason && <div className="detail-row"><span className="detail-label">Failure Reason</span><span className="detail-value" style={{ color: 'var(--danger)' }}>{showDetail.failure_reason}</span></div>}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowDetail(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => { setShowDetail(null); navigate(`/applications/${showDetail.application_id}`); }}>View Application</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast error">{toast}</div>}
    </div>
  );
}