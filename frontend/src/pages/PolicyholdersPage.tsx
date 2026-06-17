import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_policyholders, create_policyholder, update_policyholder, delete_policyholder } from '../api-client';
import { POLICYHOLDER_STATUS_OPTIONS, POLICY_TYPE_OPTIONS } from '../types';
import type { PolicyholderResponse, PolicyholderCreate, PolicyholderUpdate, PolicyholderListParams, PolicyholderStatus, PolicyType } from '../types';

export default function PolicyholdersPage() {
  const [items, setItems] = useState<PolicyholderResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PolicyholderListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<PolicyholderResponse | null>(null);
  const [form, setForm] = useState<PolicyholderCreate>({ full_name: '', email: '', phone: '', policy_number: '', status: 'active' });
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = async (params: PolicyholderListParams) => {
    setLoading(true);
    try {
      const res = await list_policyholders(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const getStatusPill = (status: PolicyholderStatus) => {
    const map: Record<PolicyholderStatus, string> = { active: 'pill-green', inactive: 'pill-gray', suspended: 'pill-red' };
    return <span className={`pill ${map[status]}`}>{status}</span>;
  };

  const columns: Column<PolicyholderResponse>[] = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'policy_number', header: 'Policy #' },
    { key: 'policy_type', header: 'Type', render: (v) => <span className="badge pill-blue">{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as PolicyholderStatus) },
    { key: 'created_at', header: 'Created', render: (v) => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions">
        <button className="btn btn-sm btn-secondary" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>Edit</button>
        <button className="btn btn-sm btn-danger" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>Delete</button>
      </div>
    )},
  ];

  const openCreate = () => {
    setEditing(null);
    setForm({ full_name: '', email: '', phone: '', policy_number: '', status: 'active' });
    setShowModal(true);
  };

  const openEdit = (item: PolicyholderResponse) => {
    setEditing(item);
    setForm({ full_name: item.full_name, email: item.email, phone: item.phone, policy_number: item.policy_number, address: item.address || '', policy_type: item.policy_type, status: item.status });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editing) {
        const upd: PolicyholderUpdate = { full_name: form.full_name, email: form.email, phone: form.phone, address: form.address, policy_type: form.policy_type, status: form.status };
        await update_policyholder(editing.id, upd);
        setToast('Policyholder updated');
      } else {
        await create_policyholder(form);
        setToast('Policyholder created');
      }
      setShowModal(false);
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this policyholder?')) return;
    try {
      await delete_policyholder(id);
      setToast('Policyholder deleted');
      load(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Policyholders ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Policyholder</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search name or email..." value={filters.search || ''} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <select className="filter-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: e.target.value as PolicyholderStatus || undefined })}>
            <option value="">All Statuses</option>
            {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : <DataTable data={items} columns={columns} />}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">{editing ? 'Edit Policyholder' : 'New Policyholder'}</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Full Name</label>
                <input className="form-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Email</label>
                <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phone</label>
                <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Address</label>
                <input className="form-input" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Policy Number</label>
                <input className="form-input" value={form.policy_number} onChange={(e) => setForm({ ...form, policy_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Policy Type</label>
                <select className="form-select" value={form.policy_type || ''} onChange={(e) => setForm({ ...form, policy_type: e.target.value as PolicyType || undefined })}>
                  <option value="">Select...</option>
                  {POLICY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value as PolicyholderStatus })}>
                  {POLICYHOLDER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}