import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_task_watchers, add_task_watcher, remove_task_watcher, list_users } from '../api-client';
import type { TaskWatcherResponse, UserResponse } from '../types';
export default function WatchersPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [watchers, setWatchers] = useState<TaskWatcherResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const [watchersData, usersData] = await Promise.all([
        list_task_watchers(taskId),
        list_users({ page_size: 100 })
      ]);
      setWatchers(watchersData.items);
      setUsers(usersData.items);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [taskId]);
  const handleAdd = async () => {
    if (!taskId || !selectedUser) return;
    try {
      await add_task_watcher(taskId, { user_id: selectedUser });
      setShowModal(false);
      setSelectedUser('');
      setToast('Watcher added');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemove = async (watcherId: string) => {
    if (!taskId) return;
    if (!window.confirm('Remove this watcher?')) return;
    try {
      await remove_task_watcher(taskId, watcherId);
      setToast('Watcher removed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const availableUsers = users.filter(u => !watchers.some(w => w.user_id === u.id));
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Watchers</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/tasks/${taskId}`)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Watcher</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {watchers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👁️</div>
              <div className="empty-title">No watchers</div>
            </div>
          ) : (
            <div className="user-list">
              {watchers.map(w => (
                <div key={w.id} className="user-item">
                  <div className="user-info">
                    <div className="avatar">{w.user_name.charAt(0)}</div>
                    <div>
                      <div className="user-name">{w.user_name}</div>
                      <div className="user-email">{w.user_email}</div>
                    </div>
                  </div>
                  <button className="action-btn danger" onClick={() => handleRemove(w.id)}>✕</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Add Watcher</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Select User</label>
                <select className="input form-input" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
                  <option value="">Choose...</option>
                  {availableUsers.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd} disabled={!selectedUser}>Add</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}