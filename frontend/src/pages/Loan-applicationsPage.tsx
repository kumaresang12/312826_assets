import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_loan_applications, create_loan_application, update_loan_application, delete_loan_application, list_customers } from '../api-client';
import type { LoanApplication, LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationListParams, LoanStatus, LoanPurpose, Customer } from '../types';
import { LOAN_STATUS_OPTIONS, LOAN_PURPOSE_OPTIONS } from '../types';
export default function LoanApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<LoanApplicationListParams>({ status: (searchParams.get('status') as LoanStatus) || undefined });
  const [showModal, setShowModal] = useState(false);
  const [editApp, setEditApp] = useState<LoanApplication | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<LoanApplicationCreate>({
    customer_id: '', loan_amount: 50000, loan_tenure_months: 12, purpose: 'personal',
    employer_name: '', employment_tenure_months: 0, bank_account_number: '', bank_ifsc: '',
  });
  const loadData = async (params: LoanApplicationListParams) => {
    setLoading(true);
    try {
      const res = await list_loan_applications(params);
      setApplications(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const res = await list_customers({ page_size: 100 });
        setCustomers(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadCustomers();
  }, []);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value || undefined }));
    }, 300);
    setDebounce(t);
  };
  const handleStatusFilter = (value: string) => {
    setFilters((f) => ({ ...f, status: value === 'all' ? undefined : (value as LoanStatus) }));
  };
  const openCreateModal = () => {
    setEditApp(null);
    setForm({
      customer_id: customers[0]?.id || '', loan_amount: 50000, loan_tenure_months: 12, purpose: 'personal',
      employer_name: '', employment_tenure_months: 0, bank_account_number: '', bank_ifsc: '',
    });
    setShowModal(true);
  };
  const openEditModal = (app: LoanApplication) => {
    if (app.status !== 'draft') return;
    setEditApp(app);
    setForm({
      customer_id: app.customer_id, loan_amount: app.loan_amount, loan_tenure_months: app.loan_tenure_months,
      purpose: app.purpose, employer_name: app.employer_name, employment_tenure_months: app.employment_tenure_months,
      bank_account_number: app.bank_account_number, bank_ifsc: app.bank_ifsc,
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editApp) {
        const updateData: LoanApplicationUpdate = {
          loan_amount: form.loan_amount, loan_tenure_months: form.loan_tenure_months, purpose: form.purpose,
          employer_name: form.employer_name, employment_tenure_months: form.employment_tenure_months,
          bank_account_number: form.bank_account_number, bank_ifsc: form.bank_ifsc,
        };
        await update_loan_application(editApp.id, updateData);
        setToast('Application updated successfully');
      } else {
        await create_loan_application(form);
        setToast('Application created successfully');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (app: LoanApplication) => {
    if (app.status !== 'draft') return;
    if (!window.confirm(`Delete application "${app.application_number}"?`)) return;
    try {
      await delete_loan_application(app.id);
      setToast('Application deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const columns: Column<LoanApplication>[] = [
    { key: 'application_number', header: 'App #' },
    { key: 'customer_name', header: 'Customer' },
    { key: 'loan_amount', header: 'Amount', render: (v) => formatCurrency(v as number) },
    { key: 'loan_tenure_months', header: 'Tenure', render: (v) => `${v} months` },
    { key: 'purpose', header: 'Purpose', render: (v) => String(v).replace('_', ' ') },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill pill-${v}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Loan Applications</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ New Application</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="filters-bar">
            <input type="text" className="filter-input" placeholder="Search by application #..." onChange={(e) => handleSearch(e.target.value)} />
            <select className="filter-select" onChange={(e) => handleStatusFilter(e.target.value)} value={filters.status || 'all'}>
              <option value="all">All Status</option>
              {LOAN_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
            </select>
          </div>
          <DataTable<LoanApplication>
            data={applications}
            columns={columns}
            loading={loading}
            emptyMessage="No applications found. Create your first loan application."
            actions={(row) => (
              <>
                <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/applications/${row.id}`)}>View</button>
                {row.status === 'draft' && <button className="btn btn-sm btn-icon" onClick={() => openEditModal(row)}>✏️</button>}
                {row.status === 'draft' && <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row)}>🗑️</button>}
              </>
            )}
          />
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editApp ? 'Edit Application' : 'New Application'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Customer</label>
                  <select className="form-select" required value={form.customer_id} disabled={!!editApp} onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
                    <option value="">Select customer...</option>
                    {customers.map((c) => (<option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Loan Amount (₹)</label>
                    <input className="form-input" type="number" required min={10000} value={form.loan_amount} onChange={(e) => setForm({ ...form, loan_amount: Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Tenure (months)</label>
                    <input className="form-input" type="number" required min={6} max={84} value={form.loan_tenure_months} onChange={(e) => setForm({ ...form, loan_tenure_months: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label required">Purpose</label>
                  <select className="form-select" required value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value as LoanPurpose })}>
                    {LOAN_PURPOSE_OPTIONS.map((p) => (<option key={p} value={p}>{p.replace('_', ' ')}</option>))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Employer Name</label>
                    <input className="form-input" required value={form.employer_name} onChange={(e) => setForm({ ...form, employer_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">Employment (months)</label>
                    <input className="form-input" type="number" required min={0} value={form.employment_tenure_months} onChange={(e) => setForm({ ...form, employment_tenure_months: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required">Bank Account #</label>
                    <input className="form-input" required value={form.bank_account_number} onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label required">IFSC Code</label>
                    <input className="form-input" required maxLength={11} value={form.bank_ifsc} onChange={(e) => setForm({ ...form, bank_ifsc: e.target.value.toUpperCase() })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}