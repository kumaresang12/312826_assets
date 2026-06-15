import { useState } from 'react';
import { archive_old_tasks } from '../api-client';
import type { ArchiveTasksResponse } from '../types';
export default function ArchiveTasksPage() {
  const [result, setResult] = useState<ArchiveTasksResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleArchive = async () => {
    if (!window.confirm('Are you sure you want to archive old tasks?')) return;
    setLoading(true);
    try {
      const res = await archive_old_tasks();
      setResult(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="page">
      <h1>Archive Old Tasks</h1>
      {error && <div className="error">{error}</div>}
      <button onClick={handleArchive} disabled={loading}>
        {loading ? 'Archiving...' : 'Archive Old Tasks'}
      </button>
      {result && (
        <div className="result">
          <p>Archived: {result.archived_count} tasks</p>
        </div>
      )}
    </div>
  );
}