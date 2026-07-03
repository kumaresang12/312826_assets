import { useState, useEffect } from 'react';
import { list_patterns, create_pattern, update_pattern, delete_pattern } from '../api-client';
import type { PatternResponse, PatternCreateRequest, PatternUpdateRequest, PatternListParams, Category } from '../types';
import { CATEGORY_OPTIONS } from '../types';
import DataTable, { Column } from '../components/DataTable';

export default function PatternsPage() {
  const [patterns, setPatterns] = useState<PatternResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<PatternListParams>({
    search: '',
    category: undefined,
    page: 1,
    page_size: 20,
  });
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingPattern, setEditingPattern] = useState<PatternResponse | null>(null);
  const [viewingPattern, setViewingPattern] = useState<PatternResponse | null>(null);
  const [form, setForm] = useState<PatternCreateRequest>({
    name: '',
    description: '',
    category: 'components',
    vue_example: '',
    react_example: '',
    usage_notes: '',
  });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  const loadPatterns = async (params: PatternListParams) => {
    setLoading(true);
    try {
      const res = await list_patterns(params);
      setPatterns(res.items);
      setTotalPages(res.total_pages);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatterns(filters);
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
      await create_pattern(form);
      setShowModal(false);
      resetForm();
      loadPatterns(filters);
      setToast('Pattern created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleUpdate = async () => {
    if (!editingPattern) return;
    const updateData: PatternUpdateRequest = { ...form };
    try {
      await update_pattern(editingPattern.id, updateData);
      setShowModal(false);
      setEditingPattern(null);
      resetForm();
      loadPatterns(filters);
      setToast('Pattern updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this pattern?')) return;
    try {
      await delete_pattern(id);
      loadPatterns(filters);
      setToast('Pattern deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      category: 'components',
      vue_example: '',
      react_example: '',
      usage_notes: '',
    });
  };

  const openEditModal = (pattern: PatternResponse) => {
    setEditingPattern(pattern);
    setForm({
      name: pattern.name,
      description: pattern.description || '',
      category: pattern.category,
      vue_example: pattern.vue_example,
      react_example: pattern.react_example,
      usage_notes: pattern.usage_notes || '',
    });
    setShowModal(true);
  };

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const columns: Column<PatternResponse>[] = [
    { key: 'name', header: 'Name' },
    {
      key: 'category',
      header: 'Category',
      render: (val) => <span className={`pill pill-${val}`}>{String(val)}</span>,
    },
    { key: 'usage_count', header: 'Usage Count' },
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
        <h1 className="page-title">Patterns Library</h1>
        <button className="btn btn-primary" onClick={() => { resetForm(); setEditingPattern(null); setShowModal(true); }}>
          + Add Pattern
        </button>
      </div>
      <div className="filters">
        <input
          type="text"
          className="filter-input"
          placeholder="Search patterns..."
          defaultValue={filters.search}
          onChange={(e) => handleSearchChange(e.target.value)}
        />
        <select
          className="filter-select"
          value={filters.category || ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value as Category || undefined, page: 1 }))}
        >
          <option value="">All Categories</option>
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      {error && <div className="error">{error}</div>}
      {loading ? (
        <div className="loading">Loading patterns...</div>
      ) : patterns.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-state-title">No patterns found</div>
          <p>Start building your patterns library.</p>
          <button className="btn btn-primary empty-state-btn" onClick={() => { resetForm(); setShowModal(true); }}>
            + Add Pattern
          </button>
        </div>
      ) : (
        <>
          <DataTable
            data={patterns}
            columns={columns}
            keyField="id"
            onRowClick={(row) => setViewingPattern(row)}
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
              <h2 className="modal-title">{editingPattern ? 'Edit Pattern' : 'Add Pattern'}</h2>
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
                <label className="form-label required">Category</label>
                <select
                  className="form-select"
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value as Category }))}
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label required">Vue Example</label>
                <textarea
                  className="form-textarea"
                  style={{ fontFamily: 'monospace' }}
                  value={form.vue_example}
                  onChange={(e) => setForm((prev) => ({ ...prev, vue_example: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">React Example</label>
                <textarea
                  className="form-textarea"
                  style={{ fontFamily: 'monospace' }}
                  value={form.react_example}
                  onChange={(e) => setForm((prev) => ({ ...prev, react_example: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Usage Notes</label>
                <textarea
                  className="form-textarea"
                  value={form.usage_notes}
                  onChange={(e) => setForm((prev) => ({ ...prev, usage_notes: e.target.value }))}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={editingPattern ? handleUpdate : handleCreate}>
                {editingPattern ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
      {viewingPattern && (
        <div className="modal-overlay" onClick={() => setViewingPattern(null)}>
          <div className="modal" style={{ maxWidth: '800px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">{viewingPattern.name}</h2>
              <div className="actions">
                <button className="btn btn-secondary" onClick={() => { openEditModal(viewingPattern); setViewingPattern(null); }}>
                  Edit
                </button>
                <button className="btn btn-icon" onClick={() => setViewingPattern(null)}>×</button>
              </div>
            </div>
            <div className="modal-body">
              <div className="detail-item">
                <div className="detail-label">Category</div>
                <span className={`pill pill-${viewingPattern.category}`}>{viewingPattern.category}</span>
              </div>
              {viewingPattern.description && (
                <div className="detail-item">
                  <div className="detail-label">Description</div>
                  <div className="detail-value">{viewingPattern.description}</div>
                </div>
              )}
              <div className="detail-section">
                <div className="detail-section-title">Vue Example</div>
                <pre className="code-block"><code>{viewingPattern.vue_example}</code></pre>
              </div>
              <div className="detail-section">
                <div className="detail-section-title">React Example</div>
                <pre className="code-block"><code>{viewingPattern.react_example}</code></pre>
              </div>
              {viewingPattern.usage_notes && (
                <div className="detail-section">
                  <div className="detail-section-title">Usage Notes</div>
                  <div className="detail-value">{viewingPattern.usage_notes}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}