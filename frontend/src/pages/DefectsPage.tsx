import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectPriority, DefectStatus, ComponentResponse, DefectListParams } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
export default function DefectsPage() {
  const [searchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DefectListParams>({ search: searchParams.get('search') || '', priority: (searchParams.get('priority') as DefectPriority) || undefined, status: (searchParams.get('status') as DefectStatus) || undefined, component_id: searchParams.get('component_id') || '', sort_by: 'created_at', order: 'desc', page: 1, page_size: 20 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDefect, setEditingDefect] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', priority: 'p2', status: 'open' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [inlineDropdown, setInlineDropdown] = useState<{ id: string; field: string } | null>(null);
  const loadDefects = async (params: DefectListParams) => {
    try {
      setLoading(true);
      const cleanParams: DefectListParams = {};
      if (params.search) cleanParams.search = params.search;
      if (params.priority) cleanParams.priority = params.priority;
      if (params.status) cleanParams.status = params.status;
      if (params.component_id) cleanParams.component_id = params.component_id;
      if (params.sort_by) cleanParams.sort_by = params.sort_by;
      if (params.order) cleanParams.order = params.order;
      cleanParams.page = params.page || 1;
      cleanParams.page_size = params.page_size || 20;
      const data = await list_defects(cleanParams);
      setDefects(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const loadComponents = async () => {
      try {
        const data = await list_components({ page_size: 100 });
        setComponents(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadComponents();
  }, []);
  useEffect(() => { loadDefects(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters({ ...filters, search: value, page: 1 }); }, 300);
    setDebounce(t);
  };
  const openCreate = () => {
    setEditingDefect(null);
    setForm({ title: '', priority: 'p2', status: 'open' });
    setModalOpen(true);
  };
  const openEdit = (defect: DefectResponse) => {
    setEditingDefect(defect);
    setForm({ title: defect.title, description: defect.description || '', component_id: defect.component_id || undefined, priority: defect.priority, status: defect.status, assignee: defect.assignee || '', reproduction_steps: defect.reproduction_steps || '' });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDefect) {
        const updated = await update_defect(editingDefect.id, form as DefectUpdate);
        setDefects(defects.map(d => d.id === updated.id ? updated : d));
        setToast('Defect updated');
      } else {
        await create_defect(form);
        loadDefects(filters);
        setToast('Defect created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (defect: DefectResponse) => {
    if (!window.confirm(`Delete defect "${defect.title}"?`)) return;
    try {
      await delete_defect(defect.id);
      setDefects(defects.filter(d => d.id !== defect.id));
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleInlineStatusChange = async (defect: DefectResponse, newStatus: DefectStatus) => {
    try {
      const updated = await update_defect(defect.id, { status: newStatus });
      setDefects(defects.map(d => d.id === updated.id ? updated : d));
      setInlineDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleInlinePriorityChange = async (defect: DefectResponse, newPriority: DefectPriority) => {
    try {
      const updated = await update_defect(defect.id, { priority: newPriority });
      setDefects(defects.map(d => d.id === updated.id ? updated : d));
      setInlineDropdown(null);
      setToast('Priority updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSort = (key: keyof DefectResponse) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    setFilters({ ...filters, sort_by: String(key), order: newOrder, page: 1 });
  };
  const getPriorityPill = (priority: DefectPriority, defect: DefectResponse) => {
    const colors: Record<DefectPriority, string> = { p0: 'pill-red', p1: 'pill-orange', p2: 'pill-yellow', p3: 'pill-gray' };
    const labels: Record<DefectPriority, string> = { p0: 'P0 Critical', p1: 'P1 High', p2: 'P2 Medium', p3: 'P3 Low' };
    return (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${colors[priority]}`} onClick={(e) => { e.stopPropagation(); setInlineDropdown(inlineDropdown?.id === defect.id && inlineDropdown?.field === 'priority' ? null : { id: defect.id, field: 'priority' }); }}>{labels[priority]}</span>
        {inlineDropdown?.id === defect.id && inlineDropdown?.field === 'priority' && (
          <div className="inline-dropdown" onClick={(e) => e.stopPropagation()}>
            {DEFECT_PRIORITY_OPTIONS.map(p => <div key={p} className="inline-dropdown-item" onClick={() => handleInlinePriorityChange(defect, p)}>{labels[p]}</div>)}
          </div>
        )}
      </div>
    );
  };
  const getStatusPill = (status: DefectStatus, defect: DefectResponse) => {
    const colors: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-teal', closed: 'pill-gray' };
    return (
      <div style={{ position: 'relative' }}>
        <span className={`pill ${colors[status]}`} onClick={(e) => { e.stopPropagation(); setInlineDropdown(inlineDropdown?.id === defect.id && inlineDropdown?.field === 'status' ? null : { id: defect.id, field: 'status' }); }}>{status.replace('_', ' ')}</span>
        {inlineDropdown?.id === defect.id && inlineDropdown?.field === 'status' && (
          <div className="inline-dropdown" onClick={(e) => e.stopPropagation()}>
            {DEFECT_STATUS_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleInlineStatusChange(defect, s)}>{s.replace('_', ' ')}</div>)}
          </div>
        )}
      </div>
    );
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: '#' },
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (_, row) => getPriorityPill(row.priority, row) },
    { key: 'status', header: 'Status', render: (_, row) => getStatusPill(row.status, row) },
    { key: 'component_name', header: 'Component', render: (v) => v || '—' },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
    { key: 'id', header: 'Actions', sortable: false, render: (_, row) => (
      <div className="actions">
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
        <button className="btn btn-icon btn-sm" onClick={(e) => { e.stopPropagation(); handleDelete(row); }}>🗑️</button>
      </div>
    )},
  ];
  return (
    <div onClick={() => setInlineDropdown(null)}>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input type="text" className="form-input" placeholder="Search defects..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        </div>
        <div className="form-group">
          <label className="form-label">Priority</label>
          <select className="form-select" value={filters.priority || ''} onChange={(e) => setFilters({ ...filters, priority: (e.target.value as DefectPriority) || undefined, page: 1 })}>
            <option value="">All</option>
            {DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-select" value={filters.status || ''} onChange={(e) => setFilters({ ...filters, status: (e.target.value as DefectStatus) || undefined, page: 1 })}>
            <option value="">All</option>
            {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Component</label>
          <select className="form-select" value={filters.component_id || ''} onChange={(e) => setFilters({ ...filters, component_id: e.target.value || undefined, page: 1 })}>
            <option value="">All</option>
            {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      {loading ? <div className="loading">Loading defects...</div> : error ? <div className="empty-state card"><h3>Error</h3><p>{error}</p></div> : defects.length === 0 ? (
        <div className="empty-state card">
          <h3>No defects found</h3>
          <p>Report a defect to start tracking issues.</p>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
        </div>
      ) : (
        <>
          <DataTable data={defects} columns={columns} keyExtractor={(row) => row.id} onSort={handleSort} sortBy={filters.sort_by as keyof DefectResponse} sortOrder={filters.order as 'asc' | 'desc'} />
          <div className="pagination">
            <button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>← Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
              if (p > totalPages) return null;
              return <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>;
            })}
            <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next →</button>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingDefect ? 'Edit Defect' : 'Create Defect'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input type="text" className="form-input" maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" maxLength={5000} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">None</option>
                    {components.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as DefectPriority })} required>
                    {DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                    {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <input type="text" className="form-input" maxLength={100} value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Reproduction Steps</label>
                  <textarea className="form-textarea" maxLength={5000} value={form.reproduction_steps || ''} onChange={(e) => setForm({ ...form, reproduction_steps: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}