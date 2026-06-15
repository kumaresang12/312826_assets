import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_disbursements, create_disbursement } from '../api-client';
import type { DisbursementResponse, DisbursementListParams, DisbursementCreate, DisbursementStatus, DisbursementChannel } from '../types';
import { DISBURSEMENT_STATUS_OPTIONS, DISBURSEMENT_CHANNEL_OPTIONS } from '../types';
const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';
const getStatusPill = (status: DisbursementStatus) => {
  const colors: Record<DisbursementStatus, string> = { pending: 'pill-gray', scheduled: 'pill-blue', processing: 'pill-yellow', completed: 'pill-green', failed: 'pill-red', reversed: 'pill-purple' };
  return <span className={`pill ${colors[status]}`}>{status}</span>;
};
export default function DisbursementsPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<DisbursementResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DisbursementListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [form, setForm] = useState<DisbursementCreate>({ application_id: '', channel: 'neft', beneficiary_account_number: '', beneficiary_ifsc: '', beneficiary_name: '' });
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_disbursements({ ...filters, page, page_size: 20 });
      setData(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [filters, page]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_disbursement(form);
      setToast({ type: 'success', message: 'Disbursement created' });
      setShowModal(false);
      setForm({ application_id: '', channel: 'neft', beneficiary_account_number: '', beneficiary_ifsc: '', beneficiary_name: '' });
      loadData();
    } catch (e) {
      setToast({ type: 'error', message: (e as Error).message });
    } finally {
      setSubmitting(false);
    }
  };
  const columns: Column<DisbursementResponse>[] = [
    { key: 'disbursement_reference', header: 'Reference' },
    { key: 'application_id', header: 'Application', render: v => String(v).slice(0, 8) + '...' },
    { key: 'amount', header: 'Amount', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'channel', header: 'Channel', render: v => String(v).toUpperCase() },
    { key: 'status', header: 'Status', render: v => getStatusPill(v as DisbursementStatus) },
    { key: 'scheduled_date', header: 'Scheduled', render: v => formatDate(v as string | null) },
    { key: 'processed_date', header: 'Processed', render: v => formatDate(v as string | null) },
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Disbursements</h1><p className="page-subtitle">{total.toLocaleString()} disbursements</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Disbursement</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DisbursementStatus || undefined })}>
            <option value="">All</option>
            {DISBURSEMENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Channel</label>
          <select className="select" value={filters.channel || ''} onChange={e => setFilters({ ...filters, channel: e.target.value as DisbursementChannel || undefined })}>
            <option value="">All</option>
            {DISBURSEMENT_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input type="date" className="input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value || undefined })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input type="date" className="input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value || undefined })} />
        </div>
        <div className="filter-group" style={{ alignSelf: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={() => { setFilters({}); setPage(1); }}>Reset</button>
        </div>
      </div>
      <DataTable data={data} columns={columns} loading={loading} onRowClick={row => navigate(`/disbursements/${row.id}`)} emptyMessage="No disbursements found" />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Page {page} of {totalPages}</span>
          <div className="pagination-controls">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">New Disbursement</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width"><label className="form-label">Application ID <span className="required">*</span></label><input className="input" placeholder="UUID" value={form.application_id} onChange={e => setForm({ ...form, application_id: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Channel <span className="required">*</span></label><select className="select" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value as DisbursementChannel })}>{DISBURSEMENT_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c.toUpperCase()}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Scheduled Date</label><input type="date" className="input" value={form.scheduled_date || ''} onChange={e => setForm({ ...form, scheduled_date: e.target.value || undefined })} /></div>
                <div className="form-group"><label className="form-label">Account Number <span className="required">*</span></label><input className="input" value={form.beneficiary_account_number} onChange={e => setForm({ ...form, beneficiary_account_number: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">IFSC Code <span className="required">*</span></label><input className="input" placeholder="ABCD0123456" value={form.beneficiary_ifsc} onChange={e => setForm({ ...form, beneficiary_ifsc: e.target.value.toUpperCase() })} /></div>
                <div className="form-group full-width"><label className="form-label">Beneficiary Name <span className="required">*</span></label><input className="input" value={form.beneficiary_name} onChange={e => setForm({ ...form, beneficiary_name: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.application_id || !form.beneficiary_account_number}>{submitting ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast toast-${toast.type}`}>{toast.message}</div>}
    </div>
  );
}