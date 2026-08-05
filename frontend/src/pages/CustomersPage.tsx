import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_customers, list_partners, onboard_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerOnboardRequest, CustomerUpdate, CustomerListParams, PartnerResponse, Address } from '../types';
import { VERIFICATION_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getVerificationPill(status: string) {
  const m: Record<string, string> = { fully_verified: 'pill-green', email_only: 'pill-blue', phone_only: 'pill-yellow', unverified: 'pill-red' };
  return <span className={`pill ${m[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
}
const emptyAddress: Address = { street: '', city: '', state: '', postal_code: '', country: 'US' };
export default function CustomersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [partners, setPartners] = useState<PartnerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({
    search: '',
    partner_id: searchParams.get('partner_id') || undefined,
    verification_status: (searchParams.get('verification_status') as CustomerListParams['verification_status']) || undefined,
    page: 1,
    page_size: 20
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerOnboardRequest>({
    partner_id: '', first_name: '', last_name: '', date_of_birth: '',
    middle_name: '', suffix: '', email: '', phone: '',
    email_verified: false, phone_verified: false, verification_date: '',
    address: { ...emptyAddress }, preferred_language: 'en', marketing_opt_in: false, partner_customer_id: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadPartners = async () => {
    try {
      const res = await list_partners({ status: 'active', page_size: 100 });
      setPartners(res.items);
    } catch (e) { console.error(e); }
  };
  const loadData = async (p: CustomerListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_customers(p);
      setCustomers(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPartners(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({
      partner_id: partners[0]?.id || '', first_name: '', last_name: '', date_of_birth: '',
      middle_name: '', suffix: '', email: '', phone: '',
      email_verified: false, phone_verified: false, verification_date: '',
      address: { ...emptyAddress }, preferred_language: 'en', marketing_opt_in: false, partner_customer_id: ''
    });
    setShowModal(true);
  };
  const openEdit = (item: CustomerResponse) => {
    setEditItem(item);
    setForm({
      partner_id: item.partner_id, first_name: item.first_name, last_name: item.last_name,
      date_of_birth: item.date_of_birth, middle_name: item.middle_name || '', suffix: item.suffix || '',
      email: item.email || '', phone: item.phone || '', email_verified: item.email_verified,
      phone_verified: item.phone_verified, verification_date: '',
      address: item.address, preferred_language: item.preferred_language,
      marketing_opt_in: item.marketing_opt_in, partner_customer_id: item.partner_customer_id || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: CustomerUpdate = {
          first_name: form.first_name, last_name: form.last_name, middle_name: form.middle_name || null,
          suffix: form.suffix || null, email: form.email || null, phone: form.phone || null,
          email_verified: form.email_verified, phone_verified: form.phone_verified,
          address: form.address, preferred_language: form.preferred_language, marketing_opt_in: form.marketing_opt_in
        };
        await update_customer(editItem.id, upd);
        setToast('Customer updated');
      } else {
        const res = await onboard_customer(form);
        setToast(`Customer onboarded! Master ID: ${res.master_customer_id}`);
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this customer? This action cannot be undone (GDPR erasure).')) return;
    try {
      await delete_customer(id);
      setToast('Customer deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'master_customer_id', header: 'Master ID', render: v => <span className="monospace">{String(v)}</span> },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email', render: v => v ? String(v) : '-' },
    { key: 'phone', header: 'Phone', render: v => v ? String(v) : '-' },
    { key: 'verification_status', header: 'Verification', render: v => getVerificationPill(String(v)) },
    { key: 'partner_name', header: 'Partner' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => navigate(`/customers/${row.id}`)}>👁</button>
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Onboard Customer</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.partner_id || ''} onChange={e => setFilters(f => ({ ...f, partner_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Partners</option>
          {partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.verification_status || ''} onChange={e => setFilters(f => ({ ...f, verification_status: e.target.value as CustomerListParams['verification_status'] || undefined, page: 1 }))}>
          <option value="">All Verification</option>
          {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        <DataTable data={customers} columns={columns} keyField="id" loading={loading} emptyMessage="No customers found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Customer' : 'Onboard Customer'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Partner <span className="required">*</span></label>
                  <select className="form-select" value={form.partner_id} onChange={e => setForm({ ...form, partner_id: e.target.value })}>
                    <option value="">Select Partner</option>
                    {partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name <span className="required">*</span></label>
                  <input className="form-input" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name <span className="required">*</span></label>
                  <input className="form-input" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Middle Name</label>
                  <input className="form-input" value={form.middle_name || ''} onChange={e => setForm({ ...form, middle_name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Suffix</label>
                  <input className="form-input" value={form.suffix || ''} onChange={e => setForm({ ...form, suffix: e.target.value })} />
                </div>
              </div>
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Date of Birth <span className="required">*</span></label>
                  <input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} />
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="form-input" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="checkbox-group">
                  <input type="checkbox" checked={form.email_verified} onChange={e => setForm({ ...form, email_verified: e.target.checked })} />
                  <label>Email Verified</label>
                </div>
                <div className="checkbox-group">
                  <input type="checkbox" checked={form.phone_verified} onChange={e => setForm({ ...form, phone_verified: e.target.checked })} />
                  <label>Phone Verified</label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Street <span className="required">*</span></label>
                <input className="form-input" value={form.address.street} onChange={e => setForm({ ...form, address: { ...form.address, street: e.target.value } })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">City <span className="required">*</span></label>
                  <input className="form-input" value={form.address.city} onChange={e => setForm({ ...form, address: { ...form.address, city: e.target.value } })} />
                </div>
                <div className="form-group">
                  <label className="form-label">State <span className="required">*</span></label>
                  <input className="form-input" value={form.address.state} onChange={e => setForm({ ...form, address: { ...form.address, state: e.target.value } })} maxLength={10} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Postal Code <span className="required">*</span></label>
                  <input className="form-input" value={form.address.postal_code} onChange={e => setForm({ ...form, address: { ...form.address, postal_code: e.target.value } })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Country <span className="required">*</span></label>
                  <input className="form-input" value={form.address.country} onChange={e => setForm({ ...form, address: { ...form.address, country: e.target.value.toUpperCase() } })} maxLength={2} placeholder="US" />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Preferred Language</label>
                  <input className="form-input" value={form.preferred_language || 'en'} onChange={e => setForm({ ...form, preferred_language: e.target.value })} maxLength={10} />
                </div>
                <div className="form-group">
                  <label className="form-label">Partner Customer ID</label>
                  <input className="form-input" value={form.partner_customer_id || ''} onChange={e => setForm({ ...form, partner_customer_id: e.target.value })} />
                </div>
              </div>
              <div className="checkbox-group">
                <input type="checkbox" checked={form.marketing_opt_in} onChange={e => setForm({ ...form, marketing_opt_in: e.target.checked })} />
                <label>Marketing Opt-in</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.first_name || !form.last_name || (!editItem && (!form.partner_id || !form.date_of_birth)) || !form.address.street || !form.address.city || !form.address.state || !form.address.postal_code || !form.address.country} onClick={handleSubmit}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Onboard'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}