import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TaskResponse, TaskRequest, CategoryResponse, PRIORITY_OPTIONS } from '../types';
import { get_task, update_task, toggle_task_completion, get_categories } from '../api-client';

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<TaskResponse | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm] = useState<TaskRequest>({
    title: '',
    description: '',
    priority: 'MEDIUM',
    due_date: '',
    category_id: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [toggleLoading, setToggleLoading] = useState(false);

  useEffect(() => {
    if (id) {
      loadTask();
      loadCategories();
    }
  }, [id]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const loadTask = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      const data = await get_task(id);
      setTask(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data);
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  };

  const handleEdit = () => {
    if (!task) return;
    
    setForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      due_date: task.due_date || '',
      category_id: task.category_id || '',
    });
    setShowEditModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !form.title.trim()) return;

    try {
      setSubmitting(true);
      const taskData = {
        ...form,
        description: form.description || undefined,
        due_date: form.due_date || undefined,
        category_id: form.category_id || undefined,
      };

      await update_task(task.id, taskData);
      setToast('Task updated successfully');
      setShowEditModal(false);
      loadTask();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleComplete = async () => {
    if (!task) return;

    try {
      setToggleLoading(true);
      await toggle_task_completion(task.id);
      setToast(task.completed ? 'Task marked as pending' : 'Task marked as completed');
      loadTask();
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setToggleLoading(false);
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  if (loading) {
    return <div className="loading">Loading task...</div>;
  }

  if (error || !task) {
    return (
      <div>
        <div className="error">{error || 'Task not found'}</div>
        <button className="btn btn-secondary" onClick={handleBack}>
          Back
        </button>
      </div>
    );
  }

  const category = categories.find(c => c.id === task.category_id);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Task Details</h1>
      </div>

      <div className="card">
        <div className="detail-grid">
          <div className="detail-field">
            <div className="detail-label">Title</div>
            <div className="detail-value">{task.title}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Status</div>
            <div className="detail-value">
              <span className={`status-badge status-${task.completed ? 'completed' : 'pending'}`}>
                {task.completed ? 'Completed' : 'Pending'}
              </span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Priority</div>
            <div className="detail-value">
              <span className={`priority-pill priority-${task.priority.toLowerCase()}`}>
                {task.priority}
              </span>
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Category</div>
            <div className="detail-value">
              {task.category_name ? (
                <span
                  className="category-badge"
                  style={{ backgroundColor: category?.color || '#6B7280' }}
                >
                  {task.category_name}
                </span>
              ) : (
                'No Category'
              )}
            </div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Due Date</div>
            <div className="detail-value">{task.due_date || 'Not set'}</div>
          </div>
          <div className="detail-field">
            <div className="detail-label">Created</div>
            <div className="detail-value">{new Date(task.created_at).toLocaleDateString()}</div>
          </div>
          {task.description && (
            <div className="detail-field" style={{ gridColumn: '1 / -1' }}>
              <div className="detail-label">Description</div>
              <div className="detail-value">{task.description}</div>
            </div>
          )}
        </div>

        <div className="detail-actions">
          <button className="btn btn-secondary" onClick={handleBack}>
            Back
          </button>
          <button className="btn btn-primary" onClick={handleEdit}>
            Edit Task
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleToggleComplete}
            disabled={toggleLoading}
          >
            {toggleLoading
              ? 'Processing...'
              : task.completed
              ? 'Mark as Pending'
              : 'Mark as Complete'
            }
          </button>
        </div>
      </div>

      {showEditModal && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Edit Task</h2>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label required">Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-select"
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  >
                    <option value="">No Category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select
                    className="form-select"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as any })}
                  >
                    {PRIORITY_OPTIONS.map(priority => (
                      <option key={priority} value={priority}>{priority}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Due Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'success' : 'error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}