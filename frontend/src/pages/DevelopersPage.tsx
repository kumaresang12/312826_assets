import { useState, useEffect } from 'react';
import { list_developers, create_developer, update_developer, delete_developer } from '../api-client';
import type { DeveloperResponse, DeveloperCreateRequest, DeveloperUpdateRequest, DeveloperListParams, SkillLevel } from '../types';
import { SKILL_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function DevelopersPage() {
  const [developers, setDevelopers] = useState<DeveloperResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<DeveloperListParams>({
    search: '',
    skill_level: undefined,
    page: 1,
    page_size: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingDeveloper, setEditingDeveloper] = useState<DeveloperResponse | null>(null);
  const [form, setForm] = useState<DeveloperCreateRequest>({
    name: '',
    email: '',
    skill_level: 'mid',
    avatar_url: null,
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadDevelopers = async (params: DeveloperListParams) => {
    setLoading(true);
    try {
      const res = await list_developers(params);
      setDevelopers(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDevelopers(filters);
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
      await create_developer(form);
      setShowModal(false);
      resetForm();
      loadDevelopers(filters);
      setToast('Developer created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editingDeveloper) return;
    const updateData: DeveloperUpdateRequest = { ...form };
    try {
      await update_developer(editingDeveloper.id, updateData);
      setShowModal(false);
      setEditingDeveloper(null);
      resetForm();
      loadDevelopers(filters);
      setToast('Developer updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this developer?')) return;
    try {
      await delete_developer(id);
      loadDevelopers(filters);
      setToast('Developer deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      email: '',
      skill_level: 'mid',
      avatar_url: null,
    });
  };

  const openEditModal = (dev: DeveloperResponse) => {
    setEditingDeveloper(dev);
    setForm({
      name: dev.name,
      email: dev.email,
      skill_level: dev.skill_level,
      avatar_url: dev.avatar_url,
    });
    setShowModal(true);
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const columns: Column<DeveloperResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'skill_level',
      header: 'Skill Level',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>,
    },
    { key: 'components_assigned', header: 'Assigned' },
    { key: 'components_completed', header: 'Completed' },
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
        <h1 className="page-title">Developers</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingDeveloper(null); setShowModal(true); }}>
          + Add Developer
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search developers..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.skill_level || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, skill_level: e.target.value as SkillLevel || undefined, page: 1 }))}
        >
          <option value="">All Skill Levels</option>
          {SKILL_LEVEL_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading developers...</div>
      ) : developers.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-state-title">No developers found</div>
          <p>Add your team members to assign components.</p>
          <button className="btn btn-primary empty-state-btn" onClick={() => { resetForm(); setShowModal(true); }}>
            + Add Developer
          </button>
        </div>
      ) : (
        <>
          <DataTable
            data={developers}
            columns={columns}
            keyField="id"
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
              <h2 className="modal-title">{editingDeveloper ? 'Edit Developer' : 'Add Developer'}</h2>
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
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Skill Level</label>
                <select
                  className="form-select"
                  value={form.skill_level}
                  onChange={(e) => setForm((prev) => ({ ...prev, skill_level: e.target.value as SkillLevel }))}
                >
                  {SKILL_LEVEL_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.avatar_url || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, avatar_url: e.target.value || null }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingDeveloper ? handleUpdate : handleCreate}>
                {editingDeveloper ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}