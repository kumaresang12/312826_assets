import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_dashboard_stats } from '../api-client';
import type { DashboardStats, PostResponse } from '../types';
const MOCK_AUTHOR_ID = '00000000-0000-0000-0000-000000000001';
export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_dashboard_stats(MOCK_AUTHOR_ID);
        setStats(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString() : '-';
  const getStatusPill = (status: string) => {
    const cls = status === 'published' ? 'pill-green' : status === 'draft' ? 'pill-gray' : 'pill-amber';
    return <span className={`pill ${cls}`}>{status}</span>;
  };
  if (loading) return <div className="loading"><div className="spinner"></div>Loading dashboard...</div>;
  if (error) return <div className="card" style={{ color: 'var(--danger)' }}>Error: {error}</div>;
  if (!stats) return null;
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Author Dashboard</h1>
        <button className="btn btn-primary" onClick={() => navigate('/dashboard/posts/new')}>+ New Post</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card" onClick={() => navigate('/dashboard/posts')}>
          <div className="stat-label">Total Posts</div>
          <div className="stat-value">{stats.total_posts}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/dashboard/posts?status=published')}>
          <div className="stat-label">Published</div>
          <div className="stat-value">{stats.published_posts}</div>
        </div>
        <div className="stat-card" onClick={() => navigate('/dashboard/posts?status=draft')}>
          <div className="stat-label">Drafts</div>
          <div className="stat-value">{stats.draft_posts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Views</div>
          <div className="stat-value">{stats.total_views.toLocaleString()}</div>
        </div>
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Recent Posts</h2>
        {stats.recent_posts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <div className="empty-state-text">No posts yet. Create your first post!</div>
            <button className="btn btn-primary" onClick={() => navigate('/dashboard/posts/new')}>Create Post</button>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Views</th>
                  <th>Published</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_posts.map((post: PostResponse) => (
                  <tr key={post.id} onClick={() => navigate(`/dashboard/posts/${post.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{post.title}</td>
                    <td>{getStatusPill(post.status)}</td>
                    <td>{post.view_count}</td>
                    <td>{formatDate(post.published_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}