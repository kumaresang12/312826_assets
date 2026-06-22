import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_services, create_service, update_service, delete_service } from '../api-client';
import type { ServiceResponse, ServiceCreate, ServiceUpdate, ServiceListParams, ServiceStatus, SourceFramework } from '../types';
import { SERVICE_STATUS_OPTIONS, SOURCE_FRAMEWORK_OPTIONS, SOURCE_DATABASE_OPTIONS, TARGET_DATABASE_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ServicesPage() {
  const navigate = useNavigate();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ServiceListParams>({});
  const [toast, setToast] = useState<{ msg: string; type: string } | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ServiceResponse | null>(null);
  const [form, setForm] = useState<ServiceCreate>({ name: '', source_framework: 'spring_boot', java_repository_url: '' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const showToast = (msg: string, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };
  const loadData = async (params: ServiceListParams) => {
    setLoading(true);
    try {
      const res = await list_services(params);
      setServices(res.items);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(filters); }, [filters]);
  const handleSearch = (val: string) => {
    if (debounce) clearTimeout(debounce);
    setDebounce(setTimeout(() => setFilters(f => ({ ...f, search: val })), 300));
  };
  const openCreate = () => {
    setEditItem(null);
    setForm({ name: '', source_framework: 'spring_boot', java_repository_url: '' });
    setShowModal(true);
  };
  const openEdit = (item: ServiceResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setForm({ name: item.name, source_framework: item.source_framework, java_repository_url: item.java_repository_url, description: item.description, django_repository_url: item.django_repository_url, source_database: item.source_database, target_database: item.target_database, owner_team: item.owner_team });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (editItem) {
        const upd: ServiceUpdate = { name: form.name, description: form.description, django_repository_url: form.django_repository_url, owner_team: form.owner_team };
        const updated = await update_service(editItem.id, upd);
        setServices(s => s.map(x => x.id === updated.id ? updated : x));
        showToast('Service updated');
      } else {
        const created = await create_service(form);
        setServices(s => [...s, created]);
        showToast('Service created');
      }
      setShowModal(false);
    } catch (e) { showToast((e as Error).message, 'error'); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (item: ServiceResponse, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Delete service "${item.name}"?`)) return;
    try {
      await delete_service(item.id);
      setServices(s => s.filter(x => x.id !== item.id));
      showToast('Service deleted');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const handleStatusChange = async (item: ServiceResponse, newStatus: ServiceStatus, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await update_service(item.id, { status: newStatus });
      setServices(s => s.map(x => x.id === updated.id ? updated : x));
      showToast('Status updated');
    } catch (e) { showToast((e as Error).message, 'error'); }
  };
  const formatDate = (d: string) => new Date(d).toLocaleDateString();
  const columns: Column<ServiceResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'source_framework', header: 'Framework', render: v => <span className="pill pill-blue">{String(v).replace('_', ' ')}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <select className="inline-select" value={String(v)} onChange={(e) => handleStatusChange(row, e.target.value as ServiceStatus, e as unknown as React.MouseEvent)} onClick={e => e.stopPropagation()}>
        {SERVICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
      </select>
    )},
    { key: 'progress_percent', header: 'Progress', render: v => (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <div className="progress-bar" style={{ width: '80px' }}><div className="progress-fill" style={{ width: `${v}%` }}></div></div>
        <span>{v}%</span>
      </div>
    )},
    { key: 'owner_team', header: 'Owner' },
    { key: 'updated_at', header: 'Updated', render: v => formatDate(String(v)) },
    { key: 'id', header: 'Actions', render: (_, row) => (
      <div className="actions" onClick={e => e.stopPropagation()}>
        <button className="icon-btn" onClick={(e) => openEdit(row, e)} title="Edit">✏️</button>
        <button className="icon-btn danger" onClick={(e) => handleDelete(row, e)} title="Delete">🗑️</button>
      </div>
    )}
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Services</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Service</button>
      </div>
      <div className="filters">
        <input className="filter-input" placeholder="Search services..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => setFilters(f => ({ ...f, status: e.target.value as ServiceStatus || undefined }))}>
          <option value="">All Statuses</option>
          {SERVICE_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-select" value={filters.source_framework || ''} onChange={e => setFilters(f => ({ ...f, source_framework: e.target.value as SourceFramework || undefined }))}>
          <option value="">All Frameworks</option>
          {SOURCE_FRAMEWORK_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <button className="refresh-btn" onClick={() => loadData(filters)} title="Refresh">🔄</button>
      </div>
      <div className="card">
        <DataTable data={services} columns={columns} loading={loading} onRowClick={row => navigate(`/services/${row.id}`)} emptyMessage="No services found" />
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Service' : 'Add Service'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Source Framework</label>
                <select className="form-select" value={form.source_framework} onChange={e => setForm(f => ({ ...f, source_framework: e.target.value as SourceFramework }))} disabled={!!editItem}>
                  {SOURCE_FRAMEWORK_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Java Repository URL</label>
                <input className="form-input" value={form.java_repository_url} onChange={e => setForm(f => ({ ...f, java_repository_url: e.target.value }))} disabled={!!editItem} />
              </div>
              <div className="form-group">
                <label className="form-label">Django Repository URL</label>
                <input className="form-input" value={form.django_repository_url || ''} onChange={e => setForm(f => ({ ...f, django_repository_url: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Source Database</label>
                <select className="form-select" value={form.source_database || ''} onChange={e => setForm(f => ({ ...f, source_database: e.target.value as any || undefined }))} disabled={!!editItem}>
                  <option value="">Select...</option>
                  {SOURCE_DATABASE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Target Database</label>
                <select className="form-select" value={form.target_database || ''} onChange={e => setForm(f => ({ ...f, target_database: e.target.value as any || undefined }))} disabled={!!editItem}>
                  <option value="">Select...</option>
                  {TARGET_DATABASE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner Team</label>
                <input className="form-input" value={form.owner_team || ''} onChange={e => setForm(f => ({ ...f, owner_team: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit} disabled={submitting || !form.name || !form.java_repository_url}>{submitting ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}