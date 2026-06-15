import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, list_test_cases, create_defect, update_defect, delete_defect } from '../api-client';
import type { Defect, DefectCreate, DefectUpdate, DefectListParams, TestCase } from '../types';
import { SEVERITY_OPTIONS, DEFECT_STATUS_OPTIONS, DEFECT_TYPE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Defect[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<DefectListParams>({ search: '', severity: undefined, status: searchParams.get('status') as DefectListParams['status'] || undefined, defect_type: undefined, assigned_to: '', page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Defect | null>(null);
  const [form, setForm] = useState<DefectCreate>({ title: '', description: '', test_case_id: null, severity: 'p2', defect_type: 'logic', assigned_to: null, reported_by: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState<{ id: string; type: string } | null>(null);
  const loadData = async (p: DefectListParams) => {
    setLoading(true);
    try { const res = await list_defects({ ...p, page: p.page || 1 }); setItems(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); list_test_cases({ page_size: 100 }).then(r => setTestCases(r.items)).catch(() => {}); }, [filters]);
  const handleSearch = (val: string) => { if (debounce) clearTimeout(debounce); setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val, page: 1 })), 300)); };
  const handleCreate = async () => { try { await create_defect(form); setShowModal(false); setToast('Defect created'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleUpdate = async () => { if (!editItem) return; try { const updateData: DefectUpdate = { title: form.title, description: form.description, severity: form.severity, defect_type: form.defect_type, assigned_to: form.assigned_to }; await update_defect(editItem.id, updateData); setShowModal(false); setEditItem(null); setToast('Defect updated'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_defect(id); setToast('Defect deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleInlineUpdate = async (item: Defect, field: 'severity' | 'status', value: string) => { try { await update_defect(item.id, { [field]: value }); setDropdownOpen(null); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const openEdit = (item: Defect) => { setEditItem(item); setForm({ title: item.title, description: item.description, test_case_id: item.test_case_id, severity: item.severity, defect_type: item.defect_type, assigned_to: item.assigned_to, reported_by: item.reported_by }); setShowModal(true); };
  const columns: Column<Defect>[] = [
    { key: 'defect_number', header: 'Defect #' },
    { key: 'title', header: 'Title' },
    { key: 'severity', header: 'Severity', render: (v, row) => (<div className="inline-dropdown"><span className={`pill pill-${v}`} onClick={e => { e.stopPropagation(); setDropdownOpen(dropdownOpen?.id === row.id && dropdownOpen?.type === 'severity' ? null : { id: row.id, type: 'severity' }); }}>{String(v).toUpperCase()}</span>{dropdownOpen?.id === row.id && dropdownOpen?.type === 'severity' && (<div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>{SEVERITY_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleInlineUpdate(row, 'severity', s)}>{s.toUpperCase()}</div>)}</div>)}</div>) },
    { key: 'status', header: 'Status', render: (v, row) => (<div className="inline-dropdown"><span className={`pill pill-${String(v).replace('_', '-')}`} onClick={e => { e.stopPropagation(); setDropdownOpen(dropdownOpen?.id === row.id && dropdownOpen?.type === 'status' ? null : { id: row.id, type: 'status' }); }}>{String(v).replace(/_/g, ' ')}</span>{dropdownOpen?.id === row.id && dropdownOpen?.type === 'status' && (<div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>{DEFECT_STATUS_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleInlineUpdate(row, 'status', s)}>{s.replace(/_/g, ' ')}</div>)}</div>)}</div>) },
    { key: 'defect_type', header: 'Type' },
    { key: 'assigned_to', header: 'Assigned To', render: v => v || '-' },
    { key: 'is_overdue', header: '', render: v => v ? <span className="overdue-badge">OVERDUE</span> : null },
  ];
  return (
    <div onClick={() => setDropdownOpen(null)}>
      <div className="page-header"><div><h1 className="page-title">Defects</h1><p className="page-subtitle">Track and manage defects</p></div><button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ title: '', description: '', test_case_id: null, severity: 'p2', defect_type: 'logic', assigned_to: null, reported_by: '' }); setShowModal(true); }}>+ Report Defect</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Search</label><input type="text" className="input search-input" placeholder="Search..." onChange={e => handleSearch(e.target.value)} /></div>
          <div className="filter-group"><label className="filter-label">Severity</label><select className="input" value={filters.severity || ''} onChange={e => setFilters(f => ({ ...f, severity: e.target.value as DefectListParams['severity'] || undefined, page: 1 }))}><option value="">All</option>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as DefectListParams['status'] || undefined, page: 1 }))}><option value="">All</option>{DEFECT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Type</label><select className="input" value={filters.defect_type || ''} onChange={e => setFilters(f => ({ ...f, defect_type: e.target.value as DefectListParams['defect_type'] || undefined, page: 1 }))}><option value="">All</option>{DEFECT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Assigned To</label><input type="text" className="input" placeholder="Filter by assignee..." value={filters.assigned_to || ''} onChange={e => setFilters(f => ({ ...f, assigned_to: e.target.value || undefined, page: 1 }))} /></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (<div className="empty-state"><div className="empty-icon">🐛</div><h3 className="empty-title">No Defects Found</h3><p className="empty-message">Report your first defect</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Report Defect</button></div>) : (
          <><DataTable data={items} columns={columns} onRowClick={r => navigate(`/defects/${r.id}`)} actions={row => (<><button className="btn-icon" onClick={e => { e.stopPropagation(); navigate(`/defects/${row.id}`); }} title="View">👁️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button></>)} /><div className="pagination"><span className="pagination-info">Showing {items.length} of {total}</span><div className="pagination-controls"><button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button><button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button></div></div></>
        )}
      </div>
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Defect' : 'Report Defect'}</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label required">Title</label><input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Description</label><textarea className="form-input" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Test Case</label><select className="form-input" value={form.test_case_id || ''} onChange={e => setForm(f => ({ ...f, test_case_id: e.target.value || null }))}><option value="">None</option>{testCases.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Severity</label><select className="form-input" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value as typeof form.severity }))}>{SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Type</label><select className="form-input" value={form.defect_type} onChange={e => setForm(f => ({ ...f, defect_type: e.target.value as typeof form.defect_type }))}>{DEFECT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}</select></div>
        <div className="form-group"><label className="form-label">Assigned To</label><input className="form-input" value={form.assigned_to || ''} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value || null }))} /></div>
        <div className="form-group"><label className="form-label required">Reported By</label><input className="form-input" value={form.reported_by} onChange={e => setForm(f => ({ ...f, reported_by: e.target.value }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}