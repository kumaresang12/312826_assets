import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bulk_update_tasks } from '../api-client';
import type { TaskBulkUpdateRequest } from '../types';
import { TASK_STATUS_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';
export default function BulkPage() {
  const navigate = useNavigate();
  const [taskIds, setTaskIds] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const handleSubmit = async () => {
    const ids = taskIds.split(',').map(id => id.trim()).filter(Boolean);
    if (ids.length === 0) {
      setToast('Enter at least one task ID');
      return;
    }
    setLoading(true);
    try {
      const data: TaskBulkUpdateRequest = {
        task_ids: ids,
        status: status ? status as TaskBulkUpdateRequest['status'] : undefined,
        priority: priority ? priority as TaskBulkUpdateRequest['priority'] : undefined
      };
      const result = await bulk_update_tasks(data);
      setToast(`Updated ${result.updated_count} tasks`);
      setTaskIds('');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Update Tasks</h1>
          <p className="page-subtitle">Update multiple tasks at once</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate('/tasks')}>← Back to Tasks</button>
      </div>
      <div className="card">
        <div className="card-body">
          <div className="form-group">
            <label className="form-label required">Task IDs (comma separated)</label>
            <textarea className="input form-input" value={taskIds} onChange={(e) => setTaskIds(e.target.value)} placeholder="task-id-1, task-id-2, task-id-3" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Update Status To</label>
              <select className="input form-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">No change</option>
                {TASK_STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Update Priority To</label>
              <select className="input form-input" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="">No change</option>
                {TASK_PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Updating...' : 'Update Tasks'}
          </button>
        </div>
      </div>
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}