import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { list_task_dependencies, create_task_dependency, delete_task_dependency, list_tasks } from '../api-client';
import type { TaskDependencyResponse, TaskResponse } from '../types';
import { DEPENDENCY_TYPE_OPTIONS } from '../types';
export default function DependenciesPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [dependencies, setDependencies] = useState<TaskDependencyResponse[]>([]);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState('');
  const [depType, setDepType] = useState<'blocks' | 'related'>('blocks');
  const [toast, setToast] = useState<string | null>(null);
  const loadData = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const [depsData, tasksData] = await Promise.all([
        list_task_dependencies(taskId),
        list_tasks({ page_size: 100 })
      ]);
      setDependencies(depsData.items);
      setTasks(tasksData.items.filter(t => t.id !== taskId));
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadData(); }, [taskId]);
  const handleAdd = async () => {
    if (!taskId || !selectedTask) return;
    try {
      await create_task_dependency(taskId, { depends_on_task_id: selectedTask, dependency_type: depType });
      setShowModal(false);
      setSelectedTask('');
      setToast('Dependency added');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const handleRemove = async (depId: string) => {
    if (!taskId) return;
    if (!window.confirm('Remove this dependency?')) return;
    try {
      await delete_task_dependency(taskId, depId);
      setToast('Dependency removed');
      loadData();
    } catch (e) {
      setToast((e as Error).message);
    }
  };
  const availableTasks = tasks.filter(t => !dependencies.some(d => d.depends_on_task_id === t.id));
  if (loading) return <div className="loading-spinner"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Dependencies</h1>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn btn-secondary" onClick={() => navigate(`/tasks/${taskId}`)}>← Back</button>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Add Dependency</button>
        </div>
      </div>
      <div className="card">
        <div className="card-body">
          {dependencies.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔗</div>
              <div className="empty-title">No dependencies</div>
            </div>
          ) : (
            <div className="dependency-list">
              {dependencies.map(d => (
                <div key={d.id} className="dependency-item">
                  <div className="dependency-info">
                    <span className="dependency-type">{d.dependency_type}</span>
                    <span onClick={() => navigate(`/tasks/${d.depends_on_task_id}`)} style={{ cursor: 'pointer', color: 'var(--accent-blue)' }}>
                      {d.depends_on_task_title}
                    </span>
                    <span className={`pill pill-${d.depends_on_task_status}`}>{d.depends_on_task_status}</span>
                  </div>
                  <button className="action-btn danger" onClick={() => handleRemove(d.id)}>✕</button>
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
              <h2 className="modal-title">Add Dependency</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Depends On Task</label>
                <select className="input form-input" value={selectedTask} onChange={(e) => setSelectedTask(e.target.value)}>
                  <option value="">Choose...</option>
                  {availableTasks.map(t => <option key={t.id} value={t.id}>{t.task_number} - {t.title}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="input form-input" value={depType} onChange={(e) => setDepType(e.target.value as 'blocks' | 'related')}>
                  {DEPENDENCY_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd} disabled={!selectedTask}>Add</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" onClick={() => setToast(null)}>{toast}</div>}
    </div>
  );
}