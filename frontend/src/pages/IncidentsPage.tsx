import { useState, useEffect } from 'react';
import { list_incidents, list_migrations, create_incident, update_incident, delete_incident } from '../api-client';
import type { IncidentResponse, IncidentListParams, IncidentCreate, IncidentUpdate, MigrationResponse } from '../types';
import { INCIDENT_SEVERITY_OPTIONS, INCIDENT_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
function formatDate(d: string | null) {
  if (!d) return '-';
  const date = new Date(d);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return hours < 1 ? 'Just now' : `${hours}h ago`;
  return date.toLocaleDateString();
}
export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentResponse[]>([]);
  const [migrations, setMigrations] = useState<MigrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<IncidentListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<string | null>(null);
  const [createModal, setCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<IncidentCreate>({ migration_id: '', title: '', severity: 'medium' });
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState<IncidentUpdate>({});
  const [editId, setEditId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => { loadData(); }, [filters]);
  useEffect(() => { loadMigrations(); }, []);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_incidents(filters);
      setIncidents(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) { setToast((e as Error).message); }
    finally { setLoading(false); }
  };
  const loadMigrations = async () => {
    try {
      const res = await list_migrations({ page_size: 100 });
      setMigrations(res.items);
    } catch (e) { console.error(e); }
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_incident(createForm);
      setCreateModal(false);
      setCreateForm({ migration_id: '', title: '', severity: 'medium' });
      setToast('Incident reported');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleEdit = (row: IncidentResponse) => {
    setEditId(row.id);
    setEditForm({
      title: row.title,
      description: row.description ?? undefined,
      severity: row.severity,
      status: row.status,
      affected_component: row.affected_component ?? undefined,
      resolution_notes: row.resolution_notes ?? undefined,
    });
    setEditModal(true);
  };
  const submitEdit = async () => {
    if (!editId) return;
    setSubmitting(true);
    try {
      await update_incident(editId, editForm);
      setEditModal(false);
      setToast('Incident updated');
      loadData();
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };
  const handleDelete = async (row: IncidentResponse) => {
    if (!window.confirm('Delete this incident?')) return;
    try {
      await delete_incident(row.id);
      setToast('Incident deleted');
      loadData();
    } catch (e) { setToast((e as Error).message); }
  };
  const getMigrationName = (id: string) => migrations.find(m => m.id === id)?.application_name || id.slice(0, 8);
  const columns: Column<IncidentResponse>[] = [
    { key: 'incident_number', header: 'Number' },
    { key: 'title', header: 'Title' },
    { key: 'migration_id', header: 'Migration', render: v => getMigrationName(String(v)) },
    { key: 'severity', header: 'Severity', render: v => {
      const map: Record<string, string> = { critical: 'pill-red', high: 'pill-orange', medium: 'pill-yellow', low: 'pill-gray' };
      return <span className={`pill ${map[String(v)] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'status', header: 'Status', render: v => {
      const map: Record<string, string> = { open: 'pill-red', investigating: 'pill-yellow', resolved: 'pill-green', closed: 'pill-gray' };
      return <span className={`pill ${map[String(v)] || 'pill-gray'}`}>{String(v)}</span>;
    }},
    { key: 'affected_component', header: 'Component', render: v => v || '-' },
    { key: 'reported_at', header: 'Reported', render: v => formatDate(String(v)) },
    { key: 'resolved_at', header: 'Resolved', render: v => formatDate(v as string | null) },
  ];
  return (
    <div>
      <div className="page-header">
        <h2>Incidents</h2>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}>+ Report Incident</button>
      </div>
      <div className="card">
        <div className="filters">
          <select value={filters.migration_id || ''} onChange={e => setFilters({ ...filters, migration_id: e.target.value || undefined, page: 1 })}>
            <option value="">All Migrations</option>
            {migrations.map(m => <option key={m.id} value={m.id}>{m.application_name}</option>)}
          </select>
          <select value={filters.severity || ''} onChange={e => setFilters({ ...filters, severity: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Severities</option>
            {INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filters.status || ''} onChange={e => setFilters({ ...filters, status: e.target.value as any || undefined, page: 1 })}>
            <option value="">All Statuses</option>
            {INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable data={incidents} columns={columns} loading={loading} onEdit={handleEdit} onDelete={handleDelete} />
        {totalPages > 1 && (
          <div className="pagination">
            <button disabled={filters.page === 1} onClick={() => setFilters({ ...filters, page: (filters.page || 1) - 1 })}>Prev</button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const p = i + 1;
              return <button key={p} className={filters.page === p ? 'active' : ''} onClick={() => setFilters({ ...filters, page: p })}>{p}</button>;
            })}
            {totalPages > 5 && <span>...</span>}
            <button disabled={filters.page === totalPages} onClick={() => setFilters({ ...filters, page: (filters.page || 1) + 1 })}>Next</button>
          </div>
        )}
      </div>
      {createModal && (
        <div className="modal-overlay" onClick={() => setCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Report Incident</h3><button className="icon-btn" onClick={() => setCreateModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Migration</label><select value={createForm.migration_id} onChange={e => setCreateForm({...createForm, migration_id: e.target.value})}><option value="">Select migration...</option>{migrations.map(m => <option key={m.id} value={m.id}>{m.application_name}</option>)}</select></div>
              <div className="form-group"><label className="required">Title</label><input value={createForm.title} onChange={e => setCreateForm({...createForm, title: e.target.value})} /></div>
              <div className="form-group"><label>Description</label><textarea value={createForm.description || ''} onChange={e => setCreateForm({...createForm, description: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label className="required">Severity</label><select value={createForm.severity} onChange={e => setCreateForm({...createForm, severity: e.target.value as any})}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label>Affected Component</label><input value={createForm.affected_component || ''} onChange={e => setCreateForm({...createForm, affected_component: e.target.value})} /></div>
              </div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setCreateModal(false)}>Cancel</button><button className="btn btn-primary" onClick={handleCreate} disabled={submitting || !createForm.migration_id || !createForm.title}>{submitting ? 'Reporting...' : 'Report'}</button></div>
          </div>
        </div>
      )}
      {editModal && (
        <div className="modal-overlay" onClick={() => setEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h3>Edit Incident</h3><button className="icon-btn" onClick={() => setEditModal(false)}>×</button></div>
            <div className="modal-body">
              <div className="form-group"><label className="required">Title</label><input value={editForm.title || ''} onChange={e => setEditForm({...editForm, title: e.target.value})} /></div>
              <div className="form-group"><label>Description</label><textarea value={editForm.description || ''} onChange={e => setEditForm({...editForm, description: e.target.value})} /></div>
              <div className="form-row">
                <div className="form-group"><label>Severity</label><select value={editForm.severity || ''} onChange={e => setEditForm({...editForm, severity: e.target.value as any})}>{INCIDENT_SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                <div className="form-group"><label>Status</label><select value={editForm.status || ''} onChange={e => setEditForm({...editForm, status: e.target.value as any})}>{INCIDENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
              <div className="form-group"><label>Affected Component</label><input value={editForm.affected_component || ''} onChange={e => setEditForm({...editForm, affected_component: e.target.value})} /></div>
              <div className="form-group"><label>Resolution Notes</label><textarea value={editForm.resolution_notes || ''} onChange={e => setEditForm({...editForm, resolution_notes: e.target.value})} /></div>
            </div>
            <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setEditModal(false)}>Cancel</button><button className="btn btn-primary" onClick={submitEdit} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</button></div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}