import { useState, useEffect } from 'react';
import { list_tags, create_tag, update_tag, delete_tag } from '../api-client';
import type { TagResponse, TagCreate, TagUpdate, TagListParams } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function TagsPage() {
  const [tags, setTags] = useState<TagResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TagListParams>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<TagResponse | null>(null);
  const [form, setForm] = useState<TagCreate>({ name: '', slug: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadTags = async () => {
    setLoading(true);
    try {
      const res = await list_tags({ ...filters, page, page_size: 20 });
      setTags(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    loadTags();
  }, [filters, page]);
  const handleSearch = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(t);
  };
  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };
  const openCreate = () => {
    setEditingTag(null);
    setForm({ name: '', slug: '', description: '' });
    setModalOpen(true);
  };
  const openEdit = (tag: TagResponse) => {
    setEditingTag(tag);
    setForm({ name: tag.name, slug: tag.slug, description: tag.description || '' });
    setModalOpen(true);
  };
  const handleDelete = async (tagId: string) => {
    if (!window.confirm('Delete this tag?')) return;
    try {
      await delete_tag(tagId);
      setToast('Tag deleted');
      loadTags();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingTag) {
        const updateData: TagUpdate = { name: form.name, slug: form.slug, description: form.description || null };
        await update_tag(editingTag.id, updateData);
        setToast('Tag updated');
      } else {
        await create_tag(form);
        setToast('Tag created');
      }
      setModalOpen(false);
      loadTags();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleNameBlur = () => {
    if (!form.slug && form.name) {
      setForm(f => ({ ...f, slug: generateSlug(f.name) }));
    }
  };
  const columns: Column<TagResponse>[] = [
    { key: 'name', header: 'Name' },
    { key: 'slug', header: 'Slug' },
    { key: 'post_count', header: 'Posts' },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button className="btn btn-icon btn-sm" onClick={() => openEdit(row)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  if (toast) setTimeout(() => setToast(null), 3000);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tags</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Add Tag</button>
      </div>
      <div className="filters-bar">
        <input className="search-input" placeholder="Search tags..." onChange={e => handleSearch(e.target.value)} />
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading tags...</div>
        ) : (
          <>
            <DataTable<TagResponse> data={tags} columns={columns} />
            {totalPages > 1 && (
              <div className="pagination">
                <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span>Page {page} of {totalPages} ({total} total)</span>
                <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{editingTag ? 'Edit Tag' : 'Add Tag'}</h2>
              <button className="btn btn-icon" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name <span className="required">*</span></label>
                <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} onBlur={handleNameBlur} required />
              </div>
              <div className="form-group">
                <label className="form-label">Slug <span className="required">*</span></label>
                <input className="form-input" value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-textarea" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}