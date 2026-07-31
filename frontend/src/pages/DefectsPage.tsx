import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_components } from '../api-client';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams, Priority, DefectStatus, Component } from '../types';
import { PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';

const priorityPillClass = (p: Priority) => ({ p1: 'pill-red', p2: 'pill-orange', p3: 'pill-amber', p4: 'pill-gray' }[p]);
const statusPillClass = (s: DefectStatus) => ({ open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' }[s]);

export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState<Defect[]>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Defect | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || '',
    priority: (searchParams.get('priority') as Priority) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', description: '', priority: 'p3', reporter: '' });
  const [saving, setSaving] = useState(false);

  const loadData = async (p: number = page) => {
    setLoading(true);
    try {
      const res = await list_defects({ ...filters, page: p, page_size: 20 });
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadComponents = async () => {
    try {
      const res = await list_components({ page_size: 100 });
      setComponents(res.items);
    } catch (e) { /* ignore */ }
  };

  useEffect(() => { loadData(1); }, [filters]);
  useEffect(() => { loadComponents(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val || undefined }));
      setSearchParams((sp) => { val ? sp.set('search', val) : sp.delete('search'); return sp; });
    }, 300);
    setDebounce(t);
  };

  const handleFilterChange = (key: keyof DefectListParams, val: string) => {
    setFilters((f) => ({ ...f, [key]: val || undefined }));
    setSearchParams((sp) => { val ? sp.set(key, val) : sp.delete(key); return sp; });
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ title: '', description: '', priority: 'p3', reporter: '' });
    setModalOpen(true);
  };

  const openEdit = (item: Defect) => {
    setEditItem(item);
    setForm({ title: item.title, description: item.description, priority: item.priority, status: item.status, component_id: item.component_id || undefined, assignee: item.assignee || '', reporter: item.reporter });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const updated = await update_defect(editItem.id, form as DefectUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        setToast('Defect updated');
      } else {
        await create_defect(form);
        await loadData(1);
        setToast('Defect created');
      }
      setModalOpen(false);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try {
      await delete_defect(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setToast('Defect deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handlePriorityChange = async (item: Defect, newPriority: Priority) => {
    try {
      const updated = await update_defect(item.id, { priority: newPriority });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (item: Defect, newStatus: DefectStatus) => {
    try {
      const updated = await update_defect(item.id, { status: newStatus });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (v, row) => (
      <select className="inline-select" value={String(v)} onClick={(e) => e.stopPropagation()} onChange={(e) => handlePriorityChange(row, e.target.value as Priority)}>
        {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
      </select>
    )},
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onClick={(e) => e.stopPropagation()} onChange={(e) => handleStatusChange(row, e.target.value as DefectStatus)}>
        {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { key: 'component_name', header: 'Component', render: (v) => String(v || '-') },
    { key: 'reporter', header: 'Reporter' },
    { key: 'assignee', header: 'Assignee', render: (v) => String(v || '-') },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div style={{ display: 'flex', gap: '0.25rem' }} onClick={(e) => e.stopPropagation()}>
        <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
        <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
      </div>
    )},
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <>
            <DataTable<Defect> data={items} columns={columns} keyField="id" onRowClick={(row) => navigate(`/defects/${row.id}`)} />
            {totalPages > 1 && (
              <div className="pagination">
                <button disabled={page <= 1} onClick={() => loadData(page - 1)}>Prev</button>
                <span>Page {page} of {totalPages} ({total} total)</span>
                <button disabled={page >= totalPages} onClick={() => loadData(page + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Create Defect'}</h2>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input className="form-input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label required">Description</label>
                  <textarea className="form-textarea" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Priority</label>
                    <select className="form-select" required value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                      {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                    </select>
                  </div>
                  {editItem && (
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                        {DEFECT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <label className="form-label">Component</label>
                  <select className="form-select" value={form.component_id || ''} onChange={(e) => setForm({ ...form, component_id: e.target.value || undefined })}>
                    <option value="">No component</option>
                    {components.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label required">Reporter</label>
                    <input className="form-input" required value={form.reporter} onChange={(e) => setForm({ ...form, reporter: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assignee</label>
                    <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
                  </div>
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