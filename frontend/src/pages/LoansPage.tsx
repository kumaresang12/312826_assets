import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_loans, create_loan, update_loan, delete_loan, list_customers } from '../api-client';
import type { LoanResponse, LoanCreate, LoanUpdate, LoanListParams, CustomerResponse } from '../types';
import { LOAN_TYPE_OPTIONS, LOAN_STATUS_OPTIONS, RISK_RATING_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatCurrency(n: number | null): string {
  if (n === null) return '-';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
export default function LoansPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loans, setLoans] = useState<LoanResponse[]>([]);
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const initialStatus = searchParams.get('status') as LoanListParams['status'] || undefined;
  const [filters, setFilters] = useState<LoanListParams>({ page: 1, page_size: 20, status: initialStatus });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanResponse | null>(null);
  const [form, setForm] = useState<LoanCreate>({ customer_id: '', loan_type: 'personal', loan_amount: 0, tenure_months: 12, interest_rate: 10, purpose: '' });
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: LoanListParams) => {
    setLoading(true);
    try {
      const res = await list_loans(params);
      setLoans(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadCustomers = async () => {
    try {
      const res = await list_customers({ page_size: 100 });
      setCustomers(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadCustomers(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => setFilters({ ...filters, search: value, page: 1 }), 300));
  };
  const handleCreate = () => {
    setEditingLoan(null);
    setForm({ customer_id: '', loan_type: 'personal', loan_amount: 0, tenure_months: 12, interest_rate: 10, purpose: '' });
    setShowModal(true);
  };
  const handleEdit = (loan: LoanResponse) => {
    setEditingLoan(loan);
    setForm({ customer_id: loan.customer_id, loan_type: loan.loan_type, loan_amount: loan.loan_amount, tenure_months: loan.tenure_months, interest_rate: loan.interest_rate, purpose: loan.purpose, collateral_value: loan.collateral_value, collateral_description: loan.collateral_description });
    setShowModal(true);
  };
  const handleDelete = async (loan: LoanResponse) => {
    if (loan.status !== 'draft') { setToast('Only draft loans can be deleted'); return; }
    if (!window.confirm(`Are you sure you want to delete loan ${loan.loan_number}?`)) return;
    try {
      await delete_loan(loan.id);
      setToast('Loan deleted successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLoan) {
        const updateData: LoanUpdate = { loan_amount: form.loan_amount, tenure_months: form.tenure_months, interest_rate: form.interest_rate, purpose: form.purpose, collateral_value: form.collateral_value || undefined, collateral_description: form.collateral_description || undefined };
        await update_loan(editingLoan.id, updateData);
        setToast('Loan updated successfully');
      } else {
        await create_loan(form);
        setToast('Loan created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<LoanResponse>[] = [
    { key: 'loan_number', header: 'Loan #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_type', header: 'Type', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'loan_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'risk_rating', header: 'Risk', render: (v) => v ? <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> : '-' },
    { key: 'emi_amount', header: 'EMI', render: (v) => formatCurrency(v as number | null) },
    { key: 'outstanding_balance', header: 'Outstanding', render: (v) => formatCurrency(v as number | null) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loans</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Loan</button>
      </div>
      <div className="card">
        <div className="filters">
          <input type="text" className="filter-input" placeholder="Search by loan number..." onChange={(e) => handleSearch(e.target.value)} />
          <select className="filter-select" value={filters.loan_type || ''} onChange={(e) => setFilters({ ...filters, loan_type: e.target.value as LoanListParams['loan_type'] || undefined, page: 1 })}>
            <option value="">All Types</option>
            {LOAN_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as LoanListParams['status'] || undefined, page: 1 })}>
            <option value="">All Status</option>
            {LOAN_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="filter-select" value={filters.risk_rating || ''} onChange={(e) => setFilters({ ...filters, risk_rating: e.target.value as LoanListParams['risk_rating'] || undefined, page: 1 })}>
            <option value="">All Risk Ratings</option>
            {RISK_RATING_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : loans.length === 0 ? (
          <div className="empty-state">
            <p>No loans found.</p>
            <button className="btn btn-primary" onClick={handleCreate}>Create Loan</button>
          </div>
        ) : (
          <>
            <DataTable<LoanResponse> data={loans} columns={columns} onRowClick={(row) => navigate(`/loans/${row.id}`)} actions={(row) => (
              <div className="actions">
                <button className="icon-btn" onClick={() => handleEdit(row)} disabled={!['draft', 'submitted'].includes(row.status)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} disabled={row.status !== 'draft'} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <div className="pagination-info">Showing {loans.length} of {total} loans</div>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <span style={{ padding: '0 1rem', lineHeight: '32px' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingLoan ? 'Edit Loan' : 'New Loan'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editingLoan && (
                  <div className="form-group">
                    <label className="form-label">Customer <span className="required">*</span></label>
                    <select className="form-select" required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                      <option value="">Select customer...</option>
                      {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}
                    </select>
                  </div>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Loan Type <span className="required">*</span></label>
                    <select className="form-select" required value={form.loan_type} onChange={(e) => setForm({ ...form, loan_type: e.target.value as LoanCreate['loan_type'] })} disabled={!!editingLoan}>
                      {LOAN_TYPE_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Loan Amount <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={1000} value={form.loan_amount || ''} onChange={(e) => setForm({ ...form, loan_amount: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Tenure (months) <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={12} max={360} value={form.tenure_months} onChange={(e) => setForm({ ...form, tenure_months: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interest Rate (%) <span className="required">*</span></label>
                    <input type="number" className="form-input" required min={0} max={30} step={0.01} value={form.interest_rate} onChange={(e) => setForm({ ...form, interest_rate: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Purpose <span className="required">*</span></label>
                  <textarea className="form-textarea" required value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Collateral Value</label>
                    <input type="number" className="form-input" min={0} value={form.collateral_value || ''} onChange={(e) => setForm({ ...form, collateral_value: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Collateral Description</label>
                  <textarea className="form-textarea" value={form.collateral_description || ''} onChange={(e) => setForm({ ...form, collateral_description: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingLoan ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}