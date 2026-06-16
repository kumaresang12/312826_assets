import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_loan_applications, create_loan_application, update_loan_application, delete_loan_application, list_customers } from '../api-client';
import type { LoanApplicationResponse, LoanApplicationCreateRequest, LoanApplicationUpdateRequest, LoanApplicationListParams, CustomerResponse } from '../types';
import { LOAN_STATUS_OPTIONS, LOAN_TYPE_OPTIONS } from '../types';
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loans, setLoans] = useState<LoanApplicationResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<LoanApplicationListParams>({
    search: '', status: searchParams.get('status') as any || undefined, loan_type: undefined, page: 1, page_size: 20
  });
  const [toast, setToast] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<LoanApplicationResponse | null>(null);
  const [createForm, setCreateForm] = useState<LoanApplicationCreateRequest>({ customer_id: '', loan_type: 'PERSONAL', requested_amount: 0, tenure_months: 12, purpose: '' });
  const [editForm, setEditForm] = useState<LoanApplicationUpdateRequest>({});
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_loan_applications(params);
      setLoans(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadCustomers = async () => {
    try {
      const res = await list_customers({ kyc_status: 'VERIFIED', page_size: 100 });
      setCustomers(res.items);
    } catch {}
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadCustomers(); }, []);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters({ ...filters, search: value, page: 1 }), 300);
    setDebounce(t);
  };
  const formatCurrency = (val: number) => '₹' + val.toLocaleString('en-IN');
  const getStatusPillClass = (status: string) => {
    const map: Record<string, string> = { DRAFT: 'pill-draft', SUBMITTED: 'pill-submitted', UNDER_REVIEW: 'pill-under-review', RISK_ASSESSMENT: 'pill-risk-assessment', APPROVED: 'pill-approved', REJECTED: 'pill-rejected', DISBURSED: 'pill-disbursed', ACTIVE: 'pill-active', CLOSED: 'pill-closed', DEFAULT: 'pill-default' };
    return 'pill ' + (map[status] || '');
  };
  const getLoanTypeBadge = (type: string) => {
    const map: Record<string, string> = { PERSONAL: 'badge-personal', HOME: 'badge-home', AUTO: 'badge-auto', SME: 'badge-sme' };
    return 'badge ' + (map[type] || '');
  };
  const columns: Column<LoanApplicationResponse>[] = [
    { key: 'application_number', header: 'Application #' },
    { key: 'customer_name', header: 'Customer', render: v => String(v || 'N/A') },
    { key: 'loan_type', header: 'Type', render: (_, row) => <span className={getLoanTypeBadge(row.loan_type)}>{row.loan_type}</span> },
    { key: 'requested_amount', header: 'Amount', render: v => formatCurrency(Number(v)) },
    { key: 'status', header: 'Status', render: (_, row) => <span className={getStatusPillClass(row.status)}>{row.status}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        {row.status === 'DRAFT' && <button className="icon-btn" title="Edit" onClick={() => { setSelectedLoan(row); setEditForm({ requested_amount: row.requested_amount, tenure_months: row.tenure_months, purpose: row.purpose, collateral_description: row.collateral_description || undefined, collateral_value: row.collateral_value || undefined }); setShowEditModal(true); }}>✏️</button>}
        {row.status === 'DRAFT' && <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row.id)}>🗑️</button>}
      </div>
    )}
  ];
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_loan_application(createForm);
      setShowCreateModal(false);
      setCreateForm({ customer_id: '', loan_type: 'PERSONAL', requested_amount: 0, tenure_months: 12, purpose: '' });
      loadData(filters);
      setToast('Loan application created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!selectedLoan) return;
    setSaving(true);
    try {
      await update_loan_application(selectedLoan.id, editForm);
      setShowEditModal(false);
      loadData(filters);
      setToast('Loan application updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_loan_application(id);
      loadData(filters);
      setToast('Application deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Application</button>
      </div>
      <div className="card">
        <div className="filters">
          <input placeholder="Search application #, customer..." onChange={e => handleSearchChange(e.target.value)} />
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Status</option>
            {LOAN_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filters.loan_type || ''} onChange={e => setFilters({ ...filters, loan_type: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Types</option>
            {LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={loans} columns={columns} keyField="id" onRowClick={row => navigate(`/loan-applications/${row.id}`)} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Prev</button>
              <span>Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>New Loan Application</h2><button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Customer</label><select value={createForm.customer_id} onChange={e => setCreateForm({ ...createForm, customer_id: e.target.value })}><option value="">Select customer...</option>{customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}</select></div>
              <div className="form-group"><label className="required">Loan Type</label><select value={createForm.loan_type} onChange={e => setCreateForm({ ...createForm, loan_type: e.target.value as any })}>{LOAN_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="required">Requested Amount</label><input type="number" value={createForm.requested_amount || ''} onChange={e => setCreateForm({ ...createForm, requested_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="required">Tenure (months)</label><input type="number" value={createForm.tenure_months} onChange={e => setCreateForm({ ...createForm, tenure_months: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="required">Purpose</label><textarea value={createForm.purpose} onChange={e => setCreateForm({ ...createForm, purpose: e.target.value })} /></div>
              <div className="form-group"><label>Collateral Description</label><textarea value={createForm.collateral_description || ''} onChange={e => setCreateForm({ ...createForm, collateral_description: e.target.value })} /></div>
              <div className="form-group"><label>Collateral Value</label><input type="number" value={createForm.collateral_value || ''} onChange={e => setCreateForm({ ...createForm, collateral_value: e.target.value ? Number(e.target.value) : undefined })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={saving}>{saving ? 'Creating...' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {showEditModal && selectedLoan && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Edit Application</h2><button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Requested Amount</label><input type="number" value={editForm.requested_amount || ''} onChange={e => setEditForm({ ...editForm, requested_amount: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="required">Tenure (months)</label><input type="number" value={editForm.tenure_months || ''} onChange={e => setEditForm({ ...editForm, tenure_months: Number(e.target.value) })} /></div>
              <div className="form-group"><label className="required">Purpose</label><textarea value={editForm.purpose || ''} onChange={e => setEditForm({ ...editForm, purpose: e.target.value })} /></div>
              <div className="form-group"><label>Collateral Description</label><textarea value={editForm.collateral_description || ''} onChange={e => setEditForm({ ...editForm, collateral_description: e.target.value })} /></div>
              <div className="form-group"><label>Collateral Value</label><input type="number" value={editForm.collateral_value || ''} onChange={e => setEditForm({ ...editForm, collateral_value: e.target.value ? Number(e.target.value) : undefined })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}