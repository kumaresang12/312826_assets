import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { get_task_history } from '../api-client';
import type { TaskHistoryEntry } from '../types';
export default function HistoryPage() {
  const { id } = useParams<{ id: string }>();
  const [history, setHistory] = useState<TaskHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await get_task_history(id, page, 20);
        setHistory(res.items);
        setTotalPages(res.total_pages);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    };
    load();
  }, [id, page]);
  const formatDate = (d: string) => new Date(d).toLocaleString();
  if (loading) return <div className="loading">Loading history...</div>;
  return (
    <div>
      <h1 className="page-title">Task History</h1>
      <div className="card">
        {history.length === 0 ? (
          <div className="empty-state">No history found</div>
        ) : (
          <>
            <div className="history-list">
              {history.map(h => (
                <div key={h.id} className="history-item">
                  <div className="history-time">{formatDate(h.created_at)}</div>
                  <div className="history-content">
                    <div className="history-action">{h.action.replace('_', ' ')}</div>
                    {h.field_name && (
                      <div className="history-change">
                        {h.field_name}: {h.old_value || '(none)'} → {h.new_value || '(none)'}
                      </div>
                    )}
                    {h.comment && <div className="history-change">"{h.comment}"</div>}
                    {h.changed_by_name && <div className="history-change">by {h.changed_by_name}</div>}
                  </div>
                </div>
              ))}
            </div>
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span className="pagination-info">Page {page} of {totalPages}</span>
              <button className="pagination-btn" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}