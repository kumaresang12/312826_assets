import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_policyholders, create_policyholder, update_policyholder, delete_policyholder } from '../api-client';
import type { PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PolicyholdersPage() {
  const navigate = useNavigate();
  const [policyholders, setPolicyholders] = useState<PolicyholderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PolicyholderListParams>({ search: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editingPh, setEditingPh] = useState<PolicyholderResponse | null>(null);
  const [form, setForm] = useState<PolicyholderCreate & { status?: PolicyholderUpdate['status'] }>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    policy_number: '',
    address: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: PolicyholderListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_policyholders(params);
      setPolicyholders(res.items);
      setTotal(res.total);
      setPage(res.page);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const { status, ...createData } = form;
      await create_policyholder(createData);
      setShowModal(false);
      setForm({ first_name: '', last_name: '', email: '', phone: '', policy_number: '', address: '' });
      setToast('Policyholder created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!editingPh) return;
    setSubmitting(true);
    try {
      const updateData: PolicyholderUpdate = {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        status: form.status
      };
      await update_policyholder(editingPh.id, updateData);
      setShowModal(false);
      setEditingPh(null);
      setToast('Policyholder updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (ph: PolicyholderResponse) => {
    if (!window.confirm(`Delete ${ph.first_name} ${ph.last_name}?`)) return;
    try {
      await delete_policyholder(ph.id);
      setToast('Policyholder deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (ph: PolicyholderResponse) => {
    setEditingPh(ph);
    setForm({
      first_name: ph.first_name,
      last_name: ph.last_name,
      email: ph.email,
      phone: ph.phone,
      policy_number: ph.policy_number,
      address: ph.address || '',
      status: ph.status
    });
    setShowModal(true);
  };

  const openCreate = () => {
    setEditingPh(null);
    setForm({ first_name: '', last_name: '', email: '', phone: '', policy_number: '', address: '' });
    setShowModal(true);
  };

  const getStatusPill = (status: string) => {
    const map: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${map[status] || 'pill-gray'}`}>{status}</span>;
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const columns: Column<PolicyholderResponse>[] = [
    { key: 'policy_number', header: 'Policy #' },
    { key: 'first_name', header: 'First Name' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];

  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Policyholder</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search by name or email..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as PolicyholderListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="card">
          <DataTable
            data={policyholders}
            columns={columns}
            actions={(row) => (
              <>
                <button className="icon-btn" onClick={() => navigate(`/policyholders/${row.id}`)} title="View">👁️</button>
                <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="icon-btn danger" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </>
            )}
          />
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          )}
        </div>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingPh ? 'Edit Policyholder' : 'New Policyholder'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">First Name</label>
                <input type="text" className="form-input" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Last Name</label>
                <input type="text" className="form-input" value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input type="email" className="form-input" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input type="text" className="form-input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              {!editingPh && (
                <div className="form-group">
                  <label className="form-label required">Policy Number</label>
                  <input type="text" className="form-input" value={form.policy_number} onChange={e => setForm(f => ({ ...f, policy_number: e.target.value }))} />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Address</label>
                <textarea className="form-textarea" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              {editingPh && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || ''} onChange={e => setForm(f => ({ ...f, status: e.target.value as PolicyholderUpdate['status'] }))}>
                    {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingPh ? handleUpdate : handleCreate} disabled={submitting}>
                {submitting ? 'Saving...' : editingPh ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}