import { useState, useEffect } from 'react';
import { list_configurations, list_workloads, create_configuration, update_configuration, delete_configuration } from '../api-client';
import { DOC_TYPE_OPTIONS } from '../types';
import type { ConfigurationResponse, ConfigurationCreate, ConfigurationUpdate, ConfigurationListParams, WorkloadResponse, DocType } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
function getDocTypePill(docType: DocType) {
  const colors: Record<DocType, string> = { iac_template: 'blue', network_diagram: 'green', security_policy: 'red', runbook: 'yellow', compliance_report: 'purple' };
  return <span className={`pill pill-${colors[docType]}`}>{docType.replace('_', ' ')}</span>;
}
export default function ConfigurationsPage() {
  const [configurations, setConfigurations] = useState<ConfigurationResponse[]>([]);
  const [workloads, setWorkloads] = useState<WorkloadResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ConfigurationListParams>({
    workload_id: undefined,
    doc_type: undefined,
    search: '',
    page: 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ConfigurationResponse | null>(null);
  const [form, setForm] = useState<ConfigurationCreate>({ workload_id: '', doc_type: 'iac_template', title: '', content: '', version: '1.0' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadWorkloads = async () => {
    try {
      const res = await list_workloads({ page_size: 100 });
      setWorkloads(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadData = async (params: ConfigurationListParams) => {
    setLoading(true);
    try {
      const res = await list_configurations(params);
      setConfigurations(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadWorkloads();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters(f => ({ ...f, search: value, page: 1 })), 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditingItem(null);
    setForm({ workload_id: workloads[0]?.id || '', doc_type: 'iac_template', title: '', content: '', version: '1.0' });
    setModalOpen(true);
  };
  const openEdit = (item: ConfigurationResponse) => {
    setEditingItem(item);
    setForm({ workload_id: item.workload_id, doc_type: item.doc_type, title: item.title, content: item.content, version: item.version });
    setModalOpen(true);
  };
  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingItem) {
        const updateData: ConfigurationUpdate = { doc_type: form.doc_type, title: form.title, content: form.content, version: form.version };
        await update_configuration(editingItem.id, updateData);
        showToast('Configuration updated', 'success');
      } else {
        await create_configuration(form);
        showToast('Configuration created', 'success');
      }
      setModalOpen(false);
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this configuration?')) return;
    try {
      await delete_configuration(id);
      showToast('Configuration deleted', 'success');
      loadData(filters);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<ConfigurationResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'workload_name', header: 'Workload' },
    { key: 'doc_type', header: 'Type', render: (v) => getDocTypePill(v as DocType) },
    { key: 'version', header: 'Version' },
    { key: 'updated_at', header: 'Updated', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Configurations</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Configuration</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by title..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.workload_id || ''} onChange={e => setFilters(f => ({ ...f, workload_id: e.target.value || undefined, page: 1 }))}>
          <option value="">All Workloads</option>
          {workloads.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select className="filter-select" value={filters.doc_type || ''} onChange={e => setFilters(f => ({ ...f, doc_type: e.target.value as DocType || undefined, page: 1 }))}>
          <option value="">All Types</option>
          {DOC_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable
        data={configurations}
        columns={columns}
        loading={loading}
        emptyMessage="No configurations found. Click +Add Configuration to create one."
        actions={(row) => (
          <>
            <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Prev</button>
          <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
          <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingItem ? 'Edit Configuration' : 'Add Configuration'}</h3>
              <button className="icon-btn" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Workload</label>
                <select className="form-select" value={form.workload_id} onChange={e => setForm({ ...form, workload_id: e.target.value })} disabled={!!editingItem}>
                  <option value="">Select workload...</option>
                  {workloads.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required">Document Type</label>
                  <select className="form-select" value={form.doc_type} onChange={e => setForm({ ...form, doc_type: e.target.value as DocType })}>
                    {DOC_TYPE_OPTIONS.map(d => <option key={d} value={d}>{d.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Version</label>
                  <input type="text" className="form-input" value={form.version || ''} onChange={e => setForm({ ...form, version: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label required">Content</label>
                <textarea className="form-textarea code" style={{ minHeight: '200px' }} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}