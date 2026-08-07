import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_email_templates, create_email_template, update_email_template, delete_email_template } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { EmailTemplate, EmailTemplateCreate, EmailTemplateUpdate, EmailTemplateListParams } from '../types';
import { TIER_OPTIONS, STAGE_OPTIONS, AUDIENCE_TYPE_OPTIONS, TEMPLATE_STATUS_OPTIONS } from '../types';
export default function EmailTemplatesPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmailTemplateListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<EmailTemplate | null>(null);
  const [form, setForm] = useState<EmailTemplateCreate>({
    name: '', tier: 'tier_1', stage: 'application_review', audience_type: 'external',
    subject: '', body_html: '', body_text: ''
  });
  const loadData = async (params: EmailTemplateListParams) => {
    setLoading(true);
    try {
      const data = await list_email_templates({ ...params, page });
      setTemplates(data.items);
      setTotalPages(data.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters, page]);
  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };
  const handleCreate = async () => {
    try {
      await create_email_template(form);
      setShowModal(false);
      showToast('Template created');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updateData: EmailTemplateUpdate = { ...form };
      await update_email_template(editItem.id, updateData);
      setEditItem(null);
      showToast('Template updated');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this template?')) return;
    try {
      await delete_email_template(id);
      showToast('Template deleted');
      loadData(filters);
    } catch (e) { showToast((e as Error).message); }
  };
  const openEdit = (item: EmailTemplate) => {
    setEditItem(item);
    setForm({
      name: item.name, tier: item.tier, stage: item.stage, audience_type: item.audience_type,
      subject: item.subject, body_html: item.body_html, body_text: item.body_text
    });
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', tier: 'tier_1', stage: 'application_review', audience_type: 'external', subject: '', body_html: '', body_text: '' });
    setShowModal(true);
  };
  const getTierPill = (tier: string) => {
    const colors: Record<string, string> = { tier_1: 'pill-gray', tier_2: 'pill-blue', tier_3: 'pill-purple', tier_4: 'pill-gold' };
    return <span className={`pill ${colors[tier] || 'pill-gray'}`}>{tier.replace('_', ' ')}</span>;
  };
  const getStatusPill = (status: string) => {
    const colors: Record<string, string> = { draft: 'pill-gray', pending_approval: 'pill-yellow', approved: 'pill-green', archived: 'pill-gray' };
    return <span className={`pill ${colors[status] || 'pill-gray'}`}>{status.replace('_', ' ')}</span>;
  };
  const columns: Column<EmailTemplate>[] = [
    { key: 'name', header: 'Name' },
    { key: 'tier', header: 'Tier', render: (v) => getTierPill(v as string) },
    { key: 'stage', header: 'Stage', render: (v) => <span className="pill pill-gray">{(v as string).replace(/_/g, ' ')}</span> },
    { key: 'audience_type', header: 'Audience', render: (v) => <span className="pill pill-blue">{v as string}</span> },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'version', header: 'Version' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(v as string).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Email Templates</h1>
        <div className="actions">
          <button className="btn btn-secondary" onClick={() => loadData(filters)}>🔄 Refresh</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Template</button>
        </div>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input placeholder="Name or subject..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value })} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Tier</label>
          <select value={filters.tier || ''} onChange={e => setFilters({ ...filters, tier: e.target.value as typeof filters.tier || undefined })}>
            <option value="">All</option>
            {TIER_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Stage</label>
          <select value={filters.stage || ''} onChange={e => setFilters({ ...filters, stage: e.target.value as typeof filters.stage || undefined })}>
            <option value="">All</option>
            {STAGE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Audience</label>
          <select value={filters.audience_type || ''} onChange={e => setFilters({ ...filters, audience_type: e.target.value as typeof filters.audience_type || undefined })}>
            <option value="">All</option>
            {AUDIENCE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as typeof filters.status || undefined })}>
            <option value="">All</option>
            {TEMPLATE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading"><div className="spinner"></div></div> : error ? <div style={{ color: 'var(--danger)' }}>{error}</div> : (
          <DataTable data={templates} columns={columns} onRowClick={item => navigate(`/email-templates/${item.id}`)}
            actions={item => (
              <div className="actions">
                <button className="btn-icon" onClick={() => navigate(`/email-templates/${item.id}`)}>👁️</button>
                <button className="btn-icon" onClick={() => openEdit(item)}>✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(item.id)}>🗑️</button>
              </div>
            )}
          />
        )}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
            <span className="pagination-info">Page {page} of {totalPages}</span>
            <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        )}
      </div>
      {(showModal || editItem) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Template' : 'Add Template'}</h3>
              <button className="btn-icon" onClick={() => { setShowModal(false); setEditItem(null); }}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Tier</label>
                  <select className="form-input" value={form.tier} onChange={e => setForm({ ...form, tier: e.target.value as typeof form.tier })}>
                    {TIER_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Stage</label>
                  <select className="form-input" value={form.stage} onChange={e => setForm({ ...form, stage: e.target.value as typeof form.stage })}>
                    {STAGE_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Audience Type</label>
                <select className="form-input" value={form.audience_type} onChange={e => setForm({ ...form, audience_type: e.target.value as typeof form.audience_type })}>
                  {AUDIENCE_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Subject</label>
                <input className="form-input" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Body HTML</label>
                <textarea className="form-input" value={form.body_html} onChange={e => setForm({ ...form, body_html: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Body Text</label>
                <textarea className="form-input" value={form.body_text} onChange={e => setForm({ ...form, body_text: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}