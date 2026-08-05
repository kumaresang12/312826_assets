import { useState, useEffect } from 'react';
import { list_webhooks, list_partners, create_webhook, update_webhook, delete_webhook, test_webhook } from '../api-client';
import type { WebhookResponse, WebhookCreate, WebhookUpdate, WebhookListParams, PartnerResponse, EventType } from '../types';
import { EVENT_TYPE_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function formatDate(d: string | null) {
  if (!d) return '-';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<WebhookResponse[]>([]);
  const [partners, setPartners] = useState<PartnerResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<WebhookListParams>({ page: 1, page_size: 20 });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WebhookResponse | null>(null);
  const [form, setForm] = useState<WebhookCreate>({
    partner_id: '', url: '', event_types: [], secret_key: '', is_active: true
  });
  const [submitting, setSubmitting] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const loadPartners = async () => {
    try {
      const res = await list_partners({ status: 'active', page_size: 100 });
      setPartners(res.items);
    } catch (e) { console.error(e); }
  };
  const loadData = async (p: WebhookListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_webhooks(p);
      setWebhooks(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadPartners(); }, []);
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);
  const openCreate = () => {
    setEditItem(null);
    setForm({ partner_id: partners[0]?.id || '', url: '', event_types: [], secret_key: '', is_active: true });
    setShowModal(true);
  };
  const openEdit = (item: WebhookResponse) => {
    setEditItem(item);
    setForm({ partner_id: item.partner_id, url: item.url, event_types: item.event_types, secret_key: '', is_active: item.is_active });
    setShowModal(true);
  };
  const toggleEventType = (evt: EventType) => {
    setForm(f => ({
      ...f,
      event_types: f.event_types.includes(evt) ? f.event_types.filter(e => e !== evt) : [...f.event_types, evt]
    }));
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: WebhookUpdate = {
          url: form.url, event_types: form.event_types, secret_key: form.secret_key || null, is_active: form.is_active
        };
        await update_webhook(editItem.id, upd);
        setToast('Webhook updated');
      } else {
        await create_webhook(form);
        setToast('Webhook created');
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
    if (!window.confirm('Delete this webhook?')) return;
    try {
      await delete_webhook(id);
      setToast('Webhook deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleTest = async (id: string) => {
    setTesting(id);
    try {
      const res = await test_webhook(id);
      setToast(res.success ? `Test successful! Response: ${res.response_code} (${res.response_time_ms}ms)` : `Test failed: ${res.message}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setTesting(null);
    }
  };
  const handleToggleActive = async (item: WebhookResponse) => {
    try {
      await update_webhook(item.id, { is_active: !item.is_active });
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<WebhookResponse>[] = [
    { key: 'partner_name', header: 'Partner' },
    { key: 'url', header: 'URL', render: v => <span style={{ wordBreak: 'break-all', maxWidth: 200, display: 'inline-block' }}>{String(v)}</span> },
    { key: 'event_types', header: 'Events', render: v => (v as EventType[]).map(e => <span key={e} className="tag">{e}</span>) },
    {
      key: 'is_active', header: 'Status', render: (v, row) => (
        <div className={`toggle ${v ? 'active' : ''}`} onClick={() => handleToggleActive(row)} />
      )
    },
    { key: 'success_count', header: 'Success' },
    { key: 'failure_count', header: 'Failures' },
    { key: 'last_triggered_at', header: 'Last Triggered', render: v => formatDate(v as string | null) },
    {
      key: 'id', header: 'Actions', render: (_, row) => (
        <div className="actions">
          <button className="btn btn-icon" onClick={() => handleTest(row.id)} disabled={testing === row.id}>{testing === row.id ? '⏳' : '🧪'}</button>
          <button className="btn btn-icon" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)}>🗑</button>
        </div>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Webhooks</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Webhook</button>
      </div>
      <div className="filters-bar">
        <select className="filter-select" value={filters.partner_id || ''} onChange={e => setFilters(f => ({ ...f, partner_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Partners</option>
          {partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="filter-select" value={filters.event_type || ''} onChange={e => setFilters(f => ({ ...f, event_type: e.target.value as EventType || undefined, page: 1 }))}>
          <option value="">All Events</option>
          {EVENT_TYPE_OPTIONS.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        <DataTable data={webhooks} columns={columns} keyField="id" loading={loading} emptyMessage="No webhooks found" />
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
              <h2 className="modal-title">{editItem ? 'Edit Webhook' : 'Add Webhook'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label">Partner <span className="required">*</span></label>
                  <select className="form-select" value={form.partner_id} onChange={e => setForm({ ...form, partner_id: e.target.value })}>
                    <option value="">Select Partner</option>
                    {partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label">URL <span className="required">*</span></label>
                <input className="form-input" type="url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
              </div>
              <div className="form-group">
                <label className="form-label">Event Types <span className="required">*</span></label>
                <div className="multi-checkbox">
                  {EVENT_TYPE_OPTIONS.map(evt => (
                    <label key={evt}>
                      <input type="checkbox" checked={form.event_types.includes(evt)} onChange={() => toggleEventType(evt)} />
                      {evt}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Secret Key</label>
                <input className="form-input" type="password" value={form.secret_key || ''} onChange={e => setForm({ ...form, secret_key: e.target.value })} placeholder="Optional" />
              </div>
              <div className="checkbox-group">
                <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                <label>Active</label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={submitting || !form.url || form.event_types.length === 0 || (!editItem && !form.partner_id)} onClick={handleSubmit}>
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