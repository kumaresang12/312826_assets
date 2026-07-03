import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_onboarding_task, update_onboarding_task, complete_onboarding_task, get_employees } from '../api-client';
import type { OnboardingTaskResponse, OnboardingTaskRequest, EmployeeResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<OnboardingTaskResponse | null>(null);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');

  const [form, setForm] = useState<OnboardingTaskRequest>({
    title: '',
    description: '',
    employee_id: '',
    assignee_id: '',
    category: 'hr',
    priority: 'medium',
    due_date: '',
    estimated_hours: 0,
    status: 'pending',
    workflow_id: '',
  });

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [taskData, employeesData] = await Promise.all([
        get_onboarding_task(id),
        get_employees()
      ]);
      setTask(taskData);
      setEmployees(employeesData.employees);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleEdit = () => {
    if (!task) return;
    setForm({
      title: task.title,
      description: task.description,
      employee_id: task.employee_id,
      assignee_id: task.assignee_id,
      category: task.category,
      priority: task.priority,
      due_date: task.due_date,
      estimated_hours: task.estimated_hours,
      status: task.status,
      workflow_id: task.workflow_id,
    });
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (!task) return;
    try {
      const updatedTask = await update_onboarding_task(task.id, form);
      setTask(updatedTask);
      setShowEditModal(false);
      setToast('Task updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleComplete = () => {
    if (!task) return;
    setCompletionNotes(task.completion_notes || '');
    setShowCompleteModal(true);
  };

  const submitComplete = async () => {
    if (!task) return;
    try {
      const updatedTask = await complete_onboarding_task(task.id, { completion_notes: completionNotes });
      setTask(updatedTask);
      setShowCompleteModal(false);
      setToast('Task completed successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  if (loading) {
    return <div className="loading">Loading task details...</div>;
  }

  if (error) {
    return (
      <div className="card">
        <div className="card-body">
          <p>Error: {error}</p>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!task) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">{task.title}</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={() => navigate(-1)} className="btn btn-secondary">
            Back
          </button>
          {task.status !== 'completed' && (
            <button onClick={handleComplete} className="btn btn-primary">
              Complete
            </button>
          )}
          <button onClick={handleEdit} className="btn btn-primary">
            Edit
          </button>
        </div>
      </div>

      <div className="detail-section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Task Information</h3>
          </div>
          <div className="card-body">
            <div className="detail-grid">
              <div className="detail-field">
                <div className="detail-label">Task Number</div>
                <div className="detail-value">{task.task_number}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Employee</div>
                <div className="detail-value">{task.employee_name}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Assignee</div>
                <div className="detail-value">{task.assignee_name}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Category</div>
                <div className="detail-value">
                  <span className={`badge badge-${task.category}`}>
                    {task.category}
                  </span>
                </div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Priority</div>
                <div className="detail-value">
                  <span className={`badge badge-${task.priority}`}>
                    {task.priority}
                  </span>
                </div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Status</div>
                <div className="detail-value">
                  <span className={`badge badge-${task.status}`}>
                    {task.status}
                  </span>
                </div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Due Date</div>
                <div className="detail-value">{new Date(task.due_date).toLocaleDateString()}</div>
              </div>
              <div className="detail-field">
                <div className="detail-label">Estimated Hours</div>
                <div className="detail-value">{task.estimated_hours}</div>
              </div>
              {task.completion_date && (
                <div className="detail-field">
                  <div className="detail-label">Completion Date</div>
                  <div className="detail-value">{new Date(task.completion_date).toLocaleDateString()}</div>
                </div>
              )}
              <div className="detail-field">
                <div className="detail-label">Is Overdue</div>
                <div className="detail-value">{task.is_overdue ? '⚠️ Yes' : 'No'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-section">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Description</h3>
          </div>
          <div className="card-body">
            <p>{task.description}</p>
          </div>
        </div>
      </div>

      {task.completion_notes && (
        <div className="detail-section">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Completion Notes</h3>
            </div>
            <div className="card-body">
              <p>{task.completion_notes}</p>
            </div>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Task</h3>
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.title}
                    onChange={(e) => setForm({...form, title: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({...form, description: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Employee *</label>
                  <select
                    className="form-select"
                    value={form.employee_id}
                    onChange={(e) => setForm({...form, employee_id: e.target.value})}
                  >
                    <option value="">Select Employee</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Assignee</label>
                  <select
                    className="form-select"
                    value={form.assignee_id}
                    onChange={(e) => setForm({...form, assignee_id: e.target.value})}
                  >
                    <option value="">Select Assignee</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => setForm({...form, category: e.target.value as any})}
                  >
                    {TASK_CATEGORY_OPTIONS.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority *</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({...form, priority: e.target.value as any})}
                  >
                    {TASK_PRIORITY_OPTIONS.map(pri => (
                      <option key={pri} value={pri}>{pri}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-select"
                    value={form.status}
                    onChange={(e) => setForm({...form, status: e.target.value as any})}
                  >
                    {TASK_STATUS_OPTIONS.map(status => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.due_date}
                    onChange={(e) => setForm({...form, due_date: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Hours</label>
                  <input
                    type="number"
                    className="form-input"
                    value={form.estimated_hours}
                    onChange={(e) => setForm({...form, estimated_hours: Number(e.target.value)})}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowEditModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button onClick={handleUpdate} className="btn btn-primary">
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {showCompleteModal && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Complete Task</h3>
              <button onClick={() => setShowCompleteModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <div className="modal-body">
              <p>Mark "{task.title}" as completed?</p>
              <div className="form-group">
                <label className="form-label">Completion Notes</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Optional completion notes..."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowCompleteModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button onClick={submitComplete} className="btn btn-primary">
                Complete Task
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast toast-success">
          {toast}
          <button onClick={() => setToast(null)} style={{ marginLeft: '1rem' }}>×</button>
        </div>
      )}
    </div>
  );
}