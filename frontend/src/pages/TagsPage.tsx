import { useState, useEffect } from 'react';
import { list_tags } from '../api-client';
export default function TagsPage() {
  const [tags, setTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_tags();
        setTags(res.items);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Tags</h1>
      </div>
      <div className="card" style={{ padding: 24 }}>
        {loading ? (
          <div>
            {[...Array(3)].map((_, i) => <div key={i} className="skeleton" style={{ height: 32, width: 100, display: 'inline-block', marginRight: 8, marginBottom: 8 }} />)}
          </div>
        ) : tags.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🏷️</div>
            <div className="empty-title">No tags yet</div>
            <div className="empty-text">Tags will appear here when tasks are created with tags</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {tags.map(tag => (
              <span key={tag} className="tag" style={{ padding: '8px 16px', fontSize: 14 }}>{tag}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}