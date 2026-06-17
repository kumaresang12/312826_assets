import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_policyholders, create_policyholder, update_policyholder, delete_policyholder } from '../api-client';
import type { PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams } from '../types';

export default function PolicyholdersPage() {
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PolicyholderListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PolicyholderResponse | null>(null);
  const [form, setForm] = useState<PolicyholderCreate>({ first_name: '', last_name: '', email: '', phone: '', policy_number: '', address: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadData = async (params: PolicyholderListParams) => {
    setLoading(true);
    try {
      const data = await list_policyholders(params);
      setPolicyholders(data.items);
      setTotalPages(data.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US');

  const columns: Column<PolicyholderResponse>[] = [
    { key: 'policy_number', header: 'Policy #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
  ];

  const openCreate = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', email: '', phone: '', policy_number: '', address: '' });
    setShowModal(true);
  };

  const openEdit = (item: PolicyholderResponse) => {
    setEditItem(item);
    setForm({ first_name: item.first_name, last_name: item.last_name, email: item.email, phone: item.phone, policy_number: item.policy_number, address: item.address || '' });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const updateData: PolicyholderUpdate = { first_name: form.first_name, last_name: form.last_name, email: form.email, phone: form.phone, address: form.address };
        const updated = await update_policyholder(editItem.id, updateData);
        setPolicyholders(prev => prev.map(p => p.id === editItem.id ? updated : p));
        setToast('Policyholder updated');
      } else {
        const created = await create_policyholder(form);
        setPolicyholders(prev => [created, ...prev]);
        setToast('Policyholder created');
      }
      setShowModal(false);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: PolicyholderResponse) => {
    if (!window.confirm('Delete this policyholder?')) return;
    try {
      await delete_policyholder(item.id);
      setPolicyholders(prev => prev.filter(p => p.id !== item.id));
      setToast('Policyholder deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const handleSearch = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Policyholder</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name or policy #..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={policyholders} columns={columns} actions={row => (
            <div className="action-btns">
              <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
            </div>
          )} />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Policyholder' : 'New Policyholder'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>&times;</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">First Name</label><input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Last Name</label><input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Email</label><input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="form-group"><label className="form-label required">Phone</label><input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              {!editItem && (
                <div className="form-group"><label className="form-label required">Policy Number</label><input className="form-input" value={form.policy_number} onChange={e => setForm(f => ({ ...f, policy_number: e.target.value }))} /></div>
              )}
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}