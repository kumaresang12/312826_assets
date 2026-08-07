import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_vendors, create_vendor, update_vendor, delete_vendor } from '../api-client';
import type { VendorResponse, VendorCreate, VendorUpdate, VendorListParams } from '../types';
import { VENDOR_STATUS_OPTIONS, COMPLIANCE_TIER_OPTIONS } from '../types';
const statusColor: Record<string, string> = { ACTIVE: 'pill-green', INACTIVE: 'pill-gray', PENDING_REVIEW: 'pill-yellow', SUSPENDED: 'pill-red' };
const tierColor: Record<string, string> = { TIER_1: 'pill-purple', TIER_2: 'pill-blue', STANDARD: 'pill-gray' };
const formatDate = (val: string) => new Date(val).toLocaleDateString();
export default function VendorsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<VendorResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<VendorListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<VendorResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<VendorCreate>({
    name: '', legal_name: '', tax_id: '', contact_email: '', contact_phone: '',
    address: '', compliance_tier: 'STANDARD', payment_terms: 'Net 30', notes: ''
  });
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_vendors(filters);
        setItems(res.items);
        setTotal(res.total);
      } catch (e) { showToast((e as Error).message); }
      finally { setLoading(false); }
    };
    load();
  }, [filters]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', legal_name: '', tax_id: '', contact_email: '', contact_phone: '', address: '', compliance_tier: 'STANDARD', payment_terms: 'Net 30', notes: '' });
    setShowModal(true);
  };
  const openEdit = (item: VendorResponse) => {
    setEditItem(item);
    setForm({
      name: item.name, legal_name: item.legal_name, tax_id: item.tax_id || '',
      contact_email: item.contact_email, contact_phone: item.contact_phone, address: item.address,
      compliance_tier: item.compliance_tier, payment_terms: item.payment_terms, notes: item.notes || ''
    });
    setShowModal(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updateData: VendorUpdate = { ...form, tax_id: form.tax_id || undefined, notes: form.notes || undefined };
        const updated = await update_vendor(editItem.id, updateData);
        setItems(prev => prev.map(i => i.id === updated.id ? updated : i));
        showToast('Vendor updated');
      } else {
        const created = await create_vendor({ ...form, tax_id: form.tax_id || undefined, notes: form.notes || undefined });
        setItems(prev => [created, ...prev]);
        setTotal(t => t + 1);
        showToast('Vendor created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (item: VendorResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_vendor(item.id);
      setItems(prev => prev.filter(i => i.id !== item.id));
      setTotal(t => t - 1);
      showToast('Vendor deleted');
    } catch (e) { showToast((e as Error).message); }
  };
  const columns: Column<VendorResponse>[] = [
    { key: 'vendor_code', header: 'Code' },
    { key: 'name', header: 'Name' },
    { key: 'contact_email', header: 'Email' },
    { key: 'status', header: 'Status', render: v => <span className={`pill ${statusColor[String(v)]}`}>{String(v)}</span> },
    { key: 'compliance_tier', header: 'Tier', render: v => <span className={`pill ${tierColor[String(v)]}`}>{String(v)}</span> },
    { key: 'payment_terms', header: 'Payment Terms' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Vendors</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ New Vendor</button>
      </div>
      <div className="card">
        <div className="filters">
          <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters(f => ({ ...f, search: e.target.value, page: 1 }))} />
          <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as typeof f.status || undefined, page: 1 }))}>
            <option value="">All Status</option>
            {VENDOR_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className="filter-select" value={filters.compliance_tier || ''} onChange={e => setFilters(f => ({ ...f, compliance_tier: e.target.value as typeof f.compliance_tier || undefined, page: 1 }))}>
            <option value="">All Tiers</option>
            {COMPLIANCE_TIER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <div className="loading">Loading...</div> : items.length === 0 ? (
          <div className="empty-state"><p>No vendors found.</p><button className="btn btn-primary" onClick={openCreate}>Add Vendor</button></div>
        ) : (
          <DataTable data={items} columns={columns} onRowClick={row => navigate(`/vendors/${row.id}`)}
            actions={row => (
              <div className="actions">
                <button className="icon-btn" title="Edit" onClick={() => openEdit(row)}>✏️</button>
                <button className="icon-btn danger" title="Delete" onClick={() => handleDelete(row)}>🗑️</button>
              </div>
            )} />
        )}
        {total > (filters.page_size || 20) && (
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span style={{ padding: '0.5rem' }}>Page {filters.page} of {Math.ceil(total / (filters.page_size || 20))}</span>
            <button className="btn btn-secondary" disabled={(filters.page || 1) * (filters.page_size || 20) >= total} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Vendor' : 'New Vendor'}</h2><button className="modal-close" onClick={() => setShowModal(false)}>×</button></div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Name <span className="required">*</span></label><input className="form-input" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Legal Name <span className="required">*</span></label><input className="form-input" required value={form.legal_name} onChange={e => setForm(f => ({ ...f, legal_name: e.target.value }))} /></div>
                <div className="form-group"><label className="form-label">Tax ID</label><input className="form-input" value={form.tax_id || ''} onChange={e => setForm(f => ({ ...f, tax_id: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Email <span className="required">*</span></label><input className="form-input" type="email" required value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))} /></div>
                  <div className="form-group"><label className="form-label">Phone <span className="required">*</span></label><input className="form-input" required value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Address <span className="required">*</span></label><textarea className="form-textarea" required value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} /></div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group"><label className="form-label">Compliance Tier</label><select className="form-select" value={form.compliance_tier} onChange={e => setForm(f => ({ ...f, compliance_tier: e.target.value as typeof f.compliance_tier }))}>{COMPLIANCE_TIER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Payment Terms</label><input className="form-input" value={form.payment_terms || ''} onChange={e => setForm(f => ({ ...f, payment_terms: e.target.value }))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              </div>
              <div className="modal-footer"><button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button></div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}