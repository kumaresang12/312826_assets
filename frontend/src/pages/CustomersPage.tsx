import { useState, useEffect } from 'react';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate, CustomerListParams } from '../types';
import { CUSTOMER_TIER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({ search: '', tier: undefined });
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreate>({ name: '', email: '', phone: '', company: '', tier: 'basic' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadCustomers = async (params: CustomerListParams, p: number) => {
    setLoading(true);
    setError(null);
    try {
      const cleanParams: CustomerListParams = { ...params, page: p, page_size: 20 };
      Object.keys(cleanParams).forEach(k => {
        const key = k as keyof CustomerListParams;
        if (cleanParams[key] === '' || cleanParams[key] === undefined) delete cleanParams[key];
      });
      const data = await list_customers(cleanParams);
      setCustomers(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadCustomers(filters, page);
  }, [filters, page]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(timer);
  };
  const openCreateModal = () => {
    setEditingCustomer(null);
    setForm({ name: '', email: '', phone: '', company: '', tier: 'basic' });
    setShowModal(true);
  };
  const openEditModal = (customer: CustomerResponse) => {
    setEditingCustomer(customer);
    setForm({ name: customer.name, email: customer.email, phone: customer.phone || '', company: customer.company || '', tier: customer.tier });
    setShowModal(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingCustomer) {
        const updateData: CustomerUpdate = { ...form };
        await update_customer(editingCustomer.id, updateData);
        setToast('Customer updated successfully');
      } else {
        await create_customer(form);
        setToast('Customer created successfully');
      }
      setShowModal(false);
      loadCustomers(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (customer: CustomerResponse) => {
    if (!window.confirm(`Delete customer "${customer.name}"?`)) return;
    try {
      await delete_customer(customer.id);
      setToast('Customer deleted successfully');
      loadCustomers(filters, page);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'name', header: 'Name', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'email', header: 'Email' },
    { key: 'company', header: 'Company', render: (v) => v ? String(v) : '-' },
    { key: 'tier', header: 'Tier', render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span> },
    { key: 'total_tickets', header: 'Tickets' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers ({total})</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Customer</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search customers..." onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.tier || ''} onChange={(e) => { setFilters(f => ({ ...f, tier: e.target.value as CustomerListParams['tier'] || undefined })); setPage(1); }}>
          <option value="">All Tiers</option>
          {CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading customers...</div> : (
        <div className="card">
          <DataTable
            data={customers}
            columns={columns}
            actions={(row) => (
              <div className="actions-row">
                <button className="btn btn-sm btn-secondary" onClick={() => openEditModal(row)}>Edit</button>
                <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row)}>Delete</button>
              </div>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input type="text" className="form-input" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input type="email" className="form-input" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Phone</label><input type="tel" className="form-input" value={form.phone || ''} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Company</label><input type="text" className="form-input" value={form.company || ''} onChange={(e) => setForm(f => ({ ...f, company: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label">Tier</label><select className="form-select" value={form.tier} onChange={(e) => setForm(f => ({ ...f, tier: e.target.value as CustomerCreate['tier'] }))}>{CUSTOMER_TIER_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name || !form.email}>{saving ? 'Saving...' : editingCustomer ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}