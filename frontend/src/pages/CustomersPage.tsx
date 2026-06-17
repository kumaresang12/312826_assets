import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest, CustomerListParams, KycStatus } from '../types';
import { KYC_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '../types';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<CustomerListParams>({
    search: '',
    kyc_status: (searchParams.get('kyc_status') as KycStatus) || undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreateRequest>({
    full_name: '', email: '', phone: '', pan_number: '', date_of_birth: ''
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: CustomerListParams) => {
    setLoading(true);
    try {
      const data = await list_customers(params);
      setCustomers(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = () => {
    setEditingCustomer(null);
    setForm({ full_name: '', email: '', phone: '', pan_number: '', date_of_birth: '' });
    setShowModal(true);
  };
  const handleEdit = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setForm({
      full_name: customer.full_name,
      email: customer.email,
      phone: customer.phone,
      pan_number: customer.pan_number,
      date_of_birth: customer.date_of_birth,
      aadhaar_number: customer.aadhaar_number || undefined,
      address: customer.address || undefined,
      city: customer.city || undefined,
      state: customer.state || undefined,
      pincode: customer.pincode || undefined,
      employment_type: customer.employment_type || undefined,
      monthly_income: customer.monthly_income || undefined,
      employer_name: customer.employer_name || undefined
    });
    setShowModal(true);
  };
  const handleDelete = async (customer: CustomerResponse) => {
    if (!window.confirm(`Delete customer "${customer.full_name}"?`)) return;
    try {
      await delete_customer(customer.id);
      showToast('Customer deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCustomer) {
        const updateData: CustomerUpdateRequest = {
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          address: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          employment_type: form.employment_type,
          monthly_income: form.monthly_income,
          employer_name: form.employer_name
        };
        await update_customer(editingCustomer.id, updateData);
        showToast('Customer updated', 'success');
      } else {
        await create_customer(form);
        showToast('Customer created', 'success');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'Customer #' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'pan_number', header: 'PAN' },
    {
      key: 'kyc_status',
      header: 'KYC Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>
    },
    {
      key: 'credit_score',
      header: 'Credit Score',
      render: (val) => val ? String(val) : '-'
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (val) => formatDate(String(val))
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Customer</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Name, email, phone..."
            defaultValue={filters.search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">KYC Status</label>
          <select
            className="filter-select"
            value={filters.kyc_status || ''}
            onChange={e => setFilters(prev => ({ ...prev, kyc_status: e.target.value as KycStatus || undefined, page: 1 }))}
          >
            <option value="">All</option>
            {KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading customers...</div>
      ) : (
        <>
          <DataTable
            data={customers}
            columns={columns}
            keyField="id"
            onRowClick={(row) => navigate(`/customers/${row.id}`)}
            actions={(row) => (
              <div className="actions">
                <button className="action-btn" onClick={() => navigate(`/customers/${row.id}`)}>👁️</button>
                <button className="action-btn" onClick={() => handleEdit(row)}>✏️</button>
                <button className="action-btn danger" onClick={() => handleDelete(row)}>🗑️</button>
              </div>
            )}
          />
          <div className="pagination">
            <span className="pagination-info">Showing {customers.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(p => ({ ...p, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(p => ({ ...p, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Full Name <span className="required">*</span></label>
                    <input className="form-input" required value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email <span className="required">*</span></label>
                    <input className="form-input" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone <span className="required">*</span></label>
                    <input className="form-input" required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PAN Number <span className="required">*</span></label>
                    <input className="form-input" required maxLength={10} minLength={10} value={form.pan_number} onChange={e => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} disabled={!!editingCustomer} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Aadhaar Number</label>
                    <input className="form-input" maxLength={12} minLength={12} value={form.aadhaar_number || ''} onChange={e => setForm({ ...form, aadhaar_number: e.target.value })} disabled={!!editingCustomer} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date of Birth <span className="required">*</span></label>
                    <input className="form-input" type="date" required value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} disabled={!!editingCustomer} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input className="form-input" value={form.city || ''} onChange={e => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State</label>
                    <input className="form-input" value={form.state || ''} onChange={e => setForm({ ...form, state: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Pincode</label>
                    <input className="form-input" maxLength={6} value={form.pincode || ''} onChange={e => setForm({ ...form, pincode: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select className="form-select" value={form.employment_type || ''} onChange={e => setForm({ ...form, employment_type: e.target.value as typeof EMPLOYMENT_TYPE_OPTIONS[number] || undefined })}>
                      <option value="">Select...</option>
                      {EMPLOYMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Monthly Income</label>
                    <input className="form-input" type="number" min={0} value={form.monthly_income || ''} onChange={e => setForm({ ...form, monthly_income: e.target.value ? Number(e.target.value) : undefined })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employer Name</label>
                    <input className="form-input" value={form.employer_name || ''} onChange={e => setForm({ ...form, employer_name: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}