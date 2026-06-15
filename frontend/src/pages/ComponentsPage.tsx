import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_components, create_component, update_component, delete_component, get_applications, start_component_migration, get_team_members } from '../api-client';
import type { ComponentResponse, ComponentCreateRequest, ApplicationResponse, TeamMemberResponse } from '../types';
import { FRAMEWORK_OPTIONS, COMPONENT_TYPE_OPTIONS, COMPONENT_STATUS_OPTIONS } from '../types';

const statusColors: Record<string, string> = { active: 'badge-blue', migrating: 'badge-yellow', migrated: 'badge-green', deprecated: 'badge-orange', decommissioned: 'badge-gray' };

function ComponentsPage() {
  const [data, setData] = useState<ComponentResponse[]>([]);
  const [apps, setApps] = useState<ApplicationResponse[]>([]);
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [appFilter, setAppFilter] = useState('');
  const [frameworkFilter, setFrameworkFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [migrateModal, setMigrateModal] = useState<ComponentResponse | null>(null);
  const [assigneeId, setAssigneeId] = useState('');
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreateRequest>({ name: '', application_id: '', framework: 'angular', component_type: 'feature' });
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [compsRes, appsRes, membersRes] = await Promise.all([
        get_components({ search: search || undefined, application_id: appFilter || undefined, framework: frameworkFilter || undefined, status: statusFilter || undefined, component_type: typeFilter || undefined, page }),
        get_applications(),
        get_team_members()
      ]);
      setData(compsRes.items);
      setTotalPages(compsRes.total_pages);
      setApps(appsRes.items);
      setMembers(membersRes.items);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search, appFilter, frameworkFilter, statusFilter, typeFilter, page]);

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updated = await update_component(editItem.id, form);
        setData(data.map(d => d.id === updated.id ? updated : d));
        setToast('Component updated');
      } else {
        const created = await create_component(form);
        setData([...data, created]);
        setToast('Component created');
      }
      setModalOpen(false);
      setEditItem(null);
      setForm({ name: '', application_id: '', framework: 'angular', component_type: 'feature' });
    } catch (e) { setToast((e as Error).message); }
  };

  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await delete_component(item.id);
      setData(data.filter(d => d.id !== item.id));
      setToast('Component deleted');
    } catch (e) { setToast((e as Error).message); }
  };

  const handleMigrate = async () => {
    if (!migrateModal || !assigneeId) return;
    try {
      await start_component_migration(migrateModal.id, { assignee_id: assigneeId });
      setToast('Migration started');
      setMigrateModal(null);
      load();
    } catch (e) { setToast((e as Error).message); }
  };

  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setForm({ name: item.name, description: item.description, application_id: item.application_id, framework: item.framework, component_type: item.component_type, file_path: item.file_path, lines_of_code: item.lines_of_code, complexity_score: item.complexity_score });
    setModalOpen(true);
  };

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'application_name', header: 'Application' },
    { key: 'framework', header: 'Framework', render: (v) => <span className={`badge ${v === 'angular' ? 'badge-angular' : 'badge-react'}`}>{v as string}</span> },
    { key: 'component_type', header: 'Type' },
    { key: 'status', header: 'Status', render: (v) => <span className={`badge ${statusColors[v as string]}`}>{String(v).replace('_', ' ')}</span> },
    { key: 'lines_of_code', header: 'LOC' },
    { key: 'complexity_score', header: 'Complexity', render: (v) => <span style={{ color: Number(v) > 7 ? 'var(--color-error)' : Number(v) > 4 ? 'var(--color-warning)' : 'var(--color-success)' }}>{v}/10</span> },
    { key: 'test_coverage_percent', header: 'Coverage', render: (v) => `${v}%` },
  ];

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">Components</h1><p className="page-subtitle">Component library for migration</p></div>
        <button className="btn btn-primary" onClick={() => { setEditItem(null); setForm({ name: '', application_id: apps[0]?.id || '', framework: 'angular', component_type: 'feature' }); setModalOpen(true); }}>+ Add Component</button>
      </div>
      <div className="filters-bar">
        <div className="filter-group input-search">
          <span className="input-search-icon">🔍</span>
          <input className="input" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <label className="filter-label">Application</label>
          <select className="input" value={appFilter} onChange={e => setAppFilter(e.target.value)}>
            <option value="">All</option>
            {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Framework</label>
          <select className="input" value={frameworkFilter} onChange={e => setFrameworkFilter(e.target.value)}>
            <option value="">All</option>
            {FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select className="input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <label className="filter-label">Type</label>
          <select className="input" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">All</option>
            {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>
      <DataTable data={data} columns={columns} actions={(row) => (
        <>
          {row.framework === 'angular' && row.status === 'active' && <button className="btn btn-sm btn-secondary" onClick={() => { setMigrateModal(row); setAssigneeId(''); }}>🚀 Migrate</button>}
          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(row)}>🗑️</button>
        </>
      )} />
      {totalPages > 1 && (
        <div className="pagination">
          <button className="pagination-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>←</button>
          {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => (
            <button key={i + 1} className={`pagination-btn ${page === i + 1 ? 'active' : ''}`} onClick={() => setPage(i + 1)}>{i + 1}</button>
          ))}
          <button className="pagination-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>→</button>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Component' : 'Create Component'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name<span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Application<span className="required">*</span></label>
                  <select className="form-input" value={form.application_id} onChange={e => setForm({ ...form, application_id: e.target.value })}>
                    <option value="">Select...</option>
                    {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Framework<span className="required">*</span></label>
                  <select className="form-input" value={form.framework} onChange={e => setForm({ ...form, framework: e.target.value as typeof form.framework })}>
                    {FRAMEWORK_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Type<span className="required">*</span></label>
                  <select className="form-input" value={form.component_type} onChange={e => setForm({ ...form, component_type: e.target.value as typeof form.component_type })}>
                    {COMPONENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Complexity (1-10)</label>
                  <input type="number" className="form-input" min={1} max={10} value={form.complexity_score || ''} onChange={e => setForm({ ...form, complexity_score: Number(e.target.value) })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">File Path</label>
                <input className="form-input" value={form.file_path || ''} onChange={e => setForm({ ...form, file_path: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {migrateModal && (
        <div className="modal-overlay" onClick={() => setMigrateModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Start Migration: {migrateModal.name}</h3>
              <button className="modal-close" onClick={() => setMigrateModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Assignee<span className="required">*</span></label>
                <select className="form-input" value={assigneeId} onChange={e => setAssigneeId(e.target.value)}>
                  <option value="">Select...</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setMigrateModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleMigrate} disabled={!assigneeId}>Start Migration</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast success" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}

export default ComponentsPage;