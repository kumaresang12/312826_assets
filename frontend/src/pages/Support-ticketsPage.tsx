import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_support_tickets, list_applications, create_support_ticket, update_support_ticket, delete_support_ticket } from '../api-client';
import type { SupportTicketResponse, SupportTicketCreate, SupportTicketUpdate, SupportTicketListParams, TicketStatus, Severity, ApplicationResponse } from '../types';
import { TICKET_STATUS_OPTIONS, SEVERITY_OPTIONS } from '../types';
const getStatusPill = (status: TicketStatus) => {
  const colors: Record<TicketStatus, string> = {
    open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray'
  };
  return <span className={`pill ${colors[status]}`}>{status.replace('_', ' ')}</span>;
};
const getSeverityPill = (severity: Severity) => {
  const colors: Record<Severity, string> = {
    low: 'pill-gray', medium: 'pill-blue', high: 'pill-orange', critical: 'pill-red'
  };
  return <span className={`pill ${colors[severity]}`}>{severity}</span>;
};
const SupportTicketsPage = () => {
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState<SupportTicketResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<SupportTicketListParams>({
    search: '', application_id: undefined,
    status: (searchParams.get('status') as TicketStatus) || undefined,
    severity: (searchParams.get('severity') as Severity) || undefined
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<SupportTicketResponse | null>(null);
  const [formData, setFormData] = useState<SupportTicketCreate>({
    application_id: '', title: '', description: '', severity: 'medium', reported_by: ''
  });
  const [editFormData, setEditFormData] = useState<SupportTicketUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = async (params: SupportTicketListParams) => {
    setLoading(true);
    try {
      const res = await list_support_tickets(params);
      setTickets(res.items);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadApps = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    loadApps();
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters.application_id, filters.status, filters.severity]);
  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: value }));
      loadData({ ...filters, search: value });
    }, 300);
    setDebounce(timeout);
  };
  const handleCreate = async () => {
    try {
      await create_support_ticket(formData);
      setShowModal(false);
      setFormData({ application_id: '', title: '', description: '', severity: 'medium', reported_by: '' });
      loadData(filters);
      setToast('Support ticket created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_support_ticket(editItem.id, editFormData);
      setEditItem(null);
      loadData(filters);
      setToast('Support ticket updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: SupportTicketResponse) => {
    if (!window.confirm(`Delete ticket "${item.title}"?`)) return;
    try {
      await delete_support_ticket(item.id);
      loadData(filters);
      setToast('Support ticket deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: SupportTicketResponse) => {
    setEditItem(item);
    setEditFormData({
      title: item.title, description: item.description, status: item.status,
      severity: item.severity, assigned_to: item.assigned_to || '', resolution_notes: item.resolution_notes || ''
    });
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<SupportTicketResponse>[] = [
    { key: 'ticket_number', header: 'Ticket #' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    { key: 'severity', header: 'Severity', render: (v) => getSeverityPill(v as Severity) },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as TicketStatus) },
    { key: 'reported_by', header: 'Reported By' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(v as string).toLocaleDateString() }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Support Tickets</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Ticket</button>
      </div>
      <div className="filters">
        <input type="text" className="filter-input" placeholder="Search tickets..." onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-input" value={filters.application_id || ''} onChange={(e) => setFilters(prev => ({ ...prev, application_id: e.target.value || undefined }))}>
          <option value="">All Applications</option>
          {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select className="filter-input" value={filters.status || ''} onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value as TicketStatus || undefined }))}>
          <option value="">All Statuses</option>
          {TICKET_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select className="filter-input" value={filters.severity || ''} onChange={(e) => setFilters(prev => ({ ...prev, severity: e.target.value as Severity || undefined }))}>
          <option value="">All Severities</option>
          {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {error && <div className="error-msg">{error}</div>}
      <div className="card">
        {loading ? <div className="loading">Loading...</div> : (
          <DataTable data={tickets} columns={columns} onEdit={openEdit} onDelete={handleDelete} />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Support Ticket</span>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Application</label>
                <select className="form-control" value={formData.application_id} onChange={(e) => setFormData(p => ({ ...p, application_id: e.target.value }))}>
                  <option value="">Select application</option>
                  {applications.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-control" value={formData.title} onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-control" value={formData.description} onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-control" value={formData.severity} onChange={(e) => setFormData(p => ({ ...p, severity: e.target.value as Severity }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Reported By</label>
                <input className="form-control" value={formData.reported_by} onChange={(e) => setFormData(p => ({ ...p, reported_by: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Support Ticket</span>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Application (read-only)</label>
                <input className="form-control" value={editItem.application_name} disabled />
              </div>
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-control" value={editFormData.title || ''} onChange={(e) => setEditFormData(p => ({ ...p, title: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-control" value={editFormData.description || ''} onChange={(e) => setEditFormData(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editFormData.status || ''} onChange={(e) => setEditFormData(p => ({ ...p, status: e.target.value as TicketStatus }))}>
                  {TICKET_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Severity</label>
                <select className="form-control" value={editFormData.severity || ''} onChange={(e) => setEditFormData(p => ({ ...p, severity: e.target.value as Severity }))}>
                  {SEVERITY_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-control" value={editFormData.assigned_to || ''} onChange={(e) => setEditFormData(p => ({ ...p, assigned_to: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-control" value={editFormData.resolution_notes || ''} onChange={(e) => setEditFormData(p => ({ ...p, resolution_notes: e.target.value }))} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
};
export default SupportTicketsPage;