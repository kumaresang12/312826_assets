import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { list_developers, create_developer, update_developer, delete_developer } from '../api-client';
import type { DeveloperResponse, DeveloperCreate, DeveloperUpdate, DeveloperListParams } from '../types';
import { SKILL_LEVEL_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

const skillColors: Record<string, string> = {
  junior: 'pill-light-blue', mid: 'pill-blue', senior: 'pill-dark-blue', lead: 'pill-purple'
};

export default function DevelopersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [developers, setDevelopers] = useState<DeveloperResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<DeveloperResponse | null>(null);
  const [filters, setFilters] = useState<DeveloperListParams>({
    search: searchParams.get('search') || '',
    skill_level: (searchParams.get('skill_level') as DeveloperListParams['skill_level']) || undefined,
    is_active: searchParams.get('is_active') === 'true' ? true : searchParams.get('is_active') === 'false' ? false : undefined,
    sort_by: 'name',
    order: 'asc',
    page: 1,
    page_size: 20
  });
  const [formData, setFormData] = useState<DeveloperCreate>({
    name: '', email: '', skill_level: 'mid', angular_experience: false, react_experience: true, max_weekly_hours: 40, is_active: true
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadDevelopers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list_developers({ ...filters, page });
      setDevelopers(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { loadDevelopers(); }, [loadDevelopers]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFilterChange = (key: keyof DeveloperListParams, value: string) => {
    let parsedValue: string | boolean | undefined = value || undefined;
    if (key === 'is_active') {
      parsedValue = value === 'true' ? true : value === 'false' ? false : undefined;
    }
    const newFilters = { ...filters, [key]: parsedValue };
    setFilters(newFilters);
    setPage(1);
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => { if (v !== undefined && v !== '') params.set(k, String(v)); });
    setSearchParams(params);
  };

  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => handleFilterChange('search', value), 300);
    setDebounceTimer(timer);
  };

  const handleSort = (key: string) => {
    const newOrder = filters.sort_by === key && filters.order === 'asc' ? 'desc' : 'asc';
    setFilters({ ...filters, sort_by: key as DeveloperListParams['sort_by'], order: newOrder });
  };

  const openCreateModal = () => {
    setEditItem(null);
    setFormData({ name: '', email: '', skill_level: 'mid', angular_experience: false, react_experience: true, max_weekly_hours: 40, is_active: true });
    setModalOpen(true);
  };

  const openEditModal = (item: DeveloperResponse) => {
    setEditItem(item);
    setFormData({
      name: item.name,
      email: item.email,
      skill_level: item.skill_level,
      angular_experience: item.angular_experience,
      react_experience: item.react_experience,
      max_weekly_hours: item.max_weekly_hours,
      is_active: item.is_active
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updateData: DeveloperUpdate = { ...formData };
        await update_developer(editItem.id, updateData);
        setToast('Developer updated');
      } else {
        await create_developer(formData);
        setToast('Developer created');
      }
      setModalOpen(false);
      loadDevelopers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this developer?')) return;
    try {
      await delete_developer(id);
      setToast('Developer deleted');
      loadDevelopers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const toggleActive = async (dev: DeveloperResponse) => {
    try {
      await update_developer(dev.id, { is_active: !dev.is_active });
      loadDevelopers();
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const columns: Column<DeveloperResponse>[] = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'email', header: 'Email' },
    { key: 'skill_level', header: 'Skill Level', sortable: true, render: v => <span className={`pill ${skillColors[v as string]}`}>{String(v)}</span> },
    { key: 'angular_experience', header: 'Angular', render: v => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'react_experience', header: 'React', render: v => v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span> },
    { key: 'assigned_components_count', header: 'Assigned' },
    { key: 'is_active', header: 'Active', render: (v, row) => (
      <button className="btn-icon" onClick={() => toggleActive(row)} title="Toggle active">
        {v ? <span className="check-icon">✓</span> : <span className="x-icon">✗</span>}
      </button>
    )}
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Developers</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Developer</button>
      </div>
      <div className="filters-bar">
        <input type="text" className="filter-input" placeholder="Search by name or email..." defaultValue={filters.search} onChange={e => handleSearchChange(e.target.value)} />
        <select className="filter-select" value={filters.skill_level || ''} onChange={e => handleFilterChange('skill_level', e.target.value)}>
          <option value="">All Skill Levels</option>
          {SKILL_LEVEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.is_active === undefined ? '' : String(filters.is_active)} onChange={e => handleFilterChange('is_active', e.target.value)}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading...</div>
      ) : (
        <>
          <DataTable
            data={developers}
            columns={columns}
            sortBy={filters.sort_by}
            order={filters.order}
            onSort={handleSort}
            renderActions={row => (
              <>
                <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">✏️</button>
                <button className="btn-icon" onClick={() => handleDelete(row.id)} title="Delete">🗑️</button>
              </>
            )}
          />
          <div className="pagination">
            <div className="pagination-info">Showing {developers.length} of {total} developers</div>
            <div className="pagination-controls">
              <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ padding: '0 0.5rem' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        </>
      )}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editItem ? 'Edit Developer' : 'Add Developer'}</h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Name</label>
                  <input type="text" className="form-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Email</label>
                  <input type="email" className="form-input" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label required">Skill Level</label>
                  <select className="form-select" value={formData.skill_level} onChange={e => setFormData({ ...formData, skill_level: e.target.value as DeveloperCreate['skill_level'] })} required>
                    {SKILL_LEVEL_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Max Weekly Hours</label>
                  <input type="number" className="form-input" min={1} max={60} value={formData.max_weekly_hours || 40} onChange={e => setFormData({ ...formData, max_weekly_hours: Number(e.target.value) })} />
                </div>
                <div style={{ display: 'flex', gap: '2rem', marginTop: '0.5rem' }}>
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.angular_experience || false} onChange={e => setFormData({ ...formData, angular_experience: e.target.checked })} />
                    Angular Experience
                  </label>
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.react_experience || false} onChange={e => setFormData({ ...formData, react_experience: e.target.checked })} />
                    React Experience
                  </label>
                  <label className="form-checkbox">
                    <input type="checkbox" checked={formData.is_active || false} onChange={e => setFormData({ ...formData, is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editItem ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}