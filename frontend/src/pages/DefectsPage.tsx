import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_defects, list_applications, create_defect, update_defect, delete_defect } from '../api-client';
import type { DefectResponse, DefectCreate, DefectUpdate, DefectListParams, DefectPriority, DefectStatus, ApplicationResponse } from '../types';
import { DEFECT_PRIORITY_OPTIONS, DEFECT_STATUS_OPTIONS } from '../types';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';

export default function DefectsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<DefectResponse[]>([]);
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [filters, setFilters] = useState<DefectListParams>({
    search: searchParams.get('search') || '',
    application_id: searchParams.get('application_id') || undefined,
    priority: (searchParams.get('priority') as DefectPriority) || undefined,
    status: (searchParams.get('status') as DefectStatus) || undefined,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<DefectResponse | null>(null);
  const [form, setForm] = useState<DefectCreate>({ application_id: '', title: '', description: '', priority: 'p2' });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [priorityDropdown, setPriorityDropdown] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);

  const loadData = async (params: DefectListParams) => {
    setLoading(true);
    try {
      const res = await list_defects(params);
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadApplications = async () => {
    try {
      const res = await list_applications({ page_size: 100 });
      setApplications(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => setFilters((f) => ({ ...f, search: value })), 300);
    setDebounce(t);
  };

  const openCreate = () => {
    setEditItem(null);
    setForm({ application_id: applications[0]?.id || '', title: '', description: '', priority: 'p2', status: 'open' });
    setShowModal(true);
  };

  const openEdit = (item: DefectResponse) => {
    setEditItem(item);
    setForm({
      application_id: item.application_id,
      title: item.title,
      description: item.description,
      priority: item.priority,
      status: item.status,
      assignee: item.assignee,
      resolution_notes: item.resolution_notes,
    });
    setShowModal(true);
  };

  const handleSubmit = async () => {
    try {
      if (editItem) {
        const { application_id, ...updateData } = form;
        const updated = await update_defect(editItem.id, updateData as DefectUpdate);
        setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
        showToast('Defect updated', 'success');
      } else {
        const created = await create_defect(form);
        setItems((prev) => [...prev, created]);
        setTotal((t) => t + 1);
        showToast('Defect created', 'success');
      }
      setShowModal(false);
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await delete_defect(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      setTotal((t) => t - 1);
      showToast('Defect deleted', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handlePriorityChange = async (item: DefectResponse, priority: DefectPriority) => {
    try {
      const updated = await update_defect(item.id, { priority });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setPriorityDropdown(null);
      showToast('Priority updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const handleStatusChange = async (item: DefectResponse, status: DefectStatus) => {
    try {
      const updated = await update_defect(item.id, { status });
      setItems((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
      setStatusDropdown(null);
      showToast('Status updated', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };

  const priorityColors: Record<string, string> = { p0: 'pill-red', p1: 'pill-orange', p2: 'pill-yellow', p3: 'pill-gray' };
  const statusColors: Record<string, string> = { open: 'pill-red', in_progress: 'pill-blue', resolved: 'pill-green', closed: 'pill-gray' };

  const columns: Column<DefectResponse>[] = [
    { key: 'defect_number', header: 'ID' },
    { key: 'title', header: 'Title' },
    { key: 'application_name', header: 'Application' },
    {
      key: 'priority',
      header: 'Priority',
      render: (_, row) => (
        <div className="inline-dropdown">
          <span
            className={`pill ${priorityColors[row.priority]}`}
            onClick={(e) => { e.stopPropagation(); setPriorityDropdown(priorityDropdown === row.id ? null : row.id); }}
            style={{ cursor: 'pointer' }}
          >
            {row.priority.toUpperCase()}
          </span>
          {priorityDropdown === row.id && (
            <div className="dropdown-menu">
              {DEFECT_PRIORITY_OPTIONS.map((p) => (
                <div key={p} className="dropdown-item" onClick={() => handlePriorityChange(row, p)}>{p.toUpperCase()}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (_, row) => (
        <div className="inline-dropdown">
          <span
            className={`pill ${statusColors[row.status]}`}
            onClick={(e) => { e.stopPropagation(); setStatusDropdown(statusDropdown === row.id ? null : row.id); }}
            style={{ cursor: 'pointer' }}
          >
            {row.status.replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="dropdown-menu">
              {DEFECT_STATUS_OPTIONS.map((s) => (
                <div key={s} className="dropdown-item" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    { key: 'assignee', header: 'Assignee', render: (v) => v || '-' },
    { key: 'created_at', header: 'Created', render: (v) => new Date(String(v)).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Defects ({total})</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Defect</button>
      </div>
      <div className="filters-bar">
        <input className="filter-input" type="text" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.application_id ?? ''} onChange={(e) => setFilters((f) => ({ ...f, application_id: e.target.value || undefined }))}>
          <option value="">All Applications</option>
          {applications.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
        </select>
        <select className="filter-select" value={filters.priority ?? ''} onChange={(e) => setFilters((f) => ({ ...f, priority: (e.target.value as DefectPriority) || undefined }))}>
          <option value="">All Priorities</option>
          {DEFECT_PRIORITY_OPTIONS.map((p) => (<option key={p} value={p}>{p.toUpperCase()}</option>))}
        </select>
        <select className="filter-select" value={filters.status ?? ''} onChange={(e) => setFilters((f) => ({ ...f, status: (e.target.value as DefectStatus) || undefined }))}>
          <option value="">All Status</option>
          {DEFECT_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <DataTable<DefectResponse>
            data={items}
            columns={columns}
            onRowClick={(row) => navigate(`/defects/${row.id}`)}
            actions={(row) => (
              <>
                <button className="btn btn-icon" onClick={() => openEdit(row)} title="Edit">✏️</button>
                <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Defect' : 'Add Defect'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              {!editItem && (
                <div className="form-group">
                  <label className="form-label required">Application</label>
                  <select className="form-select" value={form.application_id} onChange={(e) => setForm({ ...form, application_id: e.target.value })}>
                    <option value="">Select application</option>
                    {applications.map((a) => (<option key={a.id} value={a.id}>{a.name}</option>))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Title</label>
                <input className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <textarea className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as DefectPriority })}>
                  {DEFECT_PRIORITY_OPTIONS.map((p) => (<option key={p} value={p}>{p.toUpperCase()}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status || 'open'} onChange={(e) => setForm({ ...form, status: e.target.value as DefectStatus })}>
                  {DEFECT_STATUS_OPTIONS.map((s) => (<option key={s} value={s}>{s.replace('_', ' ')}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <input className="form-input" value={form.assignee || ''} onChange={(e) => setForm({ ...form, assignee: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Resolution Notes</label>
                <textarea className="form-textarea" value={form.resolution_notes || ''} onChange={(e) => setForm({ ...form, resolution_notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}