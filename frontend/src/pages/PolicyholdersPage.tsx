import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_policyholders, create_policyholder, update_policyholder, delete_policyholder } from '../api-client';
import type { PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams } from '../types';
export default function PolicyholdersPage() {
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PolicyholderListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState<PolicyholderResponse | null>(null);
  const [form, setForm] = useState<PolicyholderCreate>({ first_name: '', last_name: '', email: '', phone: '', policy_number: '' });
  const [editForm, setEditForm] = useState<PolicyholderUpdate>({});
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: PolicyholderListParams) => {
    setLoading(true);
    try {
      const res = await list_policyholders(params);
      setPolicyholders(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val || undefined, page: 1 })), 300));
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_policyholder(form);
      setShowCreate(false);
      setForm({ first_name: '', last_name: '', email: '', phone: '', policy_number: '' });
      setToast('Policyholder created');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleUpdate = async () => {
    if (!showEdit) return;
    setSubmitting(true);
    try {
      await update_policyholder(showEdit.id, editForm);
      setShowEdit(null);
      setToast('Policyholder updated');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this policyholder?')) return;
    try {
      await delete_policyholder(id);
      setToast('Policyholder deleted');
      loadData(filters);
    } catch (e) { setToast((e as Error).message); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const columns: Column<PolicyholderResponse>[] = [
    { key: 'policy_number', header: 'Policy #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'created_at', header: 'Created', render: v => formatDate(v as string) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ New Policyholder</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search by name or policy..." onChange={e => handleSearch(e.target.value)} />
        </div>
        {loading ? <div className="loading">Loading...</div> : error ? <div className="error">{error}</div> : (
          <>
            <DataTable data={policyholders} columns={columns} actions={row => (
              <>
                <button className="icon-btn" onClick={() => { setShowEdit(row); setEditForm({ first_name: row.first_name, last_name: row.last_name, email: row.email, phone: row.phone, address: row.address || '' }); }}>✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row.id)}>🗑️</button>
              </>
            )} />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <span>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">New Policyholder</h2><button className="modal-close" onClick={() => setShowCreate(false)}>×</button></div>
            <div className="form-group"><label className="form-label required">First Name</label>
              <input className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Last Name</label>
              <input className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Email</label>
              <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Phone</label>
              <input className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label required">Policy Number</label>
              <input className="form-input" value={form.policy_number} onChange={e => setForm(f => ({ ...f, policy_number: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Address</label>
              <textarea className="form-textarea" value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.first_name || !form.last_name || !form.email || !form.phone || !form.policy_number} onClick={handleCreate}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEdit && (
        <div className="modal-overlay" onClick={() => setShowEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">Edit Policyholder</h2><button className="modal-close" onClick={() => setShowEdit(null)}>×</button></div>
            <div className="form-group"><label className="form-label">First Name</label>
              <input className="form-input" value={editForm.first_name || ''} onChange={e => setEditForm(f => ({ ...f, first_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Last Name</label>
              <input className="form-input" value={editForm.last_name || ''} onChange={e => setEditForm(f => ({ ...f, last_name: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Email</label>
              <input type="email" className="form-input" value={editForm.email || ''} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Phone</label>
              <input className="form-input" value={editForm.phone || ''} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="form-group"><label className="form-label">Address</label>
              <textarea className="form-textarea" value={editForm.address || ''} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="form-actions">
              <button className="btn btn-secondary" onClick={() => setShowEdit(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting} onClick={handleUpdate}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}