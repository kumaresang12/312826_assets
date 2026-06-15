import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_customers, create_customer, update_customer, delete_customer } from '../api-client';
import type { CustomerResponse, CustomerCreateRequest, CustomerUpdateRequest, CustomerListParams } from '../types';
import { KYC_STATUS_OPTIONS, GENDER_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function CustomersPage() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<CustomerListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<CustomerResponse | null>(null);
  const [form, setForm] = useState<CustomerCreateRequest>({ full_name: '', email: '', mobile_number: '', date_of_birth: '', pan_number: '', gender: 'MALE' });
  const load = async () => {
    setLoading(true);
    try {
      const res = await list_customers(filters);
      setCustomers(res.items);
      setTotalPages(res.pagination.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filters]);
  const handleCreate = async () => {
    try {
      await create_customer(form);
      setShowModal(false);
      setForm({ full_name: '', email: '', mobile_number: '', date_of_birth: '', pan_number: '', gender: 'MALE' });
      setToast('Customer created successfully');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const update: CustomerUpdateRequest = { full_name: form.full_name, email: form.email, gender: form.gender };
      await update_customer(editItem.id, update);
      setEditItem(null);
      setShowModal(false);
      setToast('Customer updated successfully');
      load();
    } catch (e) { setToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this customer?')) return;
    try { await delete_customer(id); setToast('Customer deleted'); load(); }
    catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (c: CustomerResponse) => {
    setEditItem(c);
    setForm({ full_name: c.full_name, email: c.email, mobile_number: '', date_of_birth: c.date_of_birth, pan_number: '', gender: c.gender });
    setShowModal(true);
  };
  const columns: Column<CustomerResponse>[] = [
    { key: 'customer_number', header: 'ID' },
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'mobile_number_masked', header: 'Mobile' },
    { key: 'kyc_status', header: 'KYC', render: v => <span className={`badge ${v === 'VERIFIED' ? 'badge-success' : v === 'REJECTED' ? 'badge-danger' : 'badge-warning'}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" onClick={e => { e.stopPropagation(); navigate(`/customers/${row.id}/addresses`); }}>📍</button>
        <button className="action-btn" onClick={e => { e.stopPropagation(); navigate(`/customers/${row.id}/employment`); }}>💼</button>
        <button className="action-btn" onClick={e => { e.stopPropagation(); navigate(`/customers/${row.id}/financial-details`); }}>🏦</button>
        <button className="action-btn" onClick={e => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="action-btn danger" onClick={e => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Customers</h1><p className="page-subtitle">Manage customer records</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ full_name: '', email: '', mobile_number: '', date_of_birth: '', pan_number: '', gender: 'MALE' }); setShowModal(true); }}>+ Add Customer</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label>Search</label><input className="filter-input" placeholder="Name, email, mobile" value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label>KYC Status</label><select className="filter-select" value={filters.kyc_status || ''} onChange={e => setFilters({ ...filters, kyc_status: e.target.value as CustomerListParams['kyc_status'] || undefined, page: 1 })}><option value="">All</option>{KYC_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <p style={{ color: 'var(--color-danger)' }}>{error}</p> : <DataTable data={customers} columns={columns} />}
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
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Customer' : 'Add Customer'}</h3><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Full Name</label><input className="form-input" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
              {!editItem && <><div className="form-group"><label className="form-label required">Mobile</label><input className="form-input" value={form.mobile_number} onChange={e => setForm({ ...form, mobile_number: e.target.value })} maxLength={10} /></div>
              <div className="form-group"><label className="form-label required">Date of Birth</label><input className="form-input" type="date" value={form.date_of_birth} onChange={e => setForm({ ...form, date_of_birth: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">PAN Number</label><input className="form-input" value={form.pan_number} onChange={e => setForm({ ...form, pan_number: e.target.value.toUpperCase() })} maxLength={10} /></div></>}
              <div className="form-group"><label className="form-label">Gender</label><select className="form-select" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value as CustomerCreateRequest['gender'] })}>{GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}</select></div>
              <div className="form-actions"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}