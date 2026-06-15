import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_extraction_configs, create_extraction_config, update_extraction_config, delete_extraction_config } from '../api-client';
import type { ExtractionConfigResponse, ExtractionConfigListParams, ExtractionConfigCreateRequest, DocumentType } from '../types';
import { DOCUMENT_TYPE_OPTIONS } from '../types';
export default function ExtractionConfigsPage() {
  const navigate = useNavigate();
  const [configs, setConfigs] = useState<ExtractionConfigResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ExtractionConfigListParams>({ page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ExtractionConfigResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);
  const [form, setForm] = useState<ExtractionConfigCreateRequest>({ name: '', document_type: 'invoice', extraction_fields: [], is_active: true });
  const [fieldsJson, setFieldsJson] = useState('[]');
  const showToast = (message: string, type: 'success' | 'error') => { setToast({ message, type }); setTimeout(() => setToast(null), 4000); };
  const loadData = async (params: ExtractionConfigListParams) => {
    setLoading(true);
    try { const res = await list_extraction_configs(params); setConfigs(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); }
    catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => {
    setProcessing('create');
    try {
      const fields = JSON.parse(fieldsJson);
      await create_extraction_config({ ...form, extraction_fields: fields });
      showToast('Config created', 'success');
      setShowModal(false);
      setForm({ name: '', document_type: 'invoice', extraction_fields: [], is_active: true });
      setFieldsJson('[]');
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setProcessing('edit');
    try {
      const fields = JSON.parse(fieldsJson);
      await update_extraction_config(editItem.id, { ...form, extraction_fields: fields });
      showToast('Config updated', 'success');
      setEditItem(null);
      loadData(filters);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setProcessing(null); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure?')) return;
    try { await delete_extraction_config(id); showToast('Config deleted', 'success'); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleToggle = async (item: ExtractionConfigResponse) => {
    try { await update_extraction_config(item.id, { is_active: !item.is_active }); loadData(filters); }
    catch (e) { showToast((e as Error).message, 'error'); }
  };
  const openEdit = (item: ExtractionConfigResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description || '', document_type: item.document_type, extraction_fields: item.extraction_fields, is_active: item.is_active });
    setFieldsJson(JSON.stringify(item.extraction_fields, null, 2));
  };
  const columns: Column<ExtractionConfigResponse>[] = [
    { key: 'name', header: 'Name', render: (v) => <span style={{ fontWeight: 500 }}>{String(v)}</span> },
    { key: 'document_type', header: 'Document Type', render: (v) => <span style={{ textTransform: 'capitalize' }}>{String(v)}</span> },
    { key: 'extraction_fields', header: 'Fields', render: (v) => `${(v as unknown[]).length} fields` },
    { key: 'is_active', header: 'Status', render: (v) => <span className={`status-badge ${v ? 'status-active' : 'status-inactive'}`}><span className="status-dot" />{v ? 'Active' : 'Inactive'}</span> },
    { key: 'version', header: 'Version', render: (v) => `v${v}` },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell">
        <button className="action-btn" title="View" onClick={() => navigate(`/extraction-configs/${row.id}`)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button className="action-btn" title="Toggle" onClick={() => handleToggle(row)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10"/></svg></button>
        <button className="action-btn" title="Edit" onClick={() => openEdit(row)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button className="action-btn danger" title="Delete" onClick={() => handleDelete(row.id)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
      </div>
    ) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1>Extraction Configs</h1>
        <p>Configure document extraction templates</p>
        <div className="page-actions"><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create Config</button></div>
      </div>
      <div className="filters-bar">
        <div className="filter-group"><label className="filter-label">Search</label><input className="input" placeholder="Search configs..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} /></div>
        <div className="filter-group"><label className="filter-label">Document Type</label><select className="input select" value={filters.document_type || ''} onChange={e => setFilters({ ...filters, document_type: e.target.value as DocumentType || undefined, page: 1 })}><option value="">All Types</option>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="filter-group"><label className="filter-label">Status</label><select className="input select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters({ ...filters, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 })}><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></select></div>
      </div>
      <DataTable data={configs} columns={columns} loading={loading} emptyMessage="No extraction configs found." />
      {totalPages > 1 && <div className="pagination"><span className="pagination-info">Showing {configs.length} of {total}</span><div className="pagination-buttons"><button className="pagination-btn" disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button><button className="pagination-btn" disabled={page === totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button></div></div>}
      {(showModal || editItem) && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setEditItem(null); }}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Config' : 'Create Config'}</h2><button className="modal-close" onClick={() => { setShowModal(false); setEditItem(null); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label required">Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="input" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label required">Document Type</label><select className="input select" value={form.document_type} onChange={e => setForm({ ...form, document_type: e.target.value as DocumentType })}>{DOCUMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
              <div className="form-group"><label className="form-label required">Extraction Fields (JSON)</label><textarea className="input" style={{ minHeight: 150, fontFamily: 'monospace' }} value={fieldsJson} onChange={e => setFieldsJson(e.target.value)} placeholder='[{"field_name": "invoice_number", "field_type": "string", "required": true}]' /></div>
              <div className="form-group"><label className="form-label">Active</label><label className="toggle-switch"><input type="checkbox" checked={form.is_active ?? true} onChange={e => setForm({ ...form, is_active: e.target.checked })} /><span className="toggle-slider" /></label></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditItem(null); }}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={processing !== null}>{processing ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}