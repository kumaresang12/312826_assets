import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_configurations, create_configuration, update_configuration, delete_configuration } from '../api-client';
import { CATEGORY_OPTIONS } from '../types';
import type { ConfigurationResponse, ConfigurationListParams, ConfigurationCreateRequest, ConfigurationUpdateRequest, Category } from '../types';
export default function ConfigurationsPage() {
  const [configs, setConfigs] = useState<ConfigurationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ConfigurationListParams>({ search: '', page: 1, page_size: 20 });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editConfig, setEditConfig] = useState<ConfigurationResponse | null>(null);
  const [form, setForm] = useState<ConfigurationCreateRequest>({ key: '', value: '', category: 'general', is_sensitive: false });
  const [editForm, setEditForm] = useState<ConfigurationUpdateRequest>({});
  const [submitting, setSubmitting] = useState(false);
  const [visibleValues, setVisibleValues] = useState<Set<string>>(new Set());
  const loadConfigs = async (params: ConfigurationListParams) => {
    setLoading(true);
    try {
      const res = await get_configurations(params);
      setConfigs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadConfigs(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_configuration(form);
      setToast('Configuration created successfully');
      setShowModal(false);
      setForm({ key: '', value: '', category: 'general', is_sensitive: false });
      loadConfigs(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleUpdate = async () => {
    if (!editConfig) return;
    setSubmitting(true);
    try {
      await update_configuration(editConfig.id, editForm);
      setToast('Configuration updated successfully');
      setEditConfig(null);
      loadConfigs(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (config: ConfigurationResponse) => {
    if (!window.confirm('Are you sure you want to delete this configuration?')) return;
    try {
      await delete_configuration(config.id);
      setToast('Configuration deleted successfully');
      loadConfigs(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (config: ConfigurationResponse) => {
    setEditConfig(config);
    setEditForm({ value: config.value, description: config.description, is_sensitive: config.is_sensitive });
  };
  const toggleVisibility = (id: string) => {
    setVisibleValues((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const getCategoryPill = (category: Category) => {
    const colors: Record<Category, string> = { general: 'pill-blue', security: 'pill-red', notification: 'pill-yellow', integration: 'pill-green' };
    return <span className={`pill ${colors[category]}`}>{category}</span>;
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<ConfigurationResponse>[] = [
    { key: 'key', header: 'Key' },
    { key: 'category', header: 'Category', render: (v) => getCategoryPill(v as Category) },
    {
      key: 'value',
      header: 'Value',
      render: (v, row) => row.is_sensitive ? (
        <span>
          <span className="value-masked">{visibleValues.has(row.id) ? String(v) : '••••••'}</span>
          <button className="toggle-visibility" onClick={(e) => { e.stopPropagation(); toggleVisibility(row.id); }}>{visibleValues.has(row.id) ? '🙈' : '👁️'}</button>
        </span>
      ) : String(v)
    },
    { key: 'description', header: 'Description', render: (v) => (v as string) || '-' },
    { key: 'updated_at', header: 'Updated', render: (v) => formatDate(v as string) },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Configurations</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Configuration</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Key or description..." onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select className="filter-select" value={filters.category || ''} onChange={(e) => setFilters((f) => ({ ...f, category: (e.target.value || undefined) as Category | undefined, page: 1 }))}>
            <option value="">All Categories</option>
            {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <DataTable
          data={configs}
          columns={columns}
          loading={loading}
          emptyMessage="No configurations found"
          actions={(config) => (
            <>
              <button className="btn-icon" title="Edit" onClick={() => openEdit(config)}>✏️</button>
              <button className="btn-icon" title="Delete" onClick={() => handleDelete(config)}>🗑️</button>
            </>
          )}
        />
        {totalPages > 0 && (
          <div className="pagination">
            <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}>Previous</button>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Configuration</h2>
              <button className="btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Key</label>
                <input type="text" className="form-input" value={form.key} onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Value</label>
                <input type="text" className="form-input" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select className="form-select" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as Category }))}>
                  {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={form.is_sensitive || false} onChange={(e) => setForm((f) => ({ ...f, is_sensitive: e.target.checked }))} />
                  <span>Sensitive value</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !form.key || !form.value}>{submitting ? 'Creating...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editConfig && (
        <div className="modal-overlay" onClick={() => setEditConfig(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Configuration</h2>
              <button className="btn-icon" onClick={() => setEditConfig(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Key</label>
                <input type="text" className="form-input" value={editConfig.key} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input type="text" className="form-input" value={editConfig.category} disabled />
              </div>
              <div className="form-group">
                <label className="form-label required">Value</label>
                <input type="text" className="form-input" value={editForm.value || ''} onChange={(e) => setEditForm((f) => ({ ...f, value: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value || null }))} />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input type="checkbox" checked={editForm.is_sensitive || false} onChange={(e) => setEditForm((f) => ({ ...f, is_sensitive: e.target.checked }))} />
                  <span>Sensitive value</span>
                </label>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditConfig(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}