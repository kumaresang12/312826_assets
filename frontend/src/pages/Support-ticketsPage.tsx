import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_support_tickets, create_support_ticket, update_support_ticket, delete_support_ticket, list_projects } from '../api-client';
import type { SupportTicketResponse, SupportTicketCreate, SupportTicketUpdate, SupportTicketListParams, TicketPriority, TicketStatus, ProjectResponse } from '../types';
import { TICKET_PRIORITY_OPTIONS, TICKET_STATUS_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
const priorityPillClass: Record<TicketPriority, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red',
};
const statusPillClass: Record<TicketStatus, string> = {
  open: 'pill-blue',
  in_progress: 'pill-yellow',
  resolved: 'pill-green',
  closed: 'pill-gray',
};
export default function SupportTicketsPage() {
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<SupportTicketResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SupportTicketListParams>({
    project_id: searchParams.get('project_id') || undefined,
    search: '',
    priority: (searchParams.get('priority') as TicketPriority) || undefined,
    status: (searchParams.get('status') as TicketStatus) || undefined,
    page: 1,
    page_size: 20,
  });
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState<SupportTicketResponse | null>(null);
  const [form, setForm] = useState<SupportTicketCreate>({ project_id: '', title: '', priority: 'medium' });
  const [editForm, setEditForm] = useState<SupportTicketUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: SupportTicketListParams) => {
    setLoading(true);
    try {
      const res = await list_support_tickets(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadProjects = async () => {
    try {
      const res = await list_projects({ page_size: 100 });
      setProjects(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadProjects();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const handleSearchChange = (val: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: val, page: 1 }));
    }, 300);
    setDebounce(t);
  };
  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_support_ticket(form);
      setShowCreate(false);
      setForm({ project_id: '', title: '', priority: 'medium' });
      loadData(filters);
      setToast('Ticket created');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    setSaving(true);
    try {
      await update_support_ticket(editItem.id, editForm);
      setEditItem(null);
      loadData(filters);
      setToast('Ticket updated');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this ticket?')) return;
    try {
      await delete_support_ticket(id);
      loadData(filters);
      setToast('Ticket deleted');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: SupportTicketResponse) => {
    setEditItem(item);
    setEditForm({
      title: item.title,
      description: item.description,
      priority: item.priority,
      status: item.status,
      assigned_to: item.assigned_to,
      resolution_notes: item.resolution_notes,
    });
  };
  const columns: Column<SupportTicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'title', header: 'Title' },
    { key: 'project_name', header: 'Project' },
    {
      key: 'priority',
      header: 'Priority',
      render: (val) => <span className={`pill ${priorityPillClass[val as TicketPriority]}`}>{val}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <span className={`pill ${statusPillClass[val as TicketStatus]}`}>{String(val).replace('_', ' ')}</span>,
    },
    { key: 'reported_by', header: 'Reported By' },
    { key: 'created_at', header: 'Created', render: (val) => new Date(val as string).toLocaleDateString() },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Support Tickets</h1>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Add Ticket</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search tickets..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.project_id || ''}
          onChange={(e) => setFilters((f) => ({ ...f, project_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => setFilters((f) => ({ ...f, priority: (e.target.value || undefined) as TicketPriority | undefined, page: 1 }))}
        >
          <option value="">All Priorities</option>
          {TICKET_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value || undefined) as TicketStatus | undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {TICKET_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner" />Loading...</div>
        ) : (
          <DataTable
            data={items}
            columns={columns}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
        {!loading && total > 0 && (
          <div className="pagination">
            <span className="pagination-info">Showing {items.length} of {total}</span>
            <div className="pagination-btns">
              <button className="btn btn-secondary" disabled={filters.page === 1} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}>Prev</button>
              <button className="btn btn-secondary" disabled={items.length < (filters.page_size || 20)} onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}>Next</button>
            </div>
          </div>
        )}
      </div>
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Create Ticket</span>
              <button className="btn btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Project <span className="required">*</span></label>
                <select className="form-select" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">Select project</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority <span className="required">*</span></label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })}>
                  {TICKET_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reported By</label>
                <input className="form-input" value={form.reported_by || ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.project_id || !form.title}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Ticket</span>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as TicketPriority })}>
                  {TICKET_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as TicketStatus })}>
                  {TICKET_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={editForm.resolution_notes || ''} onChange={(e) => setEditForm({ ...editForm, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.toLowerCase().includes('error') ? 'error' : ''}`}>{toast}</div>}
    </div>
  );
}