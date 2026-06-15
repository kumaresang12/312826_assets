import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, create_defect, update_defect, delete_defect, list_selenium_tests } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectPriority, DefectStatus, DefectType, SeleniumTestResponse } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS, DEFECT_TYPE_OPTIONS } from '../types';

const priorityPillClass: Record<DefectPriority, string> = { P0: 'pill-red', P1: 'pill-orange', P2: 'pill-yellow', P3: 'pill-gray' };
const statusPillClass: Record<DefectStatus, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray', deferred: 'pill-yellow' };
const typePillClass: Record<DefectType, string> = { migration_bug: 'pill-red', flakiness: 'pill-orange', assertion_mismatch: 'pill-yellow', timing_issue: 'pill-blue', locator_issue: 'pill-purple', framework_bug: 'pill-pink' };

export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [data, setData] = useState<DefectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DefectListParams>({
    status: (searchParams.get('status') as DefectStatus) || undefined,
    priority: (searchParams.get('priority') as DefectPriority) || undefined,
    search: '', page: 1, page_size: 20
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', priority: 'P2', defect_type: 'migration_bug' });
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [seleniumTests, setSeleniumTests] = useState<SeleniumTestResponse[]>([]);
  const [priorityDropdown, setPriorityDropdown] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const load = async (p: DefectListParams) => {
    setLoading(true);
    try { const res = await list_defects(p); setData(res.items); setTotal(res.total); setPage(res.page); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
    finally { setLoading(false); }
  };

  const loadSeleniumTests = async () => {
    try { const res = await list_selenium_tests({ page_size: 100 }); setSeleniumTests(res.items); }
    catch (e) { console.error(e); }
  };

  useEffect(() => { load(filters); loadSeleniumTests(); }, [filters]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const openCreate = () => { setEditItem(null); setForm({ title: '', priority: 'P2', defect_type: 'migration_bug' }); setModalOpen(true); };
  const openEdit = (item: DefectResponse) => { setEditItem(item); setForm({ title: item.title, description: item.description || '', priority: item.priority, defect_type: item.defect_type, selenium_test_id: item.selenium_test_id || undefined, assigned_to: item.assigned_to || '', root_cause: item.root_cause || '', resolution_notes: item.resolution_notes || '' }); setModalOpen(true); };
  const handleSubmit = async () => {
    try {
      if (editItem) await update_defect(editItem.id, form as DefectUpdate);
      else await create_defect(form);
      setModalOpen(false); load(filters); setToast({ msg: editItem ? 'Defect updated' : 'Defect created', type: 'success' });
    } catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this defect?')) return;
    try { await delete_defect(id); load(filters); setToast({ msg: 'Defect deleted', type: 'success' }); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handlePriorityChange = async (id: string, priority: DefectPriority) => {
    try { await update_defect(id, { priority }); load(filters); setPriorityDropdown(null); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };
  const handleStatusChange = async (id: string, status: DefectStatus) => {
    try { await update_defect(id, { status }); load(filters); setStatusDropdown(null); }
    catch (e) { setToast({ msg: (e as Error).message, type: 'error' }); }
  };

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'priority', header: 'Priority', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${priorityPillClass[v as DefectPriority]}`} onClick={e => { e.stopPropagation(); setPriorityDropdown(priorityDropdown === row.id ? null : row.id); }}>{String(v)}</span>
        {priorityDropdown === row.id && (
          <div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>
            {DEFECT_PRIORITY_OPTIONS.map(p => <button key={p} className="inline-dropdown-item" onClick={() => handlePriorityChange(row.id, p)}>{p}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="inline-dropdown">
        <span className={`pill ${statusPillClass[v as DefectStatus]}`} onClick={e => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}>{String(v).replace('_', ' ')}</span>
        {statusDropdown === row.id && (
          <div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>
            {DEFECT_STATUS_OPTIONS.map(s => <button key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>{s.replace('_', ' ')}</button>)}
          </div>
        )}
      </div>
    )},
    { key: 'defect_type', header: 'Type', render: v => <span className={`pill ${typePillClass[v as DefectType]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'assigned_to', header: 'Assigned', render: v => v || '-' },
    { key: 'sla_breached', header: 'SLA', render: (v, row) => v ? <span className="sla-warning">⚠️ Breached</span> : row.sla_due_at ? new Date(row.sla_due_at).toLocaleDateString() : '-' },
    { key: 'created_at', header: 'Created', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions-cell" onClick={e => e.stopPropagation()}>
        <button className="btn btn-sm btn-secondary" onClick={() => navigate(`/defects/${row.id}`)}>View</button>
        <button className="btn-icon" onClick={() => openEdit(row)}>✏️</button>
        <button className="btn-icon" onClick={() => handleDelete(row.id)}>🗑️</button>
      </div>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Defects</h1><p className="page-subtitle">Track and manage migration defects</p></div>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" placeholder="Search..." value={filters.search || ''} onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })} />
        <select className="filter-select" value={filters.priority || ''} onChange={e => setFilters({ ...filters, priority: e.target.value as DefectPriority || undefined, page: 1 })}>
          <option value="">All Priorities</option>
          {DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as DefectStatus || undefined, page: 1 })}>
          <option value="">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.defect_type || ''} onChange={e => setFilters({ ...filters, defect_type: e.target.value as DefectType || undefined, page: 1 })}>
          <option value="">All Types</option>
          {DEFECT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>
      <DataTable data={data} columns={columns} loading={loading} emptyMessage="No defects found" />
      {total > 0 && (
        <div className="pagination">
          <span className="pagination-info">Showing {data.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page * 20 >= total} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">{editItem ? 'Edit Defect' : 'Add Defect'}</h3><button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="form-label">Title<span className="required">*</span></label><input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Description</label><textarea className="form-textarea" value={form.description || ''} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Priority<span className="required">*</span></label><select className="form-select" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value as DefectPriority })}>{DEFECT_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Type<span className="required">*</span></label><select className="form-select" value={form.defect_type} onChange={e => setForm({ ...form, defect_type: e.target.value as DefectType })}>{DEFECT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Selenium Test</label><select className="form-select" value={form.selenium_test_id || ''} onChange={e => setForm({ ...form, selenium_test_id: e.target.value || undefined })}><option value="">None</option>{seleniumTests.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
              <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={e => setForm({ ...form, assigned_to: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Root Cause</label><input className="form-input" value={form.root_cause || ''} onChange={e => setForm({ ...form, root_cause: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Resolution Notes</label><textarea className="form-textarea" value={form.resolution_notes || ''} onChange={e => setForm({ ...form, resolution_notes: e.target.value })} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}