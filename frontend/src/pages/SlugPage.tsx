import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list_posts, list_tags } from '../api-client';
import type { PostResponse, PostListParams, TagResponse } from '../types';
export default function SlugPage() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [tags, setTags] = useState<TagResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PostListParams>({ status: 'published', visibility: 'public' });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const loadTags = async () => {
      try {
        const res = await list_tags({ page_size: 50 });
        setTags(res.items);
      } catch { /* ignore */ }
    };
    loadTags();
  }, []);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_posts({ ...filters, page, page_size: 12 });
        setPosts(res.items);
        setTotalPages(res.total_pages);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, [filters, page]);
  const handleSearch = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(t);
  };
  const handleTagFilter = (tag: string) => {
    setFilters(f => ({ ...f, tag: tag || undefined }));
    setPage(1);
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : '';
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Blog</h1>
      </div>
      <div className="filters-bar">
        <input className="search-input" placeholder="Search posts..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.tag || ''} onChange={e => handleTagFilter(e.target.value)}>
          <option value="">All Tags</option>
          {tags.map(t => <option key={t.id} value={t.slug}>{t.name}</option>)}
        </select>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div>Loading posts...</div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <div className="empty-state-text">No posts found</div>
        </div>
      ) : (
        <>
          <div className="blog-grid">
            {posts.map(post => (
              <div key={post.id} className="post-card" onClick={() => navigate(`/blog/${post.slug}`)}>
                <div className="post-card-image">
                  {post.featured_image_url ? (
                    <img src={post.featured_image_url} alt={post.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : '📄'}
                </div>
                <div className="post-card-content">
                  <h3 className="post-card-title">{post.title}</h3>
                  {post.excerpt && <p className="post-card-excerpt">{post.excerpt}</p>}
                  <div className="post-card-meta">
                    <span>{post.author?.name || 'Unknown'}</span>
                    <span>{formatDate(post.published_at)}</span>
                  </div>
                  {post.tags.length > 0 && (
                    <div className="post-card-tags">
                      {post.tags.slice(0, 3).map(tag => (
                        <span key={tag.id} className="tag-chip">{tag.name}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="pagination">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span>Page {page} of {totalPages}</span>
              <button className="page-btn" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}