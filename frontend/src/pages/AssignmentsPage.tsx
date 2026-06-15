import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_task_assignments, create_task_assignment, delete_task_assignment, list_users } from '../api-client';
import type { TaskAssignmentResponse, UserResponse } from '../types';
export default function AssignmentsPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState<TaskAssignmentResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const [assignmentsData, usersData] = await Promise.all([
        list_task_assignments(taskId),
        list_users({ page_size: 100 })
      ]);
      setAssignments(assignmentsData.items);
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
      await create_task_assignment(taskId, { user_id: selectedUser });
      setShowModal(false);
      setSelectedUser('');
      setToast('Assignment added');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemove = async (assignmentId: string) => {
    if (!taskId) return;
    if (!window.confirm('Remove this assignment?')) return;
    try {
      await delete_task_assignment(taskId, assignmentId);
      setToast('Assignment removed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const availableUsers = users.filter(u => !assignments.some(a => a.user_id === u.id));
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Assignments</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/tasks/${taskId}`)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Assignee</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {assignments.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">👤</div>
              <div className="empty-title">No assignments</div>
            </div>
          ) : (
            <div className="user-list">
              {assignments.map(a => (
                <div key={a.id} className="user-item">
                  <div className="user-info">
                    <div className="avatar">{a.user_name.charAt(0)}</div>
                    <div>
                      <div className="user-name">{a.user_name}</div>
                      <div className="user-email">{a.user_email}</div>
                    </div>
                  </div>
                  <button className="action-btn danger" onClick={() => handleRemove(a.id)}>✕</button>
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
              <h2 className="modal-title">Add Assignee</h2>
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