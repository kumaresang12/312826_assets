import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { list_tags, create_tag, delete_tag } from '../api-client';
import type { TagResponse, TagCreateRequest } from '../types';
export default function TagsPage() {
  const [tags, setTags] = useState<TagResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState<TagCreateRequest>({ name: '', color: '#6B7280' });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };
  const loadTags = async (searchTerm?: string) => {
    setLoading(true);
    try {
      const result = await list_tags(searchTerm);
      setTags(result.data);
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTags();
  }, []);
  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      loadTags(value || undefined);
    }, 300);
    setDebounceTimer(timer);
  };
  const handleCreate = async () => {
    setSubmitting(true);
    try {
      await create_tag(createForm);
      setCreateModalOpen(false);
      setCreateForm({ name: '', color: '#6B7280' });
      loadTags(search || undefined);
      showToast('Tag created successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };
  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this tag?')) return;
    try {
      await delete_tag(id);
      loadTags(search || undefined);
      showToast('Tag deleted successfully', 'success');
    } catch (e) {
      showToast((e as Error).message, 'error');
    }
  };
  const columns: Column<TagResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (value, row) => (
        <span className="flex items-center gap-2">
          <span className="color-dot" style={{ background: row.color }} />
          {String(value)}
        </span>
      )
    },
    {
      key: 'color',
      header: 'Color',
      render: (value) => (
        <span className="flex items-center gap-2">
          <span className="color-dot" style={{ background: String(value) }} />
          {String(value)}
        </span>
      )
    },
    { key: 'task_count', header: 'Tasks' },
    {
      key: 'id',
      header: 'Actions',
      width: '80px',
      render: (_, row) => (
        <button
          className="btn btn-ghost btn-icon btn-sm"
          onClick={e => { e.stopPropagation(); handleDelete(row.id); }}
          title="Delete"
        >
          🗑️
        </button>
      )
    }
  ];
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tags</h1>
          <p className="page-subtitle">{tags.length} tags</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreateModalOpen(true)}>
          + New Tag
        </button>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search tags..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
      </div>
      <div className="card">
        <DataTable<TagResponse>
          data={tags}
          columns={columns}
          keyField="id"
          loading={loading}
          emptyMessage="No tags found"
        />
      </div>
      {createModalOpen && (
        <div className="modal-overlay" onClick={() => setCreateModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create Tag</h2>
              <button className="modal-close" onClick={() => setCreateModalOpen(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.name}
                  onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Enter tag name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <input
                  type="color"
                  className="form-input"
                  style={{ height: '46px', padding: '4px' }}
                  value={createForm.color || '#6B7280'}
                  onChange={e => setCreateForm(f => ({ ...f, color: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setCreateModalOpen(false)}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleCreate}
                disabled={!createForm.name || submitting}
              >
                {submitting ? 'Creating...' : 'Create Tag'}
              </button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'success' ? '✓' : '⚠'} {toast.message}
        </div>
      )}
    </div>
  );
}