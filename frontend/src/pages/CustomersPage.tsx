import { useState, useEffect } from 'react';
import { list_customers, create_customer, update_customer } from '../api-client';
import type { CustomerResponse, CustomerCreate, CustomerUpdate } from '../types';
import DataTable, { Column } from '../components/DataTable';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString();
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editCustomer, setEditCustomer] = useState<CustomerResponse | null>(null);
  const [createForm, setCreateForm] = useState<CustomerCreate>({
    first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: ''
  });
  const [editForm, setEditForm] = useState<CustomerUpdate>({});

  const loadData = async (p: number, search?: string) => {
    setLoading(true);
    try {
      const res = await list_customers({ page: p, page_size: 20, search: search || undefined });
      setCustomers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(1, searchFilter);
  }, []);

  useEffect(() => {
    if (debounce) clearTimeout(debounce);
    const timer = setTimeout(() => {
      loadData(1, searchFilter);
    }, 300);
    setDebounce(timer);
    return () => clearTimeout(timer);
  }, [searchFilter]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleCreate = async () => {
    if (!createForm.first_name || !createForm.last_name || !createForm.email || !createForm.phone || !createForm.date_of_birth || !createForm.ssn_last_four) {
      setToast({ message: 'Please fill all required fields', type: 'error' });
      return;
    }
    if (!/^[0-9]{4}$/.test(createForm.ssn_last_four)) {
      setToast({ message: 'SSN must be exactly 4 digits', type: 'error' });
      return;
    }
    setSubmitting(true);
    try {
      const created = await create_customer(createForm);
      setCustomers(prev => [created, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ first_name: '', last_name: '', email: '', phone: '', date_of_birth: '', ssn_last_four: '' });
      setToast({ message: 'Customer created successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (customer: CustomerResponse) => {
    setEditCustomer(customer);
    setEditForm({ first_name: customer.first_name, last_name: customer.last_name, email: customer.email, phone: customer.phone });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!editCustomer) return;
    setSubmitting(true);
    try {
      const updated = await update_customer(editCustomer.id, editForm);
      setCustomers(prev => prev.map(c => c.id === updated.id ? updated : c));
      setShowEditModal(false);
      setEditCustomer(null);
      setToast({ message: 'Customer updated successfully', type: 'success' });
    } catch (e) {
      setToast({ message: (e as Error).message, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<CustomerResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'date_of_birth', header: 'Date of Birth', render: (v) => formatDate(v as string) },
    { key: 'application_count', header: 'Applications' },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <button className="icon-btn" onClick={(e) => { e.stopPropagation(); handleEdit(row); }} title="Edit">✏️</button>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ New Customer</button>
      </div>
      <div className="filters">
        <input
          className="filter-input"
          type="text"
          placeholder="Search by name or email..."
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          style={{ width: '300px' }}
        />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? (
          <div className="loading">Loading customers...</div>
        ) : (
          <>
            <DataTable data={customers} columns={columns} emptyMessage="No customers found" />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => loadData(page - 1, searchFilter)}>Previous</button>
                <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
                <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => loadData(page + 1, searchFilter)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">New Customer</h2>
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input className="form-input" type="text" value={createForm.first_name} onChange={(e) => setCreateForm({ ...createForm, first_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name *</label>
              <input className="form-input" type="text" value={createForm.last_name} onChange={(e) => setCreateForm({ ...createForm, last_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input className="form-input" type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone *</label>
              <input className="form-input" type="tel" value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth *</label>
              <input className="form-input" type="date" value={createForm.date_of_birth} onChange={(e) => setCreateForm({ ...createForm, date_of_birth: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">SSN (last 4 digits) *</label>
              <input className="form-input" type="text" maxLength={4} pattern="[0-9]{4}" value={createForm.ssn_last_four} onChange={(e) => setCreateForm({ ...createForm, ssn_last_four: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create Customer'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editCustomer && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Edit Customer</h2>
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input className="form-input" type="text" value={editForm.first_name || ''} onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input className="form-input" type="text" value={editForm.last_name || ''} onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" type="email" value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input className="form-input" type="tel" value={editForm.phone || ''} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Updating...' : 'Update Customer'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}