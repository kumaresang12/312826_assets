import { useState, useEffect } from 'react';
import { list_milestones, create_milestone, update_milestone, delete_milestone } from '../api-client';
import type { Milestone, MilestoneCreate, MilestoneUpdate, MilestoneListParams } from '../types';
import { MILESTONE_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function MilestonesPage() {
  const [items, setItems] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<MilestoneListParams>({ week_number: undefined, status: undefined, page: 1, page_size: 20 });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Milestone | null>(null);
  const [form, setForm] = useState<MilestoneCreate>({ name: '', description: '', week_number: 1, due_date: '', deliverables: [], notes: null });
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const loadData = async (p: MilestoneListParams) => {
    setLoading(true);
    try { const res = await list_milestones({ ...p, page: p.page || 1 }); setItems(res.items); setTotal(res.total); setPage(res.page); setTotalPages(res.total_pages); } catch (e) { setError((e as Error).message); } finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleCreate = async () => { try { await create_milestone(form); setShowModal(false); setForm({ name: '', description: '', week_number: 1, due_date: '', deliverables: [], notes: null }); setToast('Milestone created'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleUpdate = async () => { if (!editItem) return; try { const updateData: MilestoneUpdate = { name: form.name, description: form.description, due_date: form.due_date, deliverables: form.deliverables, notes: form.notes }; await update_milestone(editItem.id, updateData); setShowModal(false); setEditItem(null); setToast('Milestone updated'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleDelete = async (id: string) => { if (!window.confirm('Are you sure?')) return; try { await delete_milestone(id); setToast('Milestone deleted'); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const handleStatusChange = async (item: Milestone, newStatus: MilestoneListParams['status']) => { try { await update_milestone(item.id, { status: newStatus }); setDropdownOpen(null); loadData(filters); } catch (e) { setToast((e as Error).message); } };
  const openEdit = (item: Milestone) => { setEditItem(item); setForm({ name: item.name, description: item.description, week_number: item.week_number, due_date: item.due_date, deliverables: item.deliverables, notes: item.notes }); setShowModal(true); };
  const getProgressClass = (pct: number) => pct < 33 ? 'low' : pct < 66 ? 'medium' : 'high';
  const columns: Column<Milestone>[] = [
    { key: 'name', header: 'Name' },
    { key: 'week_number', header: 'Week', render: v => `Week ${v}` },
    { key: 'status', header: 'Status', render: (v, row) => (<div className="inline-dropdown"><span className={`pill pill-${String(v).replace('_', '-')}`} onClick={e => { e.stopPropagation(); setDropdownOpen(dropdownOpen === row.id ? null : row.id); }}>{String(v).replace(/_/g, ' ')}</span>{dropdownOpen === row.id && (<div className="inline-dropdown-menu" onClick={e => e.stopPropagation()}>{MILESTONE_STATUS_OPTIONS.map(s => <div key={s} className="inline-dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace(/_/g, ' ')}</div>)}</div>)}</div>) },
    { key: 'due_date', header: 'Due Date', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'completion_percentage', header: 'Progress', render: v => (<div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div className="progress-bar" style={{ width: '100px' }}><div className={`progress-fill ${getProgressClass(Number(v))}`} style={{ width: `${v}%` }} /></div><span style={{ fontSize: '12px' }}>{v}%</span></div>) },
  ];
  return (
    <div onClick={() => setDropdownOpen(null)}>
      <div className="page-header"><div><h1 className="page-title">Milestones</h1><p className="page-subtitle">Track migration milestones</p></div><button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', description: '', week_number: 1, due_date: '', deliverables: [], notes: null }); setShowModal(true); }}>+ Add Milestone</button></div>
      <div className="card">
        <div className="filters-bar">
          <div className="filter-group"><label className="filter-label">Week</label><select className="input" value={filters.week_number || ''} onChange={e => setFilters(f => ({ ...f, week_number: e.target.value ? Number(e.target.value) : undefined, page: 1 }))}><option value="">All Weeks</option>{[1, 2, 3, 4].map(w => <option key={w} value={w}>Week {w}</option>)}</select></div>
          <div className="filter-group"><label className="filter-label">Status</label><select className="input" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as MilestoneListParams['status'] || undefined, page: 1 }))}><option value="">All</option>{MILESTONE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select></div>
        </div>
        {loading ? <div className="loading-spinner"><div className="spinner" /></div> : error ? <p style={{ color: 'var(--error)' }}>{error}</p> : items.length === 0 ? (<div className="empty-state"><div className="empty-icon">🏁</div><h3 className="empty-title">No Milestones Found</h3><p className="empty-message">Create your first milestone</p><button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Milestone</button></div>) : (
          <><DataTable data={items} columns={columns} actions={row => (<><button className="btn-icon" onClick={e => { e.stopPropagation(); openEdit(row); }} title="Edit">✏️</button><button className="btn-icon" onClick={e => { e.stopPropagation(); handleDelete(row.id); }} title="Delete">🗑️</button></>)} /><div className="pagination"><span className="pagination-info">Showing {items.length} of {total}</span><div className="pagination-controls"><button className="pagination-btn" disabled={page <= 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button><button className="pagination-btn" disabled={page >= totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button></div></div></>
        )}
      </div>
      {showModal && (<div className="modal-overlay" onClick={() => setShowModal(false)}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><h2 className="modal-title">{editItem ? 'Edit Milestone' : 'Create Milestone'}</h2><button className="btn-icon" onClick={() => setShowModal(false)}>✕</button></div><div className="modal-body">
        <div className="form-group"><label className="form-label required">Name</label><input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Description</label><textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label required">Week Number</label><select className="form-input" value={form.week_number} onChange={e => setForm(f => ({ ...f, week_number: Number(e.target.value) }))}>{[1, 2, 3, 4].map(w => <option key={w} value={w}>Week {w}</option>)}</select></div>
        <div className="form-group"><label className="form-label required">Due Date</label><input type="date" className="form-input" value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} /></div>
        <div className="form-group"><label className="form-label">Deliverables (one per line)</label><textarea className="form-input" value={(form.deliverables || []).join('\n')} onChange={e => setForm(f => ({ ...f, deliverables: e.target.value.split('\n').filter(Boolean) }))} /></div>
        <div className="form-group"><label className="form-label">Notes</label><textarea className="form-input" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} /></div>
      </div><div className="modal-footer"><button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate}>{editItem ? 'Update' : 'Create'}</button></div></div></div>)}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}