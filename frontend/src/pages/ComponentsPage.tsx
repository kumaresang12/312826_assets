import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import { COMPONENT_STATUS_OPTIONS, COMPONENT_PHASE_OPTIONS, COMPONENT_PRIORITY_OPTIONS } from '../types';
import type { ComponentResponse, ComponentCreate, ComponentUpdate, ComponentListParams, ComponentStatus, ComponentPhase, ComponentPriority } from '../types';
const statusPillClass: Record<ComponentStatus, string> = {
  not_started: 'pill-gray',
  in_progress: 'pill-blue',
  code_review: 'pill-yellow',
  qa_testing: 'pill-orange',
  completed: 'pill-green',
};
const priorityPillClass: Record<ComponentPriority, string> = {
  critical: 'pill-red',
  high: 'pill-orange',
  medium: 'pill-yellow',
  low: 'pill-gray',
};
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<ComponentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<ComponentResponse | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as ComponentStatus) || undefined,
    phase: undefined,
    priority: undefined,
  });
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    description: '',
    phase: 'foundation',
    priority: 'medium',
    estimated_hours: undefined,
    assigned_to: '',
    unit_test_coverage: undefined,
    notes: '',
  });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components({ ...params, page, page_size: pageSize });
      setItems(res.items);
      setTotal(res.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadData(filters);
  }, [filters, page]);
  const handleSearchChange = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value }));
      setPage(1);
    }, 300);
    setDebounce(t);
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined }));
    setPage(1);
  };
  const handleCreate = async () => {
    try {
      await create_component(form);
      setShowModal(false);
      setForm({ name: '', description: '', phase: 'foundation', priority: 'medium', estimated_hours: undefined, assigned_to: '', unit_test_coverage: undefined, notes: '' });
      setToast('Component created');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      await update_component(editItem.id, editForm);
      setEditItem(null);
      setToast('Component updated');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (item: ComponentResponse) => {
    if (!window.confirm(`Delete ${item.name}?`)) return;
    try {
      await delete_component(item.id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const openEdit = (item: ComponentResponse) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      status: item.status,
      phase: item.phase,
      priority: item.priority,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours,
      assigned_to: item.assigned_to,
      unit_test_coverage: item.unit_test_coverage,
      notes: item.notes,
    });
  };
  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'status', header: 'Status', render: (v) => <span className={`pill ${statusPillClass[v as ComponentStatus]}`}>{String(v).replace(/_/g, ' ')}</span> },
    { key: 'phase', header: 'Phase', render: (v) => String(v).replace(/_/g, ' ') },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill ${priorityPillClass[v as ComponentPriority]}`}>{String(v)}</span> },
    { key: 'assigned_to', header: 'Assigned To' },
    { key: 'unit_test_coverage', header: 'Coverage', render: (v) => `${v ?? 0}%` },
    { key: 'estimated_hours', header: 'Est. Hours' },
    { key: 'actual_hours', header: 'Actual Hours' },
  ];
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  return (
    <div>
      <div className="card">
        <div className="card-header">
          <span className="card-title">Components</span>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Component</button>
        </div>
        <div className="card-body">
          <div className="filters-row">
            <input type="text" className="filter-input" placeholder="Search..." defaultValue={filters.search} onChange={(e) => handleSearchChange(e.target.value)} />
            <select className="filter-select" value={filters.status || ''} onChange={(e) => handleFilterChange('status', e.target.value)}>
              <option value="">All Status</option>
              {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
            </select>
            <select className="filter-select" value={filters.phase || ''} onChange={(e) => handleFilterChange('phase', e.target.value)}>
              <option value="">All Phases</option>
              {COMPONENT_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
            </select>
            <select className="filter-select" value={filters.priority || ''} onChange={(e) => handleFilterChange('priority', e.target.value)}>
              <option value="">All Priorities</option>
              {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          {loading ? (
            <div className="loading">Loading...</div>
          ) : error ? (
            <div className="empty-state"><p>Error: {error}</p></div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <p>No components found</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Component</button>
            </div>
          ) : (
            <>
              <DataTable<ComponentResponse>
                data={items}
                columns={columns}
                onView={(item) => navigate(`/components/${item.id}`)}
                onEdit={openEdit}
                onDelete={handleDelete}
              />
              <div className="pagination">
                <span className="pagination-info">Showing {items.length} of {total}</span>
                <div className="pagination-buttons">
                  <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
                  <button className="btn btn-secondary btn-sm" disabled={items.length < pageSize} onClick={() => setPage(page + 1)}>Next</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Add Component</span>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label required">Phase</label>
                <select className="form-select" value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value as ComponentPhase })}>
                  {COMPONENT_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as ComponentPriority })}>
                  {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours ?? ''} onChange={(e) => setForm({ ...form, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={form.assigned_to || ''} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={form.unit_test_coverage ?? ''} onChange={(e) => setForm({ ...form, unit_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={!form.name}>Create</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Edit Component</span>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={(e) => setEditForm({ ...editForm, status: e.target.value as ComponentStatus })}>
                  {COMPONENT_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Phase</label>
                <select className="form-select" value={editForm.phase || ''} onChange={(e) => setEditForm({ ...editForm, phase: e.target.value as ComponentPhase })}>
                  {COMPONENT_PHASE_OPTIONS.map((p) => <option key={p} value={p}>{p.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={(e) => setEditForm({ ...editForm, priority: e.target.value as ComponentPriority })}>
                  {COMPONENT_PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={editForm.estimated_hours ?? ''} onChange={(e) => setEditForm({ ...editForm, estimated_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={editForm.actual_hours ?? ''} onChange={(e) => setEditForm({ ...editForm, actual_hours: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <input className="form-input" value={editForm.assigned_to || ''} onChange={(e) => setEditForm({ ...editForm, assigned_to: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" min="0" max="100" className="form-input" value={editForm.unit_test_coverage ?? ''} onChange={(e) => setEditForm({ ...editForm, unit_test_coverage: e.target.value ? Number(e.target.value) : undefined })} />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={editForm.notes || ''} onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Update</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}