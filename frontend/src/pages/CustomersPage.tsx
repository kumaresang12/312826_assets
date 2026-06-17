import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams, KycStatus } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN');
const kycPillClass = (s: KycStatus) => s === 'verified' ? 'pill-green' : s === 'rejected' ? 'pill-red' : 'pill-yellow';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreate>({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', pan_number: '' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (p: CustomerListParams) => {
    setLoading(true);
    try {
      const res = await list_customers(p);
      setCustomers(res.items);
      setTotal(res.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (v: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters({ ...filters, search: v || undefined, page: 1 }), 400));
  };
  const openCreate = () => { setEditItem(null); setForm({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', pan_number: '' }); setModalOpen(true); };
  const openEdit = (c: CustomerResponse) => {
    setEditItem(c);
    setForm({ first_name: c.first_name, last_name: c.last_name, email: c.email, phone: c.phone, date_of_birth: c.date_of_birth, pan_number: c.pan_number, address: c.address, city: c.city, state: c.state, pincode: c.pincode, employment_type: c.employment_type, monthly_income: c.monthly_income });
    setModalOpen(true);
  };
  const handleSubmit = async () => {
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_customer(editItem.id, form as CustomerUpdate);
        setCustomers(customers.map(c => c.id === updated.id ? updated : c));
        showToast('Customer updated');
      } else {
        const created = await create_customer(form);
        setCustomers([created, ...customers]);
        showToast('Customer created');
      }
      setModalOpen(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this customer?')) return;
    try { await delete_customer(id); setCustomers(customers.filter(c => c.id !== id)); showToast('Customer deleted'); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleKycChange = async (c: CustomerResponse, newStatus: KycStatus) => {
    try {
      const updated = await update_customer(c.id, { kyc_status: newStatus });
      setCustomers(customers.map(x => x.id === updated.id ? updated : x));
      showToast('KYC status updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'kyc_status', header: 'KYC Status', render: (_, row) => (
      <div className="pill-dropdown">
        <span className={`pill ${kycPillClass(row.kyc_status)}`}>{row.kyc_status}</span>
        <select value={row.kyc_status} onChange={(e) => handleKycChange(row, e.target.value as KycStatus)}>
          {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
    )},
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Customer</button>
      </div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group">
            <span className="filter-label">Search</span>
            <input className="input" placeholder="Name, email, phone..." onChange={(e) => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <span className="filter-label">KYC Status</span>
            <select className="input" value={filters.kyc_status || ''} onChange={(e) => setFilters({ ...filters, kyc_status: e.target.value as KycStatus || undefined, page: 1 })}>
              <option value="">All</option>
              {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="loading"><div className="spinner"></div></div> : (
          <>
            <DataTable data={customers} columns={columns} keyField="id" actions={(row) => (
              <>
                <button className="action-btn view" title="View" onClick={() => navigate(`/customers/${row.id}`)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
                <button className="action-btn edit" title="Edit" onClick={() => openEdit(row)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
                <button className="action-btn delete" title="Delete" onClick={() => handleDelete(row.id)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
              </>
            )} />
            <div className="pagination">
              <span className="pagination-info">Showing {customers.length} of {total}</span>
              <div className="pagination-controls">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={customers.length < (filters.page_size || 20)} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Customer' : 'Add Customer'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email <span className="required">*</span></label>
                  <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone <span className="required">*</span></label>
                  <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">PAN Number <span className="required">*</span></label>
                  <input className="form-input" value={form.pan_number} onChange={(e) => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} maxLength={10} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State</label>
                  <input className="form-input" value={form.state || ''} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Pincode</label>
                  <input className="form-input" value={form.pincode || ''} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employment Type</label>
                  <select className="form-input" value={form.employment_type || ''} onChange={(e) => setForm({ ...form, employment_type: e.target.value as CustomerCreate['employment_type'] || undefined })}>
                    <option value="">Select...</option>
                    {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Monthly Income</label>
                <input className="form-input" type="number" value={form.monthly_income || ''} onChange={(e) => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}