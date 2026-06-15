import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_loan_applications, create_loan_application, delete_loan_application, list_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreateRequest, LoanApplicationListParams, CustomerResponse } from '../types';
import { APPLICATION_STATUS_OPTIONS, CHANNEL_OPTIONS, LOAN_PURPOSE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<LoanApplicationListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<LoanApplicationCreateRequest>({ customer_id: '', requested_amount: 100000, tenure_months: 12, purpose: 'OTHER', channel: 'WEB' });
  const load = async () => {
    setLoading(true);
    try {
      const [res, cust] = await Promise.all([list_loan_applications(filters), list_customers({ page_size: 100 })]);
      setApplications(res.items);
      setTotalPages(res.pagination.total_pages);
      setCustomers(cust.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_loan_application(form);
      setShowModal(false);
      setToast('Application created');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Cancel this application?')) return;
    try { await delete_loan_application(id); setToast('Application cancelled'); load(); }
    catch (e) { setToast((e as Error).message); }
  };
  const formatCurrency = (n: number) => '₹' + n.toLocaleString('en-IN');
  const getStatusBadge = (s: string) => {
    const map: Record<string, string> = { DRAFT: 'badge-default', SUBMITTED: 'badge-info', UNDER_REVIEW: 'badge-warning', PENDING_DOCUMENTS: 'badge-warning', APPROVED: 'badge-success', REJECTED: 'badge-danger', CANCELLED: 'badge-default' };
    return map[s] || 'badge-default';
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'requested_amount', header: 'Amount', render: v => <span className="amount">{formatCurrency(Number(v))}</span> },
    { key: 'tenure_months', header: 'Tenure', render: v => `${v} mo` },
    { key: 'purpose', header: 'Purpose' },
    { key: 'channel', header: 'Channel' },
    { key: 'status', header: 'Status', render: v => <span className={`badge ${getStatusBadge(String(v))}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={e => { e.stopPropagation(); navigate(`/loan-applications/${row.id}`); }}>👁️</button>
        <button className="action-btn" onClick={e => { e.stopPropagation(); navigate(`/loan-applications/${row.id}/documents`); }}>📎</button>
        {row.status === 'DRAFT' && <button className="action-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Loan Applications</h1><p className="page-subtitle">Manage loan applications</p></div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ New Application</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label>Search</label><input className="filter-input" placeholder="App #, Name" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label>Status</label><select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as LoanApplicationListParams['status'] || undefined, page: 1 })}><option value="">All</option>{APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
        <div className="filter-group"><label>Channel</label><select className="filter-select" value={filters.channel || ''} onChange={e => setFilters({ ...filters, channel: e.target.value as LoanApplicationListParams['channel'] || undefined, page: 1 })}><option value="">All</option>{CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : <DataTable data={applications} columns={columns} />}
        <div className="pagination">
          <div className="pagination-info">Page {filters.page} of {totalPages}</div>
          <div className="pagination-buttons">
            <button className="pagination-btn" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
            <button className="pagination-btn" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">New Loan Application</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Customer</label><select className="form-select" value={form.customer_id} onChange={e => setForm({ ...form, customer_id: e.target.value })}><option value="">Select customer</option>{customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}</select></div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Amount (₹)</label><input className="form-input" type="number" value={form.requested_amount} onChange={e => setForm({ ...form, requested_amount: Number(e.target.value) })} min={10000} max={5000000} /></div>
                <div className="form-group"><label className="form-label required">Tenure (months)</label><input className="form-input" type="number" value={form.tenure_months} onChange={e => setForm({ ...form, tenure_months: Number(e.target.value) })} min={6} max={84} /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label className="form-label required">Purpose</label><select className="form-select" value={form.purpose} onChange={e => setForm({ ...form, purpose: e.target.value as LoanApplicationCreateRequest['purpose'] })}>{LOAN_PURPOSE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Channel</label><select className="form-select" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value as LoanApplicationCreateRequest['channel'] })}>{CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
              </div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate}>Create</button></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}