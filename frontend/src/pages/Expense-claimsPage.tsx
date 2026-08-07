import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_expense_claims, create_expense_claim, list_employees } from '../api-client';
import type { ExpenseClaimResponse, ExpenseClaimListParams, ExpenseClaimCreate, EmployeeResponse, ExpenseClaimStatus } from '../types';
import { EXPENSE_CLAIM_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ClaimsListPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [claims, setClaims] = useState<ExpenseClaimResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExpenseClaimListParams>({ status: searchParams.get('status') as ExpenseClaimStatus || undefined });
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [form, setForm] = useState<ExpenseClaimCreate>({ employee_id: '', description: '', expense_date: new Date().toISOString().split('T')[0], business_purpose: '', project_code: '' });
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const data = await list_expense_claims(filters);
      setClaims(data.items);
      setTotal(data.total);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadEmployees = async () => {
    try { const data = await list_employees({ page_size: 100 }); setEmployees(data.items); }
    catch (e) { setToast((e as Error).message); }
  };
  const openModal = () => { loadEmployees(); setShowModal(true); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employee_id || !form.description || !form.expense_date) { setToast('Please fill all required fields'); return; }
    setSubmitting(true);
    try {
      await create_expense_claim(form);
      setShowModal(false);
      setForm({ employee_id: '', description: '', expense_date: new Date().toISOString().split('T')[0], business_purpose: '', project_code: '' });
      setToast('Claim created successfully');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  const getStatusPillClass = (status: ExpenseClaimStatus) => {
    const map: Record<ExpenseClaimStatus, string> = { DRAFT: 'pill-gray', SUBMITTED: 'pill-blue', VALIDATING: 'pill-yellow', POLICY_REVIEW: 'pill-orange', PENDING_APPROVAL: 'pill-purple', APPROVED: 'pill-green', REJECTED: 'pill-red', PROCESSING: 'pill-cyan', PAID: 'pill-emerald' };
    return map[status] || 'pill-gray';
  };
  const columns: Column<ExpenseClaimResponse>[] = [
    { key: 'claim_number', header: 'Claim #' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'description', header: 'Description' },
    { key: 'expense_date', header: 'Expense Date', render: v => new Date(v as string).toLocaleDateString() },
    { key: 'total_amount', header: 'Amount', render: v => <span className="amount">{formatCurrency(v as number)}</span> },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${getStatusPillClass(v as ExpenseClaimStatus)}`}>{v as string}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(v as string).toLocaleDateString() }
  ];
  if (loading && claims.length === 0) return <div className="loading">Loading claims...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p><button className="btn btn-primary" onClick={loadData}>Retry</button></div>;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expense Claims</h1>
        <button className="btn btn-primary" onClick={openModal}>+ New Claim</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as ExpenseClaimStatus || undefined })}>
          <option value="">All Statuses</option>
          {EXPENSE_CLAIM_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="date" className="filter-input" value={filters.date_from || ''} onChange={e => setFilters({ ...filters, date_from: e.target.value })} placeholder="From" />
        <input type="date" className="filter-input" value={filters.date_to || ''} onChange={e => setFilters({ ...filters, date_to: e.target.value })} placeholder="To" />
        <button className="btn btn-secondary" onClick={loadData}>🔄</button>
        <span style={{ marginLeft: 'auto', color: 'var(--color-text-muted)' }}>{total} claims</span>
      </div>
      <div className="card">
        {claims.length === 0 ? (
          <div className="empty-state"><p>No claims found</p><button className="btn btn-primary" onClick={openModal}>Create First Claim</button></div>
        ) : (
          <DataTable data={claims} columns={columns} keyField="id" onRowClick={row => navigate(`/claims/${row.id}`)} />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">Create New Claim</h3><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Employee</label><select className="form-select" value={form.employee_id} onChange={e => setForm({ ...form, employee_id: e.target.value })} required><option value="">Select employee</option>{employees.map(emp => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}</select></div>
                <div className="form-group"><label className="form-label required">Description</label><input type="text" className="form-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label required">Expense Date</label><input type="date" className="form-input" value={form.expense_date} onChange={e => setForm({ ...form, expense_date: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Business Purpose</label><textarea className="form-textarea" value={form.business_purpose || ''} onChange={e => setForm({ ...form, business_purpose: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Project Code</label><input type="text" className="form-input" value={form.project_code || ''} onChange={e => setForm({ ...form, project_code: e.target.value })} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}