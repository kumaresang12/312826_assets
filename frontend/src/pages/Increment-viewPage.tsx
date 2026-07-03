import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_post_by_slug, increment_post_view } from '../api-client';
import type { PostResponse } from '../types';
export default function IncrementViewPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<PostResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!slug) return;
    const load = async () => {
      try {
        const data = await get_post_by_slug(slug);
        setPost(data);
        await increment_post_view(data.id);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug]);
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
  if (loading) return <div className="loading"><div className="spinner"></div>Loading post...</div>;
  if (error) return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>😢</div>
      <h2>Post not found</h2>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>{error}</p>
      <button className="btn btn-primary" onClick={() => navigate('/')}>Back to Blog</button>
    </div>
  );
  if (!post) return null;
  return (
    <div className="post-detail">
      <button className="btn btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '1.5rem' }}>← Back</button>
      <div className="post-detail-header">
        <h1 className="post-detail-title">{post.title}</h1>
        <div className="post-detail-meta">
          <span>By {post.author?.name || 'Unknown'}</span>
          <span>{formatDate(post.published_at)}</span>
          <span>👁️ {post.view_count} views</span>
        </div>
        {post.tags.length > 0 && (
          <div className="post-card-tags" style={{ marginTop: '1rem' }}>
            {post.tags.map(tag => (
              <span key={tag.id} className="tag-chip">{tag.name}</span>
            ))}
          </div>
        )}
      </div>
      {post.featured_image_url && (
        <img src={post.featured_image_url} alt={post.title} style={{ width: '100%', borderRadius: 'var(--radius-lg)', marginBottom: '2rem' }} />
      )}
      <div className="card post-detail-content">
        <pre style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', fontFamily: 'inherit', background: 'none', padding: 0 }}>
          {post.content_mdx}
        </pre>
      </div>
    </div>
  );
}