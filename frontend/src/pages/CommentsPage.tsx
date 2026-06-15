import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_task_comments, create_task_comment, update_task_comment, delete_task_comment } from '../api-client';
import type { TaskCommentResponse } from '../types';
const CURRENT_USER_ID = 'demo-user-id';
export default function CommentsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [comments, setComments] = useState<TaskCommentResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const loadComments = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const data = await list_task_comments(taskId);
      setComments(data.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadComments(); }, [taskId]);
  const handleAdd = async () => {
    if (!taskId || !content.trim()) return;
    try {
      await create_task_comment(taskId, { content, author_id: CURRENT_USER_ID });
      setContent('');
      setToast('Comment added');
      loadComments();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleUpdate = async (commentId: string) => {
    if (!taskId || !editContent.trim()) return;
    try {
      await update_task_comment(taskId, commentId, { content: editContent });
      setEditingId(null);
      setEditContent('');
      setToast('Comment updated');
      loadComments();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleDelete = async (commentId: string) => {
    if (!taskId) return;
    if (!window.confirm('Delete this comment?')) return;
    try {
      await delete_task_comment(taskId, commentId);
      setToast('Comment deleted');
      loadComments();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Comments</h1>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(`/tasks/${taskId}`)}>← Back</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="comment-form" style={{ marginBottom: '24px', paddingBottom: '24px', borderBottom: '1px solid var(--border-color)' }}>
            <textarea className="input form-input" placeholder="Add a comment..." value={content} onChange={(e) => setContent(e.target.value)} />
            <button className="btn btn-primary" onClick={handleAdd} disabled={!content.trim()}>Add Comment</button>
          </div>
          {comments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">💬</div>
              <div className="empty-title">No comments yet</div>
            </div>
          ) : (
            <div className="comment-list">
              {comments.map(c => (
                <div key={c.id} className="comment-item">
                  <div className="avatar">{c.author_name.charAt(0)}</div>
                  <div className="comment-content">
                    <div className="comment-header">
                      <span className="comment-author">{c.author_name}</span>
                      <span className="comment-time">{new Date(c.created_at).toLocaleString()}</span>
                      {c.is_edited && <span className="comment-edited">(edited)</span>}
                    </div>
                    {editingId === c.id ? (
                      <div>
                        <textarea className="input form-input" value={editContent} onChange={(e) => setEditContent(e.target.value)} />
                        <div className="comment-actions">
                          <button className="btn btn-sm btn-primary" onClick={() => handleUpdate(c.id)}>Save</button>
                          <button className="btn btn-sm btn-secondary" onClick={() => setEditingId(null)}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="comment-text">{c.content}</p>
                        <div className="comment-actions">
                          <button className="action-btn" onClick={() => { setEditingId(c.id); setEditContent(c.content); }}>✏️</button>
                          <button className="action-btn danger" onClick={() => handleDelete(c.id)}>🗑️</button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}