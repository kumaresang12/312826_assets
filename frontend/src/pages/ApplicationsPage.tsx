import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import { list_applications, create_application, update_application, delete_application, list_waves } from '../api-client';
import type { ApplicationResponse, ApplicationCreate, ApplicationUpdate, ApplicationListParams, WaveResponse, ApplicationStatus, Criticality } from '../types';
import { APPLICATION_STATUS_OPTIONS, CRITICALITY_OPTIONS } from '../types';

const statusColors: Record<ApplicationStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  migrated: 'pill-green',
  failed: 'pill-red',
  on_hold: 'pill-yellow'
};

const criticalityColors: Record<Criticality, string> = {
  low: 'pill-gray',
  medium: 'pill-blue',
  high: 'pill-orange',
  critical: 'pill-red'
};

export default function ApplicationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [waves, setWaves] = useState<WaveResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<ApplicationResponse | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [filters, setFilters] = useState<ApplicationListParams>({
    search: searchParams.get('search') || '',
    status: (searchParams.get('status') as ApplicationStatus) || undefined,
    wave_id: searchParams.get('wave_id') || undefined,
    criticality: (searchParams.get('criticality') as Criticality) || undefined,
    page: 1,
    page_size: 20
  });
  const [form, setForm] = useState<ApplicationCreate>({
    name: '',
    description: '',
    owner: '',
    criticality: 'medium',
    wave_id: null,
    source_environment: '',
    target_environment: ''
  });
  const [editForm, setEditForm] = useState<ApplicationUpdate>({});
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loadWaves = async () => {
      try {
        const res = await list_waves({ page_size: 100 });
        setWaves(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadWaves();
  }, []);

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_applications(filters);
      setApplications(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    try {
      await create_application(form);
      setToast('Application created successfully');
      setModalOpen(false);
      setForm({ name: '', description: '', owner: '', criticality: 'medium', wave_id: null, source_environment: '', target_environment: '' });
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = async () => {
    if (!editItem) return;
    try {
      await update_application(editItem.id, editForm);
      setToast('Application updated successfully');
      setEditItem(null);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this application?')) return;
    try {
      await delete_application(id);
      setToast('Application deleted');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (app: ApplicationResponse, newStatus: ApplicationStatus) => {
    try {
      await update_application(app.id, { status: newStatus });
      setStatusDropdown(null);
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (app: ApplicationResponse) => {
    setEditItem(app);
    setEditForm({
      name: app.name,
      description: app.description || '',
      owner: app.owner || '',
      criticality: app.criticality,
      status: app.status,
      wave_id: app.wave_id,
      source_environment: app.source_environment || '',
      target_environment: app.target_environment || ''
    });
  };

  const columns: Column<ApplicationResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'owner', header: 'Owner', render: v => v || '-' },
    { key: 'criticality', header: 'Criticality', render: (v) => <span className={`pill ${criticalityColors[v as Criticality]}`}>{v}</span> },
    { key: 'status', header: 'Status', render: (v, row) => (
      <div className="status-dropdown">
        <span className={`pill ${statusColors[v as ApplicationStatus]}`} onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}>
          {(v as string).replace('_', ' ')}
        </span>
        {statusDropdown === row.id && (
          <div className="status-options">
            {APPLICATION_STATUS_OPTIONS.map(s => (
              <button key={s} className="status-option" onClick={() => handleStatusChange(row, s)}>{s.replace('_', ' ')}</button>
            ))}
          </div>
        )}
      </div>
    )},
    { key: 'wave_name', header: 'Wave', render: v => v || '-' },
    { key: 'source_environment', header: 'Source', render: v => v || '-' },
    { key: 'target_environment', header: 'Target', render: v => v || '-' }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Applications</h1>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Add Application</button>
      </div>
      <div className="filters-bar">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={e => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-input"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ApplicationStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.wave_id || ''}
          onChange={e => setFilters(f => ({ ...f, wave_id: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Waves</option>
          {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <select
          className="filter-input"
          value={filters.criticality || ''}
          onChange={e => setFilters(f => ({ ...f, criticality: e.target.value as Criticality || undefined, page: 1 }))}
        >
          <option value="">All Criticalities</option>
          {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <DataTable
        data={applications}
        columns={columns}
        loading={loading}
        emptyMessage="No applications found"
        actions={(row) => (
          <>
            <button className="icon-btn" onClick={() => navigate(`/applications/${row.id}`)} title="View">👁️</button>
            <button className="icon-btn" onClick={() => openEdit(row)} title="Edit">✏️</button>
            <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
          </>
        )}
      />
      {totalPages > 1 && (
        <div className="pagination">
          <span className="pagination-info">Showing {applications.length} of {total}</span>
          <div className="pagination-buttons">
            <button className="btn btn-sm btn-secondary" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <button className="btn btn-sm btn-secondary" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        </div>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Application</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-control" value={form.owner} onChange={e => setForm({ ...form, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Criticality</label>
                <select className="form-control" value={form.criticality} onChange={e => setForm({ ...form, criticality: e.target.value as Criticality })}>
                  {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-control" value={form.wave_id || ''} onChange={e => setForm({ ...form, wave_id: e.target.value || null })}>
                  <option value="">None</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Environment</label>
                <input className="form-control" value={form.source_environment} onChange={e => setForm({ ...form, source_environment: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Environment</label>
                <input className="form-control" value={form.target_environment} onChange={e => setForm({ ...form, target_environment: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Application</h3>
              <button className="modal-close" onClick={() => setEditItem(null)}>&times;</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-control" value={editForm.name || ''} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" value={editForm.description || ''} onChange={e => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <input className="form-control" value={editForm.owner || ''} onChange={e => setEditForm({ ...editForm, owner: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Criticality</label>
                <select className="form-control" value={editForm.criticality || 'medium'} onChange={e => setEditForm({ ...editForm, criticality: e.target.value as Criticality })}>
                  {CRITICALITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Status</label>
                <select className="form-control" value={editForm.status || 'not_started'} onChange={e => setEditForm({ ...editForm, status: e.target.value as ApplicationStatus })}>
                  {APPLICATION_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Wave</label>
                <select className="form-control" value={editForm.wave_id || ''} onChange={e => setEditForm({ ...editForm, wave_id: e.target.value || null })}>
                  <option value="">None</option>
                  {waves.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source Environment</label>
                <input className="form-control" value={editForm.source_environment || ''} onChange={e => setEditForm({ ...editForm, source_environment: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Target Environment</label>
                <input className="form-control" value={editForm.target_environment || ''} onChange={e => setEditForm({ ...editForm, target_environment: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleEdit}>Save</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}