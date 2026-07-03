import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { list_components, create_component, update_component, delete_component, list_developers } from '../api-client';
import type { ComponentResponse, ComponentCreateRequest, ComponentUpdateRequest, ComponentListParams, DeveloperResponse, MigrationStatus, Complexity } from '../types';
import { MIGRATION_STATUS_OPTIONS, COMPLEXITY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function ComponentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [components, setComponents] = useState<ComponentResponse[]>([]);
  const [developers, setDevelopers] = useState<DeveloperResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ComponentListParams>({
    search: '',
    migration_status: (searchParams.get('migration_status') as MigrationStatus) || undefined,
    complexity: undefined,
    assigned_to: undefined,
    page: 1,
    page_size: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingComponent, setEditingComponent] = useState<ComponentResponse | null>(null);
  const [form, setForm] = useState<ComponentCreateRequest>({
    name: '',
    description: '',
    vue_file_path: '',
    react_file_path: '',
    complexity: 'medium',
    migration_status: 'pending',
    assigned_to: null,
    notes: '',
    estimated_hours: undefined,
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadComponents = async (params: ComponentListParams) => {
    setLoading(true);
    try {
      const res = await list_components(params);
      setComponents(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadDevelopers = async () => {
    try {
      const res = await list_developers({ page_size: 100 });
      setDevelopers(res.items);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadDevelopers();
  }, []);

  useEffect(() => {
    loadComponents(filters);
  }, [filters]);

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };

  const handleCreate = async () => {
    try {
      await create_component(form);
      setShowModal(false);
      resetForm();
      loadComponents(filters);
      setToast('Component created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editingComponent) return;
    const updateData: ComponentUpdateRequest = { ...form };
    try {
      await update_component(editingComponent.id, updateData);
      setShowModal(false);
      setEditingComponent(null);
      resetForm();
      loadComponents(filters);
      setToast('Component updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await delete_component(id);
      loadComponents(filters);
      setToast('Component deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      vue_file_path: '',
      react_file_path: '',
      complexity: 'medium',
      migration_status: 'pending',
      assigned_to: null,
      notes: '',
      estimated_hours: undefined,
    });
  };

  const openEditModal = (comp: ComponentResponse) => {
    setEditingComponent(comp);
    setForm({
      name: comp.name,
      description: comp.description || '',
      vue_file_path: comp.vue_file_path,
      react_file_path: comp.react_file_path || '',
      complexity: comp.complexity,
      migration_status: comp.migration_status,
      assigned_to: comp.assigned_to,
      notes: comp.notes || '',
      estimated_hours: comp.estimated_hours || undefined,
    });
    setShowModal(true);
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const columns: Column<ComponentResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'migration_status',
      header: 'Status',
      render: (val) => <span className={`pill pill-${val}`}>{String(val).replace('_', ' ')}</span>,
    },
    {
      key: 'complexity',
      header: 'Complexity',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>,
    },
    { key: 'assigned_developer_name', header: 'Assigned To', render: (val) => val || '—' },
    { key: 'estimated_hours', header: 'Est. Hours', render: (val) => (val !== null ? String(val) : '—') },
    { key: 'actual_hours', header: 'Actual Hours', render: (val) => (val !== null ? String(val) : '—') },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (val) => new Date(String(val)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions" onClick={(e) => e.stopPropagation()}>
          <button className="btn btn-icon" onClick={() => openEditModal(row)} title="Edit">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button className="btn btn-icon" onClick={() => handleDelete(row.id)} title="Delete">
            <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Components</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingComponent(null); setShowModal(true); }}>
          + Add Component
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search components..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.migration_status || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, migration_status: e.target.value as MigrationStatus || undefined, page: 1 }))}
        >
          <option value="">All Statuses</option>
          {MIGRATION_STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.complexity || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, complexity: e.target.value as Complexity || undefined, page: 1 }))}
        >
          <option value="">All Complexities</option>
          {COMPLEXITY_OPTIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className="filter-select"
          value={filters.assigned_to || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, assigned_to: e.target.value || undefined, page: 1 }))}
        >
          <option value="">All Developers</option>
          {developers.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading components...</div>
      ) : components.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-state-title">No components found</div>
          <p>Get started by adding your first component to track.</p>
          <button className="btn btn-primary empty-state-btn" onClick={() => { resetForm(); setShowModal(true); }}>
            + Add Component
          </button>
        </div>
      ) : (
        <>
          <DataTable
            data={components}
            columns={columns}
            keyField="id"
            onRowClick={(row) => navigate(`/components?id=${row.id}`)}
          />
          <div className="pagination">
            <button
              className="btn btn-secondary"
              disabled={filters.page === 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) - 1 }))}
            >
              Previous
            </button>
            <span className="pagination-info">Page {filters.page} of {totalPages}</span>
            <button
              className="btn btn-secondary"
              disabled={filters.page === totalPages}
              onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page || 1) + 1 }))}
            >
              Next
            </button>
          </div>
        </>
      )}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingComponent ? 'Edit Component' : 'Add Component'}</h2>
              <button className="btn btn-icon" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Vue File Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.vue_file_path}
                  onChange={(e) => setForm((prev) => ({ ...prev, vue_file_path: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">React File Path</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.react_file_path}
                  onChange={(e) => setForm((prev) => ({ ...prev, react_file_path: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Complexity</label>
                <select
                  className="form-select"
                  value={form.complexity}
                  onChange={(e) => setForm((prev) => ({ ...prev, complexity: e.target.value as Complexity }))}
                >
                  {COMPLEXITY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Migration Status</label>
                <select
                  className="form-select"
                  value={form.migration_status}
                  onChange={(e) => setForm((prev) => ({ ...prev, migration_status: e.target.value as MigrationStatus }))}
                >
                  {MIGRATION_STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assigned To</label>
                <select
                  className="form-select"
                  value={form.assigned_to || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, assigned_to: e.target.value || null }))}
                >
                  <option value="">Unassigned</option>
                  {developers.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Estimated Hours</label>
                <input
                  type="number"
                  className="form-input"
                  value={form.estimated_hours ?? ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, estimated_hours: e.target.value ? Number(e.target.value) : undefined }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingComponent ? handleUpdate : handleCreate}>
                {editingComponent ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}