import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_route_templates, create_route_template, update_route_template, delete_route_template, clone_route_template, list_stops } from '../api-client';
import type { RouteTemplate, RouteTemplateCreate, RouteTemplateUpdate, RouteTemplateListParams, Stop } from '../types';
import { ROUTE_TEMPLATE_TYPE_OPTIONS, VEHICLE_TYPE_OPTIONS, LICENSE_CLASS_OPTIONS, OPERATING_DAY_OPTIONS } from '../types';

const typeColors: Record<string, string> = { delivery: 'pill-blue', pickup: 'pill-green', mixed: 'pill-purple', shuttle: 'pill-orange' };
const dayAbbrev: Record<string, string> = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };

export default function RouteTemplatesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<RouteTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RouteTemplateListParams>({ page: 1, page_size: 20 });
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [editItem, setEditItem] = useState<RouteTemplate | null>(null);
  const [cloneItem, setCloneItem] = useState<RouteTemplate | null>(null);
  const [cloneName, setCloneName] = useState('');
  const [form, setForm] = useState<RouteTemplateCreate>({ name: '', type: 'delivery', estimated_duration_minutes: 60, required_vehicle_type: 'van', required_license_class: 'B', operating_days: [], stop_ids: [] });
  const [stops, setStops] = useState<Stop[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: RouteTemplateListParams) => {
    setLoading(true);
    try {
      const res = await list_route_templates(params);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  };

  const loadStops = async () => {
    try {
      const res = await list_stops({ page_size: 100, is_active: true });
      setStops(res.items);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { loadData(filters); }, [filters]);
  useEffect(() => { loadStops(); }, []);

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => { setFilters(f => ({ ...f, search: value || undefined, page: 1 })); }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_route_template(form);
      setShowModal(false);
      setForm({ name: '', type: 'delivery', estimated_duration_minutes: 60, required_vehicle_type: 'van', required_license_class: 'B', operating_days: [], stop_ids: [] });
      loadData(filters);
      setToast('Template created successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    setSubmitting(true);
    try {
      const data: RouteTemplateUpdate = { ...form };
      await update_route_template(editItem.id, data);
      setShowModal(false);
      setEditItem(null);
      loadData(filters);
      setToast('Template updated successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (item: RouteTemplate) => {
    if (!window.confirm(`Delete template "${item.name}"?`)) return;
    try {
      await delete_route_template(item.id);
      loadData(filters);
      setToast('Template deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleClone = async () => {
    if (!cloneItem) return;
    setSubmitting(true);
    try {
      await clone_route_template(cloneItem.id, { name: cloneName });
      setShowCloneModal(false);
      setCloneItem(null);
      setCloneName('');
      loadData(filters);
      setToast('Template cloned successfully');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', type: 'delivery', estimated_duration_minutes: 60, required_vehicle_type: 'van', required_license_class: 'B', operating_days: [], stop_ids: [] });
    setShowModal(true);
  };

  const openEdit = (item: RouteTemplate) => {
    setEditItem(item);
    setForm({
      name: item.name, type: item.type, estimated_duration_minutes: item.estimated_duration_minutes,
      required_vehicle_type: item.required_vehicle_type, required_capacity_weight: item.required_capacity_weight,
      required_capacity_volume: item.required_capacity_volume, required_license_class: item.required_license_class,
      required_certifications: item.required_certifications, operating_days: item.operating_days as any,
      default_start_time: item.default_start_time, stop_ids: item.stops.map(s => s.id), notes: item.notes
    });
    setShowModal(true);
  };

  const openClone = (item: RouteTemplate) => {
    setCloneItem(item);
    setCloneName(`${item.name} (Copy)`);
    setShowCloneModal(true);
  };

  const toggleDay = (day: string) => {
    setForm(f => {
      const days = f.operating_days.includes(day as any) ? f.operating_days.filter(d => d !== day) : [...f.operating_days, day as any];
      return { ...f, operating_days: days };
    });
  };

  const toggleStop = (id: string) => {
    setForm(f => {
      const ids = f.stop_ids.includes(id) ? f.stop_ids.filter(s => s !== id) : [...f.stop_ids, id];
      return { ...f, stop_ids: ids };
    });
  };

  const columns: Column<RouteTemplate>[] = [
    { key: 'name', header: 'Name' },
    { key: 'type', header: 'Type', render: v => <span className={`pill ${typeColors[v as string]}`}>{v as string}</span> },
    { key: 'estimated_duration_minutes', header: 'Duration', render: v => `${v} min` },
    { key: 'required_vehicle_type', header: 'Vehicle Type' },
    { key: 'required_license_class', header: 'License' },
    { key: 'operating_days', header: 'Operating Days', render: v => <div className="badge-list">{(v as string[]).map(d => <span key={d} className="badge">{dayAbbrev[d] || d}</span>)}</div> },
    { key: 'stop_count', header: 'Stops' },
    { key: 'is_active', header: 'Status', render: v => <span className={`pill ${v ? 'pill-green' : 'pill-gray'}`}>{v ? 'Active' : 'Inactive'}</span> }
  ];

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Route Templates</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Create Template</button>
      </div>
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input type="text" className="filter-input" placeholder="Search name..." onChange={e => handleSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="filter-select" value={filters.type || ''} onChange={e => setFilters(f => ({ ...f, type: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {ROUTE_TEMPLATE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Operating Day</label>
          <select className="filter-select" value={filters.operating_day || ''} onChange={e => setFilters(f => ({ ...f, operating_day: e.target.value as any || undefined, page: 1 }))}>
            <option value="">All</option>
            {OPERATING_DAY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Active</label>
          <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => setFilters(f => ({ ...f, is_active: e.target.value === '' ? undefined : e.target.value === 'true', page: 1 }))}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </div>
      </div>
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : error ? <div className="empty-state"><p>Error: {error}</p></div> : (
          <>
            <DataTable data={items} columns={columns} keyField="id" onEdit={openEdit} onDelete={handleDelete}
              renderActions={row => (
                <>
                  <button className="action-btn" onClick={() => openClone(row)} title="Clone">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                  </button>
                  <button className="action-btn" onClick={() => navigate(`/routes`)} title="Create Route">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 4v16m8-8H4"/></svg>
                  </button>
                </>
              )}
            />
            <div className="pagination">
              <span className="pagination-info">Showing {items.length} of {total}</span>
              <div className="pagination-buttons">
                <button className="btn btn-secondary btn-sm" disabled={filters.page === 1} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}>Previous</button>
                <button className="btn btn-secondary btn-sm" disabled={filters.page === totalPages} onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Template' : 'Create Template'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Type</label>
                <select className="form-select" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as any }))}>
                  {ROUTE_TEMPLATE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label form-required">Duration (minutes)</label>
                <input type="number" className="form-input" value={form.estimated_duration_minutes} onChange={e => setForm(f => ({ ...f, estimated_duration_minutes: Number(e.target.value) }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Vehicle Type</label>
                <select className="form-select" value={form.required_vehicle_type} onChange={e => setForm(f => ({ ...f, required_vehicle_type: e.target.value as any }))}>
                  {VEHICLE_TYPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Capacity Weight (kg)</label>
                <input type="number" className="form-input" value={form.required_capacity_weight || ''} onChange={e => setForm(f => ({ ...f, required_capacity_weight: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Capacity Volume (m³)</label>
                <input type="number" className="form-input" value={form.required_capacity_volume || ''} onChange={e => setForm(f => ({ ...f, required_capacity_volume: e.target.value ? Number(e.target.value) : null }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">License Class</label>
                <select className="form-select" value={form.required_license_class} onChange={e => setForm(f => ({ ...f, required_license_class: e.target.value as any }))}>
                  {LICENSE_CLASS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Certifications (comma separated)</label>
                <input className="form-input" value={(form.required_certifications || []).join(', ')} onChange={e => setForm(f => ({ ...f, required_certifications: e.target.value.split(',').map(s => s.trim()).filter(Boolean) }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Operating Days</label>
                <div className="checkbox-group">
                  {OPERATING_DAY_OPTIONS.map(d => (
                    <label key={d} className="checkbox-label">
                      <input type="checkbox" checked={form.operating_days.includes(d)} onChange={() => toggleDay(d)} />
                      {dayAbbrev[d]}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Default Start Time</label>
                <input type="time" className="form-input" value={form.default_start_time || ''} onChange={e => setForm(f => ({ ...f, default_start_time: e.target.value || undefined }))} />
              </div>
              <div className="form-group">
                <label className="form-label form-required">Stops (select 2-50)</label>
                <div className="multi-select">
                  {stops.map(s => (
                    <label key={s.id} className="multi-select-item">
                      <input type="checkbox" checked={form.stop_ids.includes(s.id)} onChange={() => toggleStop(s.id)} />
                      {s.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value || null }))} />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="checkbox-label">
                    <input type="checkbox" checked={(form as any).is_active !== false} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked } as any))} />
                    Active
                  </label>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editItem ? handleUpdate : handleCreate} disabled={submitting || !form.name || form.operating_days.length === 0 || form.stop_ids.length < 2}>
                {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {showCloneModal && (
        <div className="modal-overlay" onClick={() => setShowCloneModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Clone Template</h3>
              <button className="modal-close" onClick={() => setShowCloneModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label form-required">New Name</label>
                <input className="form-input" value={cloneName} onChange={e => setCloneName(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCloneModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleClone} disabled={submitting || !cloneName}>
                {submitting ? 'Cloning...' : 'Clone'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}