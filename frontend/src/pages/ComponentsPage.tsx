import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_team_members } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, TeamMember, ComponentStatus } from '../types';
import { PRIORITY_OPTIONS, COMPONENT_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    priority: undefined,
    status: (searchParams.get('status') as ComponentListParams['status']) || undefined,
    assigned_to: undefined,
    page: 1,
    page_size: 20
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({ name: '', priority: 'P2', complexity: 'medium', estimated_hours: 8 });
  const [editForm, setEditForm] = useState<ComponentUpdate>({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounce, setDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadData = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setItems(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadTeamMembers = async () => {
    try {
      const res = await list_team_members({ page_size: 100 });
      setTeamMembers(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadTeamMembers();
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

  const handleSearch = (value: string) => {
    if (debounce) clearTimeout(debounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounce(t);
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await create_component(form);
      setShowModal(false);
      setForm({ name: '', priority: 'P2', complexity: 'medium', estimated_hours: 8 });
      setToast('Component created successfully');
      loadData(filters);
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
      await update_component(editItem.id, editForm);
      setEditItem(null);
      setToast('Component updated successfully');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStatusChange = async (id: string, status: ComponentStatus) => {
    try {
      await update_component(id, { status });
      setStatusDropdown(null);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const openEdit = (item: Component, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditItem(item);
    setEditForm({
      name: item.name,
      description: item.description,
      priority: item.priority,
      status: item.status,
      complexity: item.complexity,
      estimated_hours: item.estimated_hours,
      actual_hours: item.actual_hours,
      test_coverage: item.test_coverage,
      assigned_to: item.assigned_to
    });
  };

  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    { key: 'priority', header: 'Priority', render: (v) => <span className={`pill pill-${String(v).toLowerCase()}`}>{String(v)}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="status-dropdown" onClick={e => e.stopPropagation()}>
          <span
            className={`pill pill-${String(v)}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}
          >
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {COMPONENT_STATUS_OPTIONS.map(s => (
                <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row.id, s)}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    { key: 'complexity', header: 'Complexity', render: (v) => String(v) },
    { key: 'assigned_member_name', header: 'Assigned To', render: (v) => v ? String(v) : '—' },
    { key: 'test_coverage', header: 'Coverage', render: (v) => v !== null ? `${v}%` : '—' },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => `${v}h` },
    { key: 'actual_hours', header: 'Actual Hours', render: (v) => v !== null ? `${v}h` : '—' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon btn-sm" onClick={(e) => openEdit(row, e)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Component</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search components..."
          onChange={e => handleSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={e => setFilters(f => ({ ...f, priority: e.target.value as ComponentListParams['priority'] || undefined, page: 1 }))}
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value as ComponentListParams['status'] || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <select
          className="filter-select"
          value={filters.assigned_to || ''}
          onChange={e => setFilters(f => ({ ...f, assigned_to: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Members</option>
          {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable data={items} columns={columns} onRowClick={(row) => navigate(`/components/${row.id}`)} loading={loading} />
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setFilters(f => ({ ...f, page: page - 1 }))}>Previous</button>
            <span>Page {page} of {totalPages} ({total} items)</span>
            <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setFilters(f => ({ ...f, page: page + 1 }))}>Next</button>
          </div>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Component</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>✕</button>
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
                <label className="form-label required">Priority</label>
                <select className="form-select" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as ComponentCreate['priority'] }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select className="form-select" value={form.complexity} onChange={e => setForm(f => ({ ...f, complexity: e.target.value as ComponentCreate['complexity'] }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Hours</label>
                <input type="number" className="form-input" value={form.estimated_hours} onChange={e => setForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} min="1" />
              </div>
              <div className="form-group">
                <label className="form-label">Assign To</label>
                <select className="form-select" value={form.assigned_to || ''} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !form.name}>{saving ? 'Saving...' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {editItem && (
        <div className="modal-overlay" onClick={() => setEditItem(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Component</h2>
              <button className="btn btn-icon" onClick={() => setEditItem(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input className="form-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={editForm.priority || ''} onChange={e => setEditForm(f => ({ ...f, priority: e.target.value as ComponentUpdate['priority'] }))}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={editForm.status || ''} onChange={e => setEditForm(f => ({ ...f, status: e.target.value as ComponentUpdate['status'] }))}>
                  {COMPONENT_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Complexity</label>
                <select className="form-select" value={editForm.complexity || ''} onChange={e => setEditForm(f => ({ ...f, complexity: e.target.value as ComponentUpdate['complexity'] }))}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input type="number" className="form-input" value={editForm.estimated_hours || ''} onChange={e => setEditForm(f => ({ ...f, estimated_hours: Number(e.target.value) }))} min="1" />
              </div>
              <div className="form-group">
                <label className="form-label">Actual Hours</label>
                <input type="number" className="form-input" value={editForm.actual_hours ?? ''} onChange={e => setEditForm(f => ({ ...f, actual_hours: e.target.value ? Number(e.target.value) : null }))} min="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Test Coverage (%)</label>
                <input type="number" className="form-input" value={editForm.test_coverage ?? ''} onChange={e => setEditForm(f => ({ ...f, test_coverage: e.target.value ? Number(e.target.value) : null }))} min="0" max="100" />
              </div>
              <div className="form-group">
                <label className="form-label">Assign To</label>
                <select className="form-select" value={editForm.assigned_to || ''} onChange={e => setEditForm(f => ({ ...f, assigned_to: e.target.value || null }))}>
                  <option value="">Unassigned</option>
                  {teamMembers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditItem(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate} disabled={saving}>{saving ? 'Saving...' : 'Update'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}