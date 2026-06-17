import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_loan_applications, create_loan_application, update_loan_application, delete_loan_application, list_borrowers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, BorrowerResponse, LoanType, LoanStatus } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('en-US');
}
function getLoanStatusPill(status: string) {
  const map: Record<string, string> = { draft: 'pill-gray', submitted: 'pill-blue', under_review: 'pill-yellow', approved: 'pill-green', rejected: 'pill-red', disbursed: 'pill-purple', closed: 'pill-gray' };
  return <span className={`pill ${map[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
function getLoanTypePill(type: string) {
  const map: Record<string, string> = { personal: 'pill-blue', home: 'pill-green', auto: 'pill-purple' };
  return <span className={`pill ${map[type] || 'pill-gray'}`}>{type}</span>;
}
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState<LoanApplicationResponse[]>([]);
  const [borrowers, setBorrowers] = useState<BorrowerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<LoanApplicationListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<LoanApplicationResponse | null>(null);
  const [form, setForm] = useState<LoanApplicationCreate>({ borrower_id: '', loan_type: 'personal', requested_amount: 10000, requested_term_months: 24, purpose: '' });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const [res, b] = await Promise.all([
        list_loan_applications(p),
        list_borrowers({ status: 'active', page_size: 100 })
      ]);
      setApplications(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
      setBorrowers(b.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300);
    setSearchDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ borrower_id: borrowers[0]?.id || '', loan_type: 'personal', requested_amount: 10000, requested_term_months: 24, purpose: '' });
    setShowModal(true);
  };
  const openEdit = (a: LoanApplicationResponse) => {
    setEditItem(a);
    setForm({ borrower_id: a.borrower_id, loan_type: a.loan_type, requested_amount: a.requested_amount, requested_term_months: a.requested_term_months, purpose: a.purpose, collateral_description: a.collateral_description, collateral_value: a.collateral_value });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const upd: LoanApplicationUpdate = { requested_amount: form.requested_amount, requested_term_months: form.requested_term_months, purpose: form.purpose, collateral_description: form.collateral_description, collateral_value: form.collateral_value };
        await update_loan_application(editItem.id, upd);
        setToast({ msg: 'Application updated', type: 'success' });
      } else {
        await create_loan_application(form);
        setToast({ msg: 'Application created', type: 'success' });
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (a: LoanApplicationResponse) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_loan_application(a.id);
      setToast({ msg: 'Application deleted', type: 'success' });
      loadData(filters);
    } catch (e) {
      setToast({ msg: (e as Error).message, type: 'error' });
    }
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'borrower_name', header: 'Borrower' },
    { key: 'loan_type', header: 'Type', render: v => getLoanTypePill(String(v)) },
    { key: 'requested_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'requested_term_months', header: 'Term', render: v => `${v} mo` },
    { key: 'status', header: 'Status', render: v => getLoanStatusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, r) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        {r.status === 'draft' && <button className="icon-btn" onClick={() => openEdit(r)} title="Edit">✏️</button>}
        {r.status === 'draft' && <button className="icon-btn danger" onClick={() => handleDelete(r)} title="Delete">🗑️</button>}
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Application</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Application #..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Loan Type</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, loan_type: e.target.value as LoanType || undefined, page: 1 }))}>
            <option value="">All</option>
            {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="filter-select" onChange={e => setFilters(f => ({ ...f, status: e.target.value as LoanStatus || undefined, page: 1 }))}>
            <option value="">All</option>
            {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Min Amount</label>
          <input type="number" className="filter-input" style={{ width: 100 }} onChange={e => setFilters(f => ({ ...f, min_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 }))} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Max Amount</label>
          <input type="number" className="filter-input" style={{ width: 100 }} onChange={e => setFilters(f => ({ ...f, max_amount: e.target.value ? Number(e.target.value) : undefined, page: 1 }))} />
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : error ? (
        <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>
      ) : (
        <>
          <DataTable data={applications} columns={columns} onRowClick={r => navigate(`/loan-applications/${r.id}`)} />
          <div className="pagination">
            <span className="pagination-info">Showing {applications.length} of {total} applications</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span style={{ padding: '8px 12px' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Application' : 'New Loan Application'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Borrower</label>
                  <select className="form-select" value={form.borrower_id} onChange={e => setForm(f => ({ ...f, borrower_id: e.target.value }))}>
                    <option value="">Select borrower</option>
                    {borrowers.map(b => <option key={b.id} value={b.id}>{b.first_name} {b.last_name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Loan Type</label>
                <select className="form-select" value={form.loan_type} onChange={e => setForm(f => ({ ...f, loan_type: e.target.value as LoanType }))} disabled={!!editItem}>
                  {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Requested Amount</label>
                  <input type="number" className="form-input" value={form.requested_amount} onChange={e => setForm(f => ({ ...f, requested_amount: Number(e.target.value) }))} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Term (months)</label>
                  <input type="number" className="form-input" value={form.requested_term_months} onChange={e => setForm(f => ({ ...f, requested_term_months: Number(e.target.value) }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Purpose</label>
                <textarea className="form-textarea" value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Description</label>
                <input className="form-input" value={form.collateral_description || ''} onChange={e => setForm(f => ({ ...f, collateral_description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Collateral Value</label>
                <input type="number" className="form-input" value={form.collateral_value || ''} onChange={e => setForm(f => ({ ...f, collateral_value: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}