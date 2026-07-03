import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { list_posts, create_post, update_post, delete_post, get_post, list_tags } from '../api-client';
import { POST_STATUS_OPTIONS, POST_VISIBILITY_OPTIONS } from '../types';
import type { PostResponse, PostCreate, PostUpdate, PostListParams, TagResponse, PostStatus, PostVisibility } from '../types';
import DataTable, { Column } from '../components/DataTable';
const MOCK_AUTHOR_ID = '00000000-0000-0000-0000-000000000001';
interface PostsPageProps {
  isNew?: boolean;
}
export default function PostsPage({ isNew }: PostsPageProps) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [posts, setPosts] = useState<PostResponse[]>([]);
  const [tags, setTags] = useState<TagResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PostListParams>({ author_id: MOCK_AUTHOR_ID });
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [editorMode, setEditorMode] = useState(false);
  const [editingPost, setEditingPost] = useState<PostResponse | null>(null);
  const [form, setForm] = useState<PostCreate>({
    title: '',
    slug: '',
    content_mdx: '',
    author_id: MOCK_AUTHOR_ID,
    status: 'draft',
    visibility: 'public',
    excerpt: '',
    featured_image_url: '',
    tag_ids: [],
    meta_title: '',
    meta_description: '',
  });
  const [saving, setSaving] = useState(false);
  const [searchDebounce, setSearchDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);
  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await list_posts({ ...filters, page, page_size: 10 });
      setPosts(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);
  const loadTags = async () => {
    try {
      const res = await list_tags({ page_size: 100 });
      setTags(res.items);
    } catch { /* ignore */ }
  };
  useEffect(() => {
    loadTags();
  }, []);
  useEffect(() => {
    if (isNew) {
      setEditorMode(true);
      setEditingPost(null);
      setForm({
        title: '',
        slug: '',
        content_mdx: '',
        author_id: MOCK_AUTHOR_ID,
        status: 'draft',
        visibility: 'public',
        excerpt: '',
        featured_image_url: '',
        tag_ids: [],
        meta_title: '',
        meta_description: '',
      });
    } else if (id) {
      setEditorMode(true);
      const loadPost = async () => {
        setLoading(true);
        try {
          const post = await get_post(id);
          setEditingPost(post);
          setForm({
            title: post.title,
            slug: post.slug,
            content_mdx: post.content_mdx,
            author_id: post.author_id,
            status: post.status,
            visibility: post.visibility,
            excerpt: post.excerpt || '',
            featured_image_url: post.featured_image_url || '',
            tag_ids: post.tags.map(t => t.id),
            meta_title: post.meta_title || '',
            meta_description: post.meta_description || '',
          });
        } catch (e) {
          setToast((e as Error).message);
        } finally {
          setLoading(false);
        }
      };
      loadPost();
    } else {
      setEditorMode(false);
      loadPosts();
    }
  }, [isNew, id, loadPosts]);
  const handleSearch = (val: string) => {
    if (searchDebounce) clearTimeout(searchDebounce);
    const t = setTimeout(() => {
      setFilters(f => ({ ...f, search: val || undefined }));
      setPage(1);
    }, 300);
    setSearchDebounce(t);
  };
  const handleDelete = async (postId: string) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await delete_post(postId);
      setToast('Post deleted');
      loadPosts();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const generateSlug = (title: string) => {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  };
  const handleTitleBlur = () => {
    if (!form.slug && form.title) {
      setForm(f => ({ ...f, slug: generateSlug(f.title) }));
    }
  };
  const handleSave = async (status: PostStatus) => {
    setSaving(true);
    try {
      const data: PostCreate | PostUpdate = { ...form, status };
      if (editingPost) {
        await update_post(editingPost.id, data as PostUpdate);
        setToast('Post updated');
      } else {
        await create_post(data as PostCreate);
        setToast('Post created');
      }
      navigate('/dashboard/posts');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };
  const handleTagToggle = (tagId: string) => {
    setForm(f => ({
      ...f,
      tag_ids: f.tag_ids?.includes(tagId)
        ? f.tag_ids.filter(id => id !== tagId)
        : [...(f.tag_ids || []), tagId],
    }));
  };
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : '-';
  const getStatusPill = (status: string) => {
    const cls = status === 'published' ? 'pill-green' : status === 'draft' ? 'pill-gray' : 'pill-amber';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  const getVisibilityPill = (v: string) => {
    const cls = v === 'public' ? 'pill-blue' : 'pill-purple';
    return <span className={`pill ${cls}`}>{v}</span>;
  };
  const columns: Column<PostResponse>[] = [
    { key: 'title', header: 'Title' },
    { key: 'status', header: 'Status', render: (v) => getStatusPill(v as string) },
    { key: 'visibility', header: 'Visibility', render: (v) => getVisibilityPill(v as string) },
    { key: 'view_count', header: 'Views' },
    { key: 'published_at', header: 'Published', render: (v) => formatDate(v as string | null) },
    { key: 'updated_at', header: 'Updated', render: (v) => formatDate(v as string) },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell" onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon btn-sm" onClick={() => navigate(`/dashboard/posts/${row.id}`)}>✏️</button>
          <button className="btn btn-icon btn-sm" onClick={() => handleDelete(row.id)}>🗑️</button>
        </div>
      ),
    },
  ];
  if (toast) setTimeout(() => setToast(null), 3000);
  if (editorMode) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">{editingPost ? 'Edit Post' : 'New Post'}</h1>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="btn btn-secondary" onClick={() => navigate('/dashboard/posts')} disabled={saving}>Cancel</button>
            <button className="btn btn-secondary" onClick={() => handleSave('draft')} disabled={saving}>{saving ? 'Saving...' : 'Save Draft'}</button>
            <button className="btn btn-primary" onClick={() => handleSave('published')} disabled={saving}>{saving ? 'Publishing...' : 'Publish'}</button>
          </div>
        </div>
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading...</div>
        ) : (
          <div className="card">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Title <span className="required">*</span></label>
                <input className="form-input" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} onBlur={handleTitleBlur} placeholder="Post title" />
              </div>
              <div className="form-group">
                <label className="form-label">Slug <span className="required">*</span></label>
                <input className="form-input" value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="url-friendly-slug" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Excerpt</label>
              <input className="form-input" value={form.excerpt || ''} onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))} placeholder="Brief summary" />
            </div>
            <div className="form-group">
              <label className="form-label">Content (MDX) <span className="required">*</span></label>
              <textarea className="form-textarea" style={{ minHeight: '300px', fontFamily: 'monospace' }} value={form.content_mdx} onChange={e => setForm(f => ({ ...f, content_mdx: e.target.value }))} placeholder="Write your MDX content here..." />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as PostStatus }))}>
                  {POST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Visibility</label>
                <select className="form-select" value={form.visibility} onChange={e => setForm(f => ({ ...f, visibility: e.target.value as PostVisibility }))}>
                  {POST_VISIBILITY_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Featured Image URL</label>
                <input className="form-input" value={form.featured_image_url || ''} onChange={e => setForm(f => ({ ...f, featured_image_url: e.target.value }))} placeholder="https://..." />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Tags</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {tags.map(tag => (
                  <label key={tag.id} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={form.tag_ids?.includes(tag.id) || false} onChange={() => handleTagToggle(tag.id)} />
                    {tag.name}
                  </label>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label">Meta Title</label>
                <input className="form-input" value={form.meta_title || ''} onChange={e => setForm(f => ({ ...f, meta_title: e.target.value }))} placeholder="SEO title" />
              </div>
              <div className="form-group">
                <label className="form-label">Meta Description</label>
                <input className="form-input" value={form.meta_description || ''} onChange={e => setForm(f => ({ ...f, meta_description: e.target.value }))} placeholder="SEO description" />
              </div>
            </div>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Posts</h1>
        <button className="btn btn-primary" onClick={() => navigate('/dashboard/posts/new')}>+ New Post</button>
      </div>
      <div className="filters-bar">
        <input className="search-input" placeholder="Search posts..." onChange={e => handleSearch(e.target.value)} />
        <select className="filter-select" value={filters.status || ''} onChange={e => { setFilters(f => ({ ...f, status: e.target.value as PostStatus || undefined })); setPage(1); }}>
          <option value="">All Status</option>
          {POST_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="filter-select" value={filters.visibility || ''} onChange={e => { setFilters(f => ({ ...f, visibility: e.target.value as PostVisibility || undefined })); setPage(1); }}>
          <option value="">All Visibility</option>
          {POST_VISIBILITY_OPTIONS.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
      </div>
      <div className="card">
        {loading ? (
          <div className="loading"><div className="spinner"></div>Loading posts...</div>
        ) : (
          <>
            <DataTable<PostResponse> data={posts} columns={columns} onRowClick={(row) => navigate(`/dashboard/posts/${row.id}`)} />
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
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}