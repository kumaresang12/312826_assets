import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_policyholders, create_policyholder, update_policyholder, delete_policyholder } from '../api-client';
import type { Policyholder, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams, PolicyholderStatus } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PolicyholdersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Policyholder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PolicyholderListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [editItem, setEditItem] = useState<Policyholder | null>(null);
  const [formData, setFormData] = useState<PolicyholderCreate>({ full_name: '', email: '', phone: '', address: '', date_of_birth: '', status: 'pending_verification' });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await get_policyholders(filters);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined, page: 1 }));
    }, 300));
  };
  const handleStatusFilter = (val: string) => {
    setFilters(f => ({ ...f, status: val as PolicyholderStatus || undefined, page: 1 }));
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_policyholder(formData);
      setShowCreate(false);
      setFormData({ full_name: '', email: '', phone: '', address: '', date_of_birth: '', status: 'pending_verification' });
      setToast('Policyholder created');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      const updateData: PolicyholderUpdate = { full_name: formData.full_name, email: formData.email, phone: formData.phone, address: formData.address, date_of_birth: formData.date_of_birth, status: formData.status };
      await update_policyholder(editItem.id, updateData);
      setShowEdit(false);
      setEditItem(null);
      setToast('Policyholder updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSaving(false); }
  };
  const handleDelete = async (item: Policyholder) => {
    if (!window.confirm(`Delete ${item.full_name}?`)) return;
    try {
      await delete_policyholder(item.id);
      setToast('Policyholder deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const openEdit = (item: Policyholder) => {
    setEditItem(item);
    setFormData({ full_name: item.full_name, email: item.email, phone: item.phone, address: item.address, date_of_birth: item.date_of_birth, status: item.status });
    setShowEdit(true);
  };
  const getStatusPill = (status: PolicyholderStatus) => {
    const cls = status === 'active' ? 'pill-green' : status === 'inactive' ? 'pill-gray' : 'pill-yellow';
    return <span className={`pill ${cls}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<Policyholder>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'policy_number', header: 'Policy #' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as PolicyholderStatus) },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders</h1>
        <button className="btn btn-primary" onClick={() => { setFormData({ full_name: '', email: '', phone: '', address: '', date_of_birth: '', status: 'pending_verification' }); setShowCreate(true); }}>+ Add Policyholder</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search by name or email..." value={searchInput} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => handleStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : items.length === 0 ? (
          <div className="empty-state">
            <p>No policyholders found.</p>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Add Policyholder</button>
          </div>
        ) : (
          <>
            <DataTable<Policyholder> data={items} columns={columns} onRowClick={(row) => navigate(`/policyholders/${row.id}`)} actions={(row) => (
              <div className="actions">
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row)} title="Delete">🗑️</button>
              </div>
            )} />
            <div className="pagination">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </>
        )}
      </div>
      {(showCreate || showEdit) && (
        <div className="modal-overlay" onClick={() => { setShowCreate(false); setShowEdit(false); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{showEdit ? 'Edit Policyholder' : 'Add Policyholder'}</h2>
              <button className="btn btn-icon" onClick={() => { setShowCreate(false); setShowEdit(false); }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input className="form-input" value={formData.full_name} onChange={e => setFormData(f => ({ ...f, full_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={formData.email} onChange={e => setFormData(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input className="form-input" value={formData.phone} onChange={e => setFormData(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Address</label>
                <input className="form-input" value={formData.address} onChange={e => setFormData(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Date of Birth</label>
                <input className="form-input" type="date" value={formData.date_of_birth} onChange={e => setFormData(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={formData.status} onChange={e => setFormData(f => ({ ...f, status: e.target.value as PolicyholderStatus }))}>
                  {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowCreate(false); setShowEdit(false); }}>Cancel</button>
              <button className="btn btn-primary" onClick={showEdit ? handleUpdate : handleCreate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}