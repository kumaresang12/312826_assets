import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_modules } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, ModuleResponse } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const priorityPillClass: Record<string, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
const statusPillClass: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };
export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [defects, setDefects] = useState<DefectResponse[]>([]);
  const [modules, setModules] = useState<ModuleResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || '',
    module_id: searchParams.get('module_id') || undefined,
    priority: (searchParams.get('priority') as DefectListParams['priority']) || undefined,
    status: (searchParams.get('status') as DefectListParams['status']) || undefined,
    sort_by: searchParams.get('sort_by') || 'created_at',
    order: (searchParams.get('order') as 'asc' | 'desc') || 'desc',
    page: Number(searchParams.get('page')) || 1,
    page_size: 20,
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', module_id: '', priority: 'P2' });
  const [saving, setSaving] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    setError(null);
    try {
      const [defectData, moduleData] = await Promise.all([list_defects(params), list_modules({ page_size: 100 })]);
      setDefects(defectData.items);
      setTotal(defectData.total);
      setTotalPages(defectData.total_pages);
      setModules(moduleData.items);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const updateFilters = (updates: Partial<DefectListParams>) => {
    const newFilters = { ...filters, ...updates, page: updates.page ?? 1 };
    setFilters(newFilters);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, String(v)); });
    setSearchParams(params);
  };
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => updateFilters({ search: value }), 300));
  };
  const handleSort = (key: string) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    updateFilters({ sort_by: key, order: newOrder });
  };
  const openCreate = () => { setEditItem(null); setForm({ title: '', module_id: modules[0]?.id || '', priority: 'P2', status: 'open' }); setModalOpen(true); };
  const openEdit = (item: DefectResponse) => { setEditItem(item); setForm({ title: item.title, description: item.description || '', module_id: item.module_id, priority: item.priority, status: item.status, assignee: item.assignee || '', resolution_notes: item.resolution_notes || '' }); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditItem(null); };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editItem) {
        const { module_id, ...updateData } = form;
        const updated = await update_defect(editItem.id, updateData as DefectUpdate);
        setDefects(prev => prev.map(d => d.id === updated.id ? updated : d));
        setToast('Defect updated successfully');
      } else {
        await create_defect(form);
        await loadData(filters);
        setToast('Defect created successfully');
      }
      closeModal();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this defect?')) return;
    try {
      await delete_defect(id);
      setDefects(prev => prev.filter(d => d.id !== id));
      setToast('Defect deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'module_name', header: 'Module' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass[v as string]}`}>{String(v)}</span> },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '—' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search defects..." defaultValue={filters.search} onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.module_id || ''} onChange={e => updateFilters({ module_id: e.target.value || undefined })}>
          <option value="">All Modules</option>
          {modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select className="filter-select" value={filters.priority || ''} onChange={e => updateFilters({ priority: e.target.value as DefectListParams['priority'] || undefined })}>
          <option value="">All Priorities</option>
          {DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => updateFilters({ status: e.target.value as DefectListParams['status'] || undefined })}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <div style={{ flex: 1 }}></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      {loading ? <div className="loading">Loading defects...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : defects.length === 0 ? (
        <div className="empty-state"><p>No defects found.</p><button className="btn btn-primary" onClick={openCreate}>Create Defect</button></div>
      ) : (
        <div className="card">
          <DataTable data={defects} columns={columns} sortBy={filters.sort_by} order={filters.order} onSort={handleSort} actions={(row) => (
            <>
              <button className="btn btn-icon" onClick={() => navigate(`/defects/${row.id}`)} title="View">👁️</button>
              <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
              <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
            </>
          )} />
          <div className="pagination">
            <span className="pagination-info">Showing {defects.length} of {total} defects</span>
            <div className="pagination-controls">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => updateFilters({ page: (filters.page || 1) - 1 })}>Previous</button>
              <span style={{ padding: '0.5rem' }}>Page {filters.page} of {totalPages}</span>
              <button className="btn btn-secondary" disabled={filters.page === totalPages} onClick={() => updateFilters({ page: (filters.page || 1) + 1 })}>Next</button>
            </div>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editItem ? 'Edit Defect' : 'Create Defect'}</h2>
              <button className="btn btn-icon" onClick={closeModal}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label required">Title</label><input type="text" className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required maxLength={200} /></div>
                <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={2000} /></div>
                {!editItem && (
                  <div className="form-group"><label className="form-label required">Module</label><select className="form-select" value={form.module_id} onChange={e => setForm({ ...form, module_id: e.target.value })} required>{modules.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
                )}
                <div className="form-group"><label className="form-label required">Priority</label><select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as DefectCreate['priority'] })} required>{DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status || 'open'} onChange={e => setForm({ ...form, status: e.target.value as DefectCreate['status'] })}>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
                <div className="form-group"><label className="form-label">Assignee</label><input type="text" className="form-input" value={form.assignee || ''} onChange={e => setForm({ ...form, assignee: e.target.value })} maxLength={100} /></div>
                <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm({ ...form, resolution_notes: e.target.value })} maxLength={1000} /></div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}