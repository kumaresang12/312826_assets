import { useState, useEffect } from 'react';
import { list_saved_dates, create_saved_date, update_saved_date, delete_saved_date } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { SavedDateResponse, SavedDateCreateRequest, SavedDateUpdateRequest, SavedDateListParams, Category } from '../types';
import { CATEGORY_OPTIONS } from '../types';
export default function SavedDatesPage() {
  const [items, setItems] = useState<SavedDateResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<SavedDateListParams>({ page: 1, page_size: 20 });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<SavedDateResponse | null>(null);
  const [form, setForm] = useState<SavedDateCreateRequest>({ name: '', date: '', category: 'custom', include_time: false });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    loadData();
  }, [filters]);
  const loadData = async () => {
    setLoading(true);
    try {
      const res = await list_saved_dates(filters);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const handleSearchChange = (value: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const timeout = setTimeout(() => {
      setFilters(f => ({ ...f, search: value || undefined, page: 1 }));
    }, 300);
    setSearchDebounce(timeout);
  };
  const openCreateModal = () => {
    setEditItem(null);
    setForm({ name: '', date: '', category: 'custom', include_time: false });
    setModalOpen(true);
  };
  const openEditModal = (item: SavedDateResponse) => {
    setEditItem(item);
    setForm({
      name: item.name,
      date: item.date.slice(0, 16),
      category: item.category,
      notes: item.notes,
      include_time: item.include_time
    });
    setModalOpen(true);
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.date) return;
    setSaving(true);
    try {
      const data = {
        ...form,
        date: new Date(form.date).toISOString()
      };
      if (editItem) {
        const updated = await update_saved_date(editItem.id, data as SavedDateUpdateRequest);
        setItems(items.map(i => i.id === editItem.id ? updated : i));
        showToast('Updated successfully', 'success');
      } else {
        const created = await create_saved_date(data);
        setItems([created, ...items]);
        setTotal(total + 1);
        showToast('Created successfully', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this saved date?')) return;
    setDeleting(id);
    try {
      await delete_saved_date(id);
      setItems(items.filter(i => i.id !== id));
      setTotal(total - 1);
      showToast('Deleted successfully', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setDeleting(null);
    }
  };
  const getPillClass = (category: Category) => {
    return `pill pill-${category}`;
  };
  const columns: Column<SavedDateResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'date',
      header: 'Date',
      render: (val) => new Date(String(val)).toLocaleDateString()
    },
    {
      key: 'category',
      header: 'Category',
      render: (val) => <span className={getPillClass(val as Category)}>{String(val)}</span>
    },
    { key: 'notes', header: 'Notes', render: (val) => String(val || '-') },
    {
      key: 'created_at',
      header: 'Created',
      render: (val) => new Date(String(val)).toLocaleDateString()
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Saved Dates</h1>
        <p className="page-subtitle">Manage your important dates for quick access</p>
      </div>
      <div className="card">
        <div className="card-header">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={filters.category || ''}
                onChange={e => setFilters(f => ({ ...f, category: e.target.value as Category || undefined, page: 1 }))}
              >
                <option value="">All Categories</option>
                {CATEGORY_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                placeholder="Search by name..."
                onChange={e => handleSearchChange(e.target.value)}
              />
            </div>
          </div>
          <button className="btn btn-primary" onClick={openCreateModal}>+ Add Date</button>
        </div>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            <DataTable
              data={items}
              columns={columns}
              onRowClick={openEditModal}
              actions={(row) => (
                <div style={{ display: 'flex', gap: 4 }}>
                  <button className="btn-icon" onClick={() => openEditModal(row)} title="Edit">
                    ✏️
                  </button>
                  <button
                    className="btn-icon"
                    onClick={() => handleDelete(row.id)}
                    disabled={deleting === row.id}
                    title="Delete"
                  >
                    {deleting === row.id ? '...' : '🗑️'}
                  </button>
                </div>
              )}
            />
            {total > (filters.page_size || 20) && (
              <div className="pagination">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                  disabled={(filters.page || 1) <= 1}
                >
                  Previous
                </button>
                <span style={{ padding: '8px 16px', color: 'var(--text-muted)' }}>
                  Page {filters.page || 1} of {Math.ceil(total / (filters.page_size || 20))}
                </span>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                  disabled={(filters.page || 1) >= Math.ceil(total / (filters.page_size || 20))}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editItem ? 'Edit Saved Date' : 'Add Saved Date'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                  maxLength={100}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select
                  className="form-select"
                  value={form.category}
                  onChange={e => setForm(f => ({ ...f, category: e.target.value as Category }))}
                >
                  {CATEGORY_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.notes || ''}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  maxLength={500}
                />
              </div>
              <div className="form-group">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={form.include_time || false}
                    onChange={e => setForm(f => ({ ...f, include_time: e.target.checked }))}
                  />
                  Include time in calculations
                </label>
              </div>
              <div className="btn-group">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}