import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_content_sections, create_content_section, update_content_section, delete_content_section } from '../api-client';
import { ContentSectionResponse, ContentSectionRequest, SECTION_TYPE_OPTIONS, SectionType } from '../types';

export default function ContentPage() {
  const [sections, setSections] = useState<ContentSectionResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingSection, setEditingSection] = useState<ContentSectionResponse | null>(null);
  const [sectionTypeFilter, setSectionTypeFilter] = useState<string>('');
  const [publishedFilter, setPublishedFilter] = useState<string>('');
  const [form, setForm] = useState<ContentSectionRequest>({
    section_type: 'hero',
    title: '',
    subtitle: '',
    content: '',
    image_url: '',
    cta_text: '',
    cta_url: '',
    display_order: 0,
    published: false,
  });

  const loadSections = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (sectionTypeFilter) params.section_type = sectionTypeFilter;
      if (publishedFilter) params.published = publishedFilter === 'true';
      const data = await get_content_sections(params);
      setSections(data);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSections();
  }, [sectionTypeFilter, publishedFilter]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleCreate = () => {
    setEditingSection(null);
    setForm({
      section_type: 'hero',
      title: '',
      subtitle: '',
      content: '',
      image_url: '',
      cta_text: '',
      cta_url: '',
      display_order: 0,
      published: false,
    });
    setShowModal(true);
  };

  const handleEdit = (section: ContentSectionResponse) => {
    setEditingSection(section);
    setForm({
      section_type: section.section_type,
      title: section.title,
      subtitle: section.subtitle || '',
      content: section.content,
      image_url: section.image_url || '',
      cta_text: section.cta_text || '',
      cta_url: section.cta_url || '',
      display_order: section.display_order,
      published: section.published,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSection) {
        const updated = await update_content_section(editingSection.id, form);
        setSections(sections.map(s => s.id === updated.id ? updated : s));
        setToast('Content section updated successfully');
      } else {
        const created = await create_content_section(form);
        setSections([...sections, created]);
        setToast('Content section created successfully');
      }
      setShowModal(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this content section?')) return;
    try {
      await delete_content_section(id);
      setSections(sections.filter(s => s.id !== id));
      setToast('Content section deleted successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleTogglePublished = async (section: ContentSectionResponse) => {
    try {
      const updated = await update_content_section(section.id, {
        ...section,
        published: !section.published,
      });
      setSections(sections.map(s => s.id === updated.id ? updated : s));
      setToast('Content section updated successfully');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const columns: Column<ContentSectionResponse>[] = [
    {
      key: 'section_type',
      header: 'Type',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {String(value)}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Title',
    },
    {
      key: 'published',
      header: 'Published',
      render: (value, row) => (
        <button
          className={`published-status published-${value}`}
          onClick={() => handleTogglePublished(row)}
        >
          {value ? '✓' : '✗'}
        </button>
      ),
    },
    {
      key: 'display_order',
      header: 'Order',
    },
    {
      key: 'updated_at',
      header: 'Updated',
      render: (value) => new Date(String(value)).toLocaleDateString(),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(row)}>
            Edit
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(row.id)}>
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Content Management</h1>
        <p className="page-subtitle">Manage website content sections</p>
      </div>

      <div className="card">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Type</label>
            <select
              className="select"
              value={sectionTypeFilter}
              onChange={(e) => setSectionTypeFilter(e.target.value)}
            >
              <option value="">All types</option>
              {SECTION_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Published</label>
            <select
              className="select"
              value={publishedFilter}
              onChange={(e) => setPublishedFilter(e.target.value)}
            >
              <option value="">All</option>
              <option value="true">Published</option>
              <option value="false">Draft</option>
            </select>
          </div>
          <button className="btn btn-primary" onClick={handleCreate}>
            Add Content
          </button>
          <button className="btn btn-secondary" onClick={loadSections}>
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : (
          <DataTable data={sections} columns={columns} />
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingSection ? 'Edit Content Section' : 'Create Content Section'}
              </h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Type</label>
                  <select
                    className="select"
                    value={form.section_type}
                    onChange={(e) => setForm({ ...form, section_type: e.target.value as SectionType })}
                    required
                  >
                    {SECTION_TYPE_OPTIONS.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    className="input"
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Subtitle</label>
                  <input
                    className="input"
                    type="text"
                    value={form.subtitle}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label required">Content</label>
                  <textarea
                    className="textarea"
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Image URL</label>
                  <input
                    className="input"
                    type="url"
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CTA Text</label>
                  <input
                    className="input"
                    type="text"
                    value={form.cta_text}
                    onChange={(e) => setForm({ ...form, cta_text: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">CTA URL</label>
                  <input
                    className="input"
                    type="url"
                    value={form.cta_url}
                    onChange={(e) => setForm({ ...form, cta_url: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Display Order</label>
                  <input
                    className="input"
                    type="number"
                    value={form.display_order}
                    onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-item">
                    <input
                      className="checkbox"
                      type="checkbox"
                      checked={form.published}
                      onChange={(e) => setForm({ ...form, published: e.target.checked })}
                    />
                    <span className="checkbox-label">Published</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingSection ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}