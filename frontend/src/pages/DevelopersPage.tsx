import { useState, useEffect, useCallback } from 'react';
import { list_developers, create_developer, update_developer, delete_developer } from '../api-client';
import type { Developer, DeveloperCreate, DeveloperListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function DevelopersPage() {
  const [items, setItems] = useState<Developer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DeveloperListParams>({
    search: '',
    is_active: undefined,
    page: 1,
    page_size: 20,
  });
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<Developer | null>(null);
  const [form, setForm] = useState<DeveloperCreate>({
    name: '',
    email: '',
    is_active: true,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadData = useCallback(async (params: DeveloperListParams) => {
    setLoading(true);
    try {
      const data = await list_developers(params);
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
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters((f) => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  const handleFilterChange = (key: keyof DeveloperListParams, value: string) => {
    let parsedValue: boolean | undefined = undefined;
    if (value === 'true') parsedValue = true;
    else if (value === 'false') parsedValue = false;
    setFilters((f) => ({ ...f, [key]: parsedValue, page: 1 }));
  };
  const handlePageChange = (newPage: number) => {
    setFilters((f) => ({ ...f, page: newPage }));
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', email: '', is_active: true });
    setShowModal(true);
  };
  const openEditModal = (item: Developer) => {
    setEditItem(item);
    setForm({ name: item.name, email: item.email, is_active: item.is_active });
    setShowModal(true);
  };
  const handleSubmit = async () => {
    try {
      if (editItem) {
        await update_developer(editItem.id, form);
        setToast('Developer updated');
      } else {
        await create_developer(form);
        setToast('Developer created');
      }
      setShowModal(false);
      loadData(filters);
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this developer?')) return;
    try {
      await delete_developer(id);
      setToast('Developer deleted');
      loadData(filters);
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
  const columns: Column<Developer>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    {
      key: 'is_active',
      header: 'Status',
      render: (v) => <span className={`pill pill-${v ? 'active' : 'inactive'}`}>{v ? 'Active' : 'Inactive'}</span>,
    },
    { key: 'assigned_components_count', header: 'Assigned Components' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => openEditModal(row)} title="Edit">✏️</button>
          <button className="icon-btn danger" onClick={() => handleDelete(row.id)} title="Delete">🗑</button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Developers</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>+ Add Developer</button>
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
          value={filters.is_active === undefined ? '' : String(filters.is_active)}
          onChange={(e) => handleFilterChange('is_active', e.target.value)}
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <p>No developers found.</p>
            <button className="btn btn-primary" onClick={openCreateModal}>Add your first developer</button>
          </div>
        ) : (
          <>
            <DataTable<Developer> data={items} columns={columns} keyField="id" />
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
              <h2 className="modal-title">{editItem ? 'Edit Developer' : 'Add Developer'}</h2>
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
                <label className="form-label required">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  Active
                </label>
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