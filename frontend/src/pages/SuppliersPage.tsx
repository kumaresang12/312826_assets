import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_suppliers, create_supplier, update_supplier, delete_supplier, verify_supplier_bank } from '../api-client';
import type { SupplierResponse, SupplierCreateRequest, SupplierUpdateRequest, SupplierListParams, VerificationStatus } from '../types';
import { VERIFICATION_STATUS_OPTIONS } from '../types';
export default function SuppliersPage() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState<SupplierResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SupplierListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierResponse | null>(null);
  const [form, setForm] = useState<SupplierCreateRequest>({ name: '', email: '', phone: '', address: '', bank_account_number: '', bank_routing_number: '', bank_name: '' });
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadSuppliers();
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const loadSuppliers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_suppliers(filters);
      setSuppliers(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const handleSearch = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    setSearchDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300));
  };
  const handleCreate = () => {
    setEditingSupplier(null);
    setForm({ name: '', email: '', phone: '', address: '', bank_account_number: '', bank_routing_number: '', bank_name: '' });
    setShowModal(true);
  };
  const handleEdit = (supplier: SupplierResponse) => {
    setEditingSupplier(supplier);
    setForm({ name: supplier.name, email: supplier.email, phone: supplier.phone || '', address: supplier.address || '', bank_account_number: supplier.bank_account_number, bank_routing_number: supplier.bank_routing_number, bank_name: supplier.bank_name || '' });
    setShowModal(true);
  };
  const handleDelete = async (supplier: SupplierResponse) => {
    if (!window.confirm(`Delete supplier ${supplier.name}?`)) return;
    try {
      await delete_supplier(supplier.id);
      setSuppliers(prev => prev.filter(s => s.id !== supplier.id));
      setToast('Supplier deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleVerify = async (supplier: SupplierResponse) => {
    setVerifying(supplier.id);
    try {
      const updated = await verify_supplier_bank(supplier.id);
      setSuppliers(prev => prev.map(s => s.id === updated.id ? updated : s));
      setToast('Verification initiated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setVerifying(null);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingSupplier) {
        const updateData: SupplierUpdateRequest = { name: form.name, email: form.email, phone: form.phone || undefined, address: form.address || undefined, bank_account_number: form.bank_account_number, bank_routing_number: form.bank_routing_number, bank_name: form.bank_name || undefined };
        const updated = await update_supplier(editingSupplier.id, updateData);
        setSuppliers(prev => prev.map(s => s.id === updated.id ? updated : s));
        setToast('Supplier updated');
      } else {
        const created = await create_supplier(form);
        setSuppliers(prev => [created, ...prev]);
        setToast('Supplier created');
      }
      setShowModal(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const formatDate = (date: string) => new Date(date).toLocaleDateString();
  const columns: Column<SupplierResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone', render: v => v || '-' },
    { key: 'verification_status', header: 'Status', render: v => <span className={`status-pill status-${v}`}>{String(v)}</span> },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/suppliers/${row.id}`)}>Details</button>
        {(row.verification_status === 'unverified' || row.verification_status === 'failed') && (
          <button className="btn btn-sm btn-warning" onClick={() => handleVerify(row)} disabled={verifying === row.id}>{verifying === row.id ? '...' : 'Verify'}</button>
        )}
        <button className="btn btn-sm btn-icon" onClick={() => handleEdit(row)}>✏️</button>
        <button className="btn btn-sm btn-icon" onClick={() => handleDelete(row)}>🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Suppliers</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ Add Supplier</button>
      </div>
      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label>Search</label>
            <input type="text" placeholder="Name or email..." onChange={e => handleSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <label>Verification Status</label>
            <select value={filters.verification_status || ''} onChange={e => setFilters(f => ({ ...f, verification_status: e.target.value as VerificationStatus || undefined, page: 1 }))}>
              <option value="">All</option>
              {VERIFICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable data={suppliers} columns={columns} keyField="id" onRowClick={row => navigate(`/suppliers/${row.id}`)} />
            <div className="pagination">
              <span className="pagination-info">Showing {suppliers.length} of {total} suppliers</span>
              <div className="pagination-controls">
                <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
                <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingSupplier ? 'Edit Supplier' : 'Add Supplier'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="required">Name</label>
                  <input type="text" required maxLength={255} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Email</label>
                  <input type="email" required maxLength={255} value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="text" maxLength={20} value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <textarea maxLength={500} value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Bank Account Number</label>
                  <input type="text" required maxLength={34} value={form.bank_account_number} onChange={e => setForm(f => ({ ...f, bank_account_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="required">Bank Routing Number</label>
                  <input type="text" required maxLength={20} value={form.bank_routing_number} onChange={e => setForm(f => ({ ...f, bank_routing_number: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label>Bank Name</label>
                  <input type="text" maxLength={255} value={form.bank_name || ''} onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving...' : editingSupplier ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}