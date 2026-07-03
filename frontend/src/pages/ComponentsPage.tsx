import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_developers } from '../api-client';
import type { Component, ComponentCreate, ComponentUpdate, ComponentListParams, Developer, Status, ComponentType, Priority } from '../types';
import { STATUS_OPTIONS, COMPONENT_TYPE_OPTIONS, PRIORITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState<Component[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    status: (searchParams.get('status') as Status) || undefined,
    component_type: undefined,
    priority: undefined,
    assigned_to: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Component | null>(null);
  const [form, setForm] = useState<ComponentCreate>({
    name: '',
    angular_path: '',
    react_path: null,
    component_type: 'page',
    status: 'pending',
    priority: 'medium',
    estimated_hours: 0,
    assigned_to: null,
    description: null,
    dependencies: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [statusDropdown, setStatusDropdown] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const data = await list_components(params);
      setItems(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadData(filters);
  }, [filters, loadData]);
  useEffect(() => {
    const loadDevelopers = async () => {
      try {
        const data = await list_developers({ page_size: 100 });
        setDevelopers(data.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadDevelopers();
  }, []);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof ComponentListParams, value: string) => {
    setFilters((f) => ({ ...f, [key]: value || undefined, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((f) => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({
      name: '',
      angular_path: '',
      react_path: null,
      component_type: 'page',
      status: 'pending',
      priority: 'medium',
      estimated_hours: 0,
      assigned_to: null,
      description: null,
      dependencies: null,
    });
    setShowModal(true);
  };
  const openEditModal = (item: Component) => {
    setEditItem(item);
    setForm({
      name: item.name,
      angular_path: item.angular_path,
      react_path: item.react_path,
      component_type: item.component_type,
      status: item.status,
      priority: item.priority,
      estimated_hours: item.estimated_hours,
      assigned_to: item.assigned_to,
      description: item.description,
      dependencies: item.dependencies,
    });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        const updateData: ComponentUpdate = { ...form };
        if (editItem) {
          (updateData as ComponentUpdate & { actual_hours?: number | null }).actual_hours = editItem.actual_hours;
        }
        await update_component(editItem.id, updateData);
        setToast('Component updated');
      } else {
        await create_component(form);
        setToast('Component created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this component?')) return;
    try {
      await delete_component(id);
      setToast('Component deleted');
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleStatusChange = async (item: Component, newStatus: Status) => {
    try {
      await update_component(item.id, { status: newStatus });
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, status: newStatus } : i)));
      setStatusDropdown(null);
      setToast('Status updated');
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const columns: Column<Component>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'component_type',
      header: 'Type',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (v, row) => (
        <div className="status-dropdown">
          <span
            className={`pill pill-${v}`}
            style={{ cursor: 'pointer' }}
            onClick={() => setStatusDropdown(statusDropdown === row.id ? null : row.id)}
          >
            {String(v).replace('_', ' ')}
          </span>
          {statusDropdown === row.id && (
            <div className="status-dropdown-menu">
              {STATUS_OPTIONS.map((s) => (
                <div key={s} className="status-dropdown-item" onClick={() => handleStatusChange(row, s)}>
                  {s.replace('_', ' ')}
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (v) => <span className={`pill pill-${v}`}>{String(v)}</span>,
    },
    {
      key: 'assigned_developer_name',
      header: 'Assigned To',
      render: (v) => (v ? String(v) : '-'),
    },
    { key: 'estimated_hours', header: 'Est. Hours', render: (v) => `${v}h` },
    { key: 'actual_hours', header: 'Actual Hours', render: (v) => (v !== null ? `${v}h` : '-') },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => navigate(`/components/${row.id}`)} title="View">👁</button>
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Component</button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.status || ''}
          onChange={(e) => handleFilterChange('status', e.target.value)}
        >
          <option value="">All Status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.component_type || ''}
          onChange={(e) => handleFilterChange('component_type', e.target.value)}
        >
          <option value="">All Types</option>
          {COMPONENT_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.priority || ''}
          onChange={(e) => handleFilterChange('priority', e.target.value)}
        >
          <option value="">All Priority</option>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.assigned_to || ''}
          onChange={(e) => handleFilterChange('assigned_to', e.target.value)}
        >
          <option value="">All Developers</option>
          {developers.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No components found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Add your first component</button>
          </div>
        ) : (
          <>
            <DataTable<Component> data={items} columns={columns} keyField="id" />
            <div className="pagination">
              <button className="btn btn-sm btn-secondary" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages} ({total} total)</span>
              <button className="btn btn-sm btn-secondary" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Component' : 'Add Component'}</h2>
              <button className="icon-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Angular Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.angular_path}
                  onChange={(e) => setForm({ ...form, angular_path: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">React Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.react_path || ''}
                  onChange={(e) => setForm({ ...form, react_path: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Component Type</label>
                <select
                  className="form-select"
                  value={form.component_type}
                  onChange={(e) => setForm({ ...form, component_type: e.target.value as ComponentType })}
                >
                  {COMPONENT_TYPE_OPTIONS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="form-group">
                <label className="form-label required">Priority</label>
                <select
                  className="form-select"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Estimated Hours</label>
                <input
                  type="number"
                  className="form-input"
                  min="0"
                  value={form.estimated_hours}
                  onChange={(e) => setForm({ ...form, estimated_hours: Number(e.target.value) })}
                />
              </div>
              {editItem && (
                <div className="form-group">
                  <label className="form-label">Actual Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    min="0"
                    value={editItem.actual_hours ?? ''}
                    onChange={(e) => setEditItem({ ...editItem, actual_hours: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select
                  className="form-select"
                  value={form.assigned_to || ''}
                  onChange={(e) => setForm({ ...form, assigned_to: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  {developers.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value || null })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Dependencies</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.dependencies || ''}
                  onChange={(e) => setForm({ ...form, dependencies: e.target.value || null })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSubmit}>{editItem ? 'Update' : 'Create'}</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}