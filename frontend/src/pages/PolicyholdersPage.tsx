import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_policyholders, create_policyholder, update_policyholder, delete_policyholder } from '../api-client';
import type { PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams } from '../types';
import { POLICYHOLDER_STATUS_OPTIONS, PLAN_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function PolicyholdersPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<PolicyholderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PolicyholderListParams>({ page: 1, page_size: 20 });
  const [searchInput, setSearchInput] = useState('');
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PolicyholderResponse | null>(null);
  const [form, setForm] = useState<PolicyholderCreate>({ first_name: '', last_name: '', date_of_birth: '', email: '', plan_type: 'basic' });
  const [toast, setToast] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [saving, setSaving] = useState(false);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_policyholders(filters);
      setData(res.items);
      setTotal(res.total);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  const showToast = (msg: string, type: 'success' | 'error' = 'success') => { setToast(msg); setToastType(type); };
  const handleSearch = (val: string) => {
    setSearchInput(val);
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300));
  };
  const handleCreate = () => {
    setEditItem(null);
    setForm({ first_name: '', last_name: '', date_of_birth: '', email: '', plan_type: 'basic' });
    setShowModal(true);
  };
  const handleEdit = (item: PolicyholderResponse) => {
    setEditItem(item);
    setForm({ first_name: item.first_name, last_name: item.last_name, date_of_birth: item.date_of_birth, email: item.email, phone: item.phone, address_line1: item.address_line1, city: item.city, state: item.state, zip_code: item.zip_code, plan_type: item.plan_type, coverage_start_date: item.coverage_start_date, coverage_end_date: item.coverage_end_date, group_number: item.group_number });
    setShowModal(true);
  };
  const handleDelete = async (item: PolicyholderResponse) => {
    if (!window.confirm(`Delete policyholder ${item.first_name} ${item.last_name}?`)) return;
    try { await delete_policyholder(item.id); showToast('Policyholder deleted'); loadData(); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updateData: PolicyholderUpdate = { ...form };
        await update_policyholder(editItem.id, updateData);
        showToast('Policyholder updated');
      } else {
        await create_policyholder(form);
        showToast('Policyholder created');
      }
      setShowModal(false);
      loadData();
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  };
  const formatDate = (d: string) => d ? new Date(d).toLocaleDateString('en-US') : '';
  const getStatusPill = (s: string) => {
    const c: Record<string, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${c[s] || 'pill-gray'}`}>{s}</span>;
  };
  const getPlanPill = (p: string) => {
    const c: Record<string, string> = { basic: 'pill-gray', standard: 'pill-blue', premium: 'pill-gold', platinum: 'pill-purple' };
    return <span className={`pill ${c[p] || 'pill-gray'}`}>{p}</span>;
  };
  const columns: Column<PolicyholderResponse>[] = [
    { key: 'member_id', header: 'Member ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    { key: 'email', header: 'Email' },
    { key: 'plan_type', header: 'Plan', render: (v) => getPlanPill(v as string) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(v as string) },
  ];
  const totalPages = Math.ceil(total / (filters.page_size || 20));
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders</h1>
        <button className="btn btn-primary" onClick={handleCreate}>+ New Policyholder</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" placeholder="Name or Member ID..." value={searchInput} onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PolicyholderListParams['status'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={data}
          columns={columns}
          loading={loading}
          emptyMessage="No policyholders found"
          actions={(row) => (
            <div className="actions">
              <button className="icon-btn" title="View" onClick={() => navigate(`/policyholders/${row.id}`)}>👁️</button>
              <button className="icon-btn" title="Edit" onClick={() => handleEdit(row)}>✏️</button>
              <button className="icon-btn" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
            </div>
          )}
        />
        {total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {((filters.page || 1) - 1) * (filters.page_size || 20) + 1} - {Math.min((filters.page || 1) * (filters.page_size || 20), total)} of {total}</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) <= 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary btn-sm" disabled={(filters.page || 1) >= totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Policyholder' : 'New Policyholder'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <form className="modal-body" onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">First Name <span className="required">*</span></label>
                <input className="form-input" required value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name <span className="required">*</span></label>
                <input className="form-input" required value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Date of Birth <span className="required">*</span></label>
                <input className="form-input" type="date" required value={form.date_of_birth} onChange={e => setForm(f => ({ ...f, date_of_birth: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Email <span className="required">*</span></label>
                <input className="form-input" type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address_line1 || ''} onChange={e => setForm(f => ({ ...f, address_line1: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" value={form.city || ''} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input className="form-input" value={form.state || ''} onChange={e => setForm(f => ({ ...f, state: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Zip Code</label>
                <input className="form-input" value={form.zip_code || ''} onChange={e => setForm(f => ({ ...f, zip_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Plan Type <span className="required">*</span></label>
                <select className="form-input" required value={form.plan_type} onChange={e => setForm(f => ({ ...f, plan_type: e.target.value as PolicyholderCreate['plan_type'] }))}>
                  {PLAN_TYPE_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Coverage Start</label>
                <input className="form-input" type="date" value={form.coverage_start_date || ''} onChange={e => setForm(f => ({ ...f, coverage_start_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Coverage End</label>
                <input className="form-input" type="date" value={form.coverage_end_date || ''} onChange={e => setForm(f => ({ ...f, coverage_end_date: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Group Number</label>
                <input className="form-input" value={form.group_number || ''} onChange={e => setForm(f => ({ ...f, group_number: e.target.value }))} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toastType}`}>{toast}</div>}
    </div>
  );
}