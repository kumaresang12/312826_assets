import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_partners, create_partner, update_partner, delete_partner } from '../api-client';
import type { PartnerResponse, PartnerCreate, PartnerUpdate, PartnerListParams } from '../types';
import { PARTNER_STATUS_OPTIONS, WELCOME_CHANNEL_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function getStatusPill(status: string) {
  const cls = status === 'active' ? 'pill-green' : status === 'suspended' ? 'pill-red' : 'pill-gray';
  return <span className={`pill ${cls}`}>{status}</span>;
}
export default function PartnersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [partners, setPartners] = useState<PartnerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PartnerListParams>({
    search: '',
    status: (searchParams.get('status') as PartnerListParams['status']) || undefined,
    page: 1,
    page_size: 20
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<PartnerResponse | null>(null);
  const [form, setForm] = useState<PartnerCreate>({
    name: '', partner_code: '', contact_email: '', contact_phone: '',
    welcome_message_channel: 'email', status: 'active', rate_limit_per_minute: 100
  });
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (p: PartnerListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_partners(p);
      setPartners(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', partner_code: '', contact_email: '', contact_phone: '', welcome_message_channel: 'email', status: 'active', rate_limit_per_minute: 100 });
    setShowModal(true);
  };
  const openEdit = (item: PartnerResponse) => {
    setEditItem(item);
    setForm({
      name: item.name, partner_code: item.partner_code, contact_email: item.contact_email,
      contact_phone: item.contact_phone || '', welcome_message_channel: item.welcome_message_channel,
      status: item.status, rate_limit_per_minute: item.rate_limit_per_minute
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: PartnerUpdate = {
          name: form.name, contact_email: form.contact_email, contact_phone: form.contact_phone || null,
          welcome_message_channel: form.welcome_message_channel, status: form.status, rate_limit_per_minute: form.rate_limit_per_minute
        };
        await update_partner(editItem.id, upd);
        setToast('Partner updated');
      } else {
        await create_partner(form);
        setToast('Partner created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this partner?')) return;
    try {
      await delete_partner(id);
      setToast('Partner deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<PartnerResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'partner_code', header: 'Code', render: v => <span className="monospace">{String(v)}</span> },
    { key: 'status', header: 'Status', render: v => getStatusPill(String(v)) },
    { key: 'contact_email', header: 'Email' },
    { key: 'welcome_message_channel', header: 'Welcome Channel' },
    { key: 'customer_count', header: 'Customers' },
    { key: 'created_at', header: 'Created', render: v => formatDate(String(v)) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => navigate(`/partners/${row.id}`)}>👁</button>
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Partners</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Partner</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search by name or code..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as PartnerListParams['status'] || undefined, page: 1 }))}>
          <option value="">All Statuses</option>
          {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        <DataTable data={partners} columns={columns} keyField="id" loading={loading} emptyMessage="No partners found" />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
            <span>Page {filters.page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Partner' : 'Add Partner'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Partner Code <span className="required">*</span></label>
                <input className="form-input" value={form.partner_code} disabled={!!editItem} onChange={e => setForm({ ...form, partner_code: e.target.value.toUpperCase() })} placeholder="PARTNER_CODE" />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Email <span className="required">*</span></label>
                <input className="form-input" type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input className="form-input" value={form.contact_phone || ''} onChange={e => setForm({ ...form, contact_phone: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Welcome Channel</label>
                  <select className="form-select" value={form.welcome_message_channel} onChange={e => setForm({ ...form, welcome_message_channel: e.target.value as typeof form.welcome_message_channel })}>
                    {WELCOME_CHANNEL_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as typeof form.status })}>
                    {PARTNER_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Rate Limit (per min)</label>
                <input className="form-input" type="number" min={1} max={1000} value={form.rate_limit_per_minute} onChange={e => setForm({ ...form, rate_limit_per_minute: Number(e.target.value) })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.name || !form.partner_code || !form.contact_email} onClick={handleSubmit}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}