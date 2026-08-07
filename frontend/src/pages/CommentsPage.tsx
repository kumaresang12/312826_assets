import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { get_request_comments, create_comment } from '../api-client';
import type { Comment, CommentCreate } from '../types';
import { COMMENT_TYPE_OPTIONS } from '../types';

export default function CommentsPage() {
  const { id } = useParams<{ id: string }>();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<CommentCreate>({ content: '', author_id: '', type: 'public' });
  const [toast, setToast] = useState<string | null>(null);
  const loadComments = async () => {
    if (!id) return;
    try {
      const res = await get_request_comments(id);
      setComments(res.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadComments(); }, [id]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await create_comment(id, form);
      setForm({ content: '', author_id: form.author_id, type: 'public' });
      loadComments();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div>Loading comments...</div>;
  return (
    <div>
      <h1 className="page-title">Comments</h1>
      <div className="card">
        <div className="comment-list">
          {comments.map(c => (
            <div key={c.id} className="comment-item">
              <div className="comment-header">
                <span className="comment-author">{c.author_name}</span>
                <span className="comment-date">{new Date(c.created_at).toLocaleString()}</span>
              </div>
              <p className="comment-content">{c.content}</p>
              <span className={`badge ${c.type === 'internal' ? 'badge-orange' : 'badge-blue'} comment-badge`}>{c.type}</span>
            </div>
          ))}
        </div>
        <form onSubmit={handleSubmit} style={{ marginTop: 20 }}>
          <div className="form-group">
            <textarea className="form-textarea" placeholder="Add a comment..." value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} required />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <select className="form-select" value={form.type} onChange={e => setForm({ ...form, type: e.target.value as CommentCreate['type'] })} style={{ width: 'auto' }}>
              {COMMENT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <button type="submit" className="btn btn-primary">Post Comment</button>
          </div>
        </form>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}