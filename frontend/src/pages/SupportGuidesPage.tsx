import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { SupportGuideResponse, SupportGuideCreateRequest } from '../types';
import { get_support_guides, create_support_guide, delete_support_guide } from '../api-client';
import { DIFFICULTY_OPTIONS } from '../types';
import './SupportGuidesPage.css';

export default function SupportGuidesPage() {
  const navigate = useNavigate();
  const [guides, setGuides] = useState<SupportGuideResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [difficultyFilter, setDifficultyFilter] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [formData, setFormData] = useState<SupportGuideCreateRequest>({
    title: '',
    content: '',
    category: '',
    difficulty: 'beginner',
    estimated_time_minutes: undefined
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const fetchGuides = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = {
        page: currentPage,
        page_size: 10,
        sort_by: sortBy as 'title' | 'category' | 'created_at' | 'view_count' | 'difficulty',
        order: sortOrder
      };
      if (searchTerm) params.search = searchTerm;
      if (categoryFilter) params.category = categoryFilter;
      if (difficultyFilter) params.difficulty = difficultyFilter;
      const response = await get_support_guides(params);
      setGuides(response.items);
      setTotalPages(response.pagination.total_pages);
      const uniqueCategories = [...new Set(response.items.map(g => g.category))];
      setCategories(prev => [...new Set([...prev, ...uniqueCategories])]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGuides();
  }, [currentPage, searchTerm, categoryFilter, difficultyFilter, sortBy, sortOrder]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (type: 'category' | 'difficulty', value: string) => {
    if (type === 'category') {
      setCategoryFilter(value || null);
    } else {
      setDifficultyFilter(value || null);
    }
    setCurrentPage(1);
  };

  const handleCreateGuide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content || !formData.category) return;
    setIsSubmitting(true);
    try {
      await create_support_guide(formData);
      setToast('Guide created successfully');
      setShowCreateModal(false);
      setFormData({
        title: '',
        content: '',
        category: '',
        difficulty: 'beginner',
        estimated_time_minutes: undefined
      });
      fetchGuides();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteGuide = async (id: string) => {
    if (!window.confirm('Delete this guide?')) return;
    setDeletingId(id);
    try {
      await delete_support_guide(id);
      setToast('Guide deleted successfully');
      fetchGuides();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSort = (field: keyof SupportGuideResponse, order: 'asc' | 'desc') => {
    setSortBy(String(field));
    setSortOrder(order);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return '#10B981';
      case 'intermediate': return '#F59E0B';
      case 'advanced': return '#EF4444';
      default: return 'var(--color-primary)';
    }
  };

  const columns: Column<SupportGuideResponse>[] = [
    {
      key: 'title',
      header: 'Title',
      render: (value) => (
        <span className="guide-title-link">{String(value)}</span>
      )
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className="guide-badge guide-badge-category">{String(value)}</span>
      )
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      render: (value) => (
        <span 
          className="guide-badge" 
          style={{ backgroundColor: getDifficultyColor(String(value)), color: '#fff' }}
        >
          {String(value)}
        </span>
      )
    },
    {
      key: 'estimated_time_minutes',
      header: 'Time',
      render: (value) => value ? `${value} min` : '-'
    },
    {
      key: 'view_count',
      header: 'Views',
      render: (value) => Number(value).toLocaleString()
    }
  ];

  return (
    <Layout>
      <div className="guides-page">
        {toast && (
          <div className="toast-message">
            {toast}
            <button className="toast-close" onClick={() => setToast(null)}>×</button>
          </div>
        )}
        <div className="page-header">
          <div className="page-header-content">
            <h1 className="page-title">Support Guides</h1>
            <p className="page-subtitle">Browse and manage support documentation</p>
          </div>
          <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
            Add Guide
          </button>
        </div>
        <div className="filter-bar">
          <div className="search-input-wrapper">
            <input
              type="text"
              className="search-input"
              placeholder="Search guides..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <select
              className="filter-select"
              value={categoryFilter || ''}
              onChange={(e) => handleFilterChange('category', e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              className="filter-select"
              value={difficultyFilter || ''}
              onChange={(e) => handleFilterChange('difficulty', e.target.value)}
            >
              <option value="">All Difficulties</option>
              {DIFFICULTY_OPTIONS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="data-table-wrapper">
          {error && (
            <div className="error-banner" role="alert">
              {error}
            </div>
          )}
          {isLoading && (
            <div className="skeleton-container">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-row" />
              ))}
            </div>
          )}
          {!isLoading && guides.length === 0 && (
            <div className="empty-state">
              <p className="empty-state-title">No guides yet</p>
              <p className="empty-state-text">
                Try adjusting your filters or create your first guide to get started.
              </p>
            </div>
          )}
          {!isLoading && guides.length > 0 && (
            <>
              <DataTable<SupportGuideResponse>
                columns={[
                  ...columns,
                  {
                    key: 'id',
                    header: 'Actions',
                    render: (_, row) => (
                      <button
                        className="btn-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteGuide(row.id);
                        }}
                        disabled={deletingId === row.id}
                      >
                        {deletingId === row.id ? 'Deleting...' : 'Delete'}
                      </button>
                    )
                  }
                ]}
                data={guides}
                sortable={['title', 'category', 'view_count', 'difficulty']}
                onSort={handleSort}
                onRowClick={(row) => navigate(`/help/guides/${row.id}`)}
              />
            </>
          )}
        </div>
        {totalPages > 1 && (
          <div className="pagination-bar">
            <button
              className="pagination-btn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(p => p - 1)}
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {currentPage} of {totalPages}
            </span>
            <button
              className="pagination-btn"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(p => p + 1)}
            >
              Next
            </button>
          </div>
        )}
        {showCreateModal && (
          <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2 className="modal-title">Create Guide</h2>
                <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
              </div>
              <form onSubmit={handleCreateGuide} className="modal-form">
                <div className="form-field">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Content *</label>
                  <textarea
                    className="form-textarea"
                    value={formData.content}
                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                    rows={5}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Category *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-field">
                    <label className="form-label">Difficulty</label>
                    <select
                      className="form-select"
                      value={formData.difficulty}
                      onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as 'beginner' | 'intermediate' | 'advanced' })}
                    >
                      {DIFFICULTY_OPTIONS.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Estimated Time (min)</label>
                    <input
                      type="number"
                      className="form-input"
                      value={formData.estimated_time_minutes || ''}
                      onChange={(e) => setFormData({ ...formData, estimated_time_minutes: e.target.value ? Number(e.target.value) : undefined })}
                      min={1}
                    />
                  </div>
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-secondary" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating...' : 'Create Guide'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}