import { useState, useEffect } from 'react';
import { list_email_templates, create_email_template, update_email_template, delete_email_template } from '../api-client';
import type { EmailTemplateResponse, EmailTemplateCreate, EmailTemplateUpdate, EmailTemplateListParams } from '../types';
import { TEMPLATE_TYPE_OPTIONS, TRACK_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function EmailTemplatesPage() {
  const [templates, setTemplates] = useState<EmailTemplateResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<EmailTemplateListParams>({ search: '', template_type: undefined, track: undefined, page: 1, page_size: 20 });
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplateResponse | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplateResponse | null>(null);
  const [createForm, setCreateForm] = useState<EmailTemplateCreate>({ name: '', subject: '', body_html: '', template_type: 'welcome' });
  const [editForm, setEditForm] = useState<EmailTemplateUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const loadTemplates = async (params: EmailTemplateListParams) => {
    setLoading(true);
    setError(null);
    try {
      const res = await list_email_templates(params);
      setTemplates(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadTemplates(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    if (!createForm.name || !createForm.subject || !createForm.body_html) { setToast('Name, subject, and body are required'); return; }
    setSubmitting(true);
    try {
      await create_email_template(createForm);
      setToast('Template created');
      setShowCreateModal(false);
      setCreateForm({ name: '', subject: '', body_html: '', template_type: 'welcome' });
      loadTemplates(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleEdit = (template: EmailTemplateResponse) => {
    setEditingTemplate(template);
    setEditForm({ name: template.name, subject: template.subject, body_html: template.body_html, body_text: template.body_text || '', track: template.track, sequence_order: template.sequence_order });
    setShowEditModal(true);
  };
  const handleUpdate = async () => {
    if (!editingTemplate) return;
    setSubmitting(true);
    try {
      await update_email_template(editingTemplate.id, editForm);
      setToast('Template updated');
      setShowEditModal(false);
      setEditingTemplate(null);
      loadTemplates(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (template: EmailTemplateResponse) => {
    if (!window.confirm(`Delete template "${template.name}"?`)) return;
    try {
      await delete_email_template(template.id);
      setToast('Template deleted');
      loadTemplates(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleView = (template: EmailTemplateResponse) => {
    setPreviewTemplate(template);
    setShowPreviewModal(true);
  };
  const columns: Column<EmailTemplateResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'template_code', header: 'Code', render: (_, row) => row.template_code || '-' },
    { key: 'template_type', header: 'Type', render: (_, row) => <span className={`pill pill-${row.template_type}`}>{row.template_type}</span> },
    { key: 'track', header: 'Track', render: (_, row) => row.track ? <span className={`pill track-${row.track}`}>{row.track}</span> : '-' },
    { key: 'sequence_order', header: 'Order', render: (_, row) => row.sequence_order ?? '-' },
    { key: 'subject', header: 'Subject', render: (_, row) => <span style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>{row.subject}</span> }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Email Templates ({total})</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>+ Add Template</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Template name..." onChange={e => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.template_type || ''} onChange={e => setFilters(f => ({ ...f, template_type: e.target.value as EmailTemplateListParams['template_type'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TEMPLATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Track</label>
          <select className="filter-select" value={filters.track || ''} onChange={e => setFilters(f => ({ ...f, track: e.target.value as EmailTemplateListParams['track'] || undefined, page: 1 }))}>
            <option value="">All</option>
            {TRACK_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"></div>Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : (
        <>
          <DataTable<EmailTemplateResponse> data={templates} columns={columns} keyField="id" onView={handleView} onEdit={handleEdit} onDelete={handleDelete} />
          <div className="pagination">
            <div className="pagination-info">Page {page} of {totalPages} ({total} total)</div>
            <div className="pagination-btns">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        </>
      )}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create Email Template</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input type="text" className="form-input" value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Template Code</label>
                <input type="text" className="form-input" value={createForm.template_code || ''} onChange={e => setCreateForm(f => ({ ...f, template_code: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Subject</label>
                <input type="text" className="form-input" value={createForm.subject} onChange={e => setCreateForm(f => ({ ...f, subject: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Body HTML</label>
                <textarea className="form-textarea" style={{ minHeight: '150px' }} value={createForm.body_html} onChange={e => setCreateForm(f => ({ ...f, body_html: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Body Text</label>
                <textarea className="form-textarea" value={createForm.body_text || ''} onChange={e => setCreateForm(f => ({ ...f, body_text: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select className="form-select" value={createForm.template_type} onChange={e => setCreateForm(f => ({ ...f, template_type: e.target.value as EmailTemplateCreate['template_type'] }))}>
                  {TEMPLATE_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Track</label>
                <select className="form-select" value={createForm.track || ''} onChange={e => setCreateForm(f => ({ ...f, track: e.target.value as EmailTemplateCreate['track'] || null }))}>
                  <option value="">None</option>
                  {TRACK_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sequence Order</label>
                <input type="number" className="form-input" min="1" value={createForm.sequence_order ?? ''} onChange={e => setCreateForm(f => ({ ...f, sequence_order: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {showEditModal && editingTemplate && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Email Template</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input type="text" className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input type="text" className="form-input" value={editForm.subject || ''} onChange={e => setEditForm(f => ({ ...f, subject: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Body HTML</label>
                <textarea className="form-textarea" style={{ minHeight: '150px' }} value={editForm.body_html || ''} onChange={e => setEditForm(f => ({ ...f, body_html: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Body Text</label>
                <textarea className="form-textarea" value={editForm.body_text || ''} onChange={e => setEditForm(f => ({ ...f, body_text: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Track</label>
                <select className="form-select" value={editForm.track || ''} onChange={e => setEditForm(f => ({ ...f, track: e.target.value as EmailTemplateUpdate['track'] || null }))}>
                  <option value="">None</option>
                  {TRACK_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sequence Order</label>
                <input type="number" className="form-input" min="1" value={editForm.sequence_order ?? ''} onChange={e => setEditForm(f => ({ ...f, sequence_order: e.target.value ? Number(e.target.value) : null }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowEditModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {showPreviewModal && previewTemplate && (
        <div className="modal-overlay" onClick={() => setShowPreviewModal(false)}>
          <div className="modal" style={{ maxWidth: '700px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{previewTemplate.name}</h3>
              <button className="modal-close" onClick={() => setShowPreviewModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem' }}>
                <strong>Subject:</strong> {previewTemplate.subject}
              </div>
              <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span className={`pill pill-${previewTemplate.template_type}`}>{previewTemplate.template_type}</span>
                {previewTemplate.track && <span className={`pill track-${previewTemplate.track}`}>{previewTemplate.track}</span>}
                {previewTemplate.sequence_order && <span className="pill" style={{ background: 'var(--bg-tertiary)' }}>Order: {previewTemplate.sequence_order}</span>}
              </div>
              <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius)', padding: '1rem', background: 'white', maxHeight: '300px', overflow: 'auto' }}>
                <div dangerouslySetInnerHTML={{ __html: previewTemplate.body_html }} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowPreviewModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}