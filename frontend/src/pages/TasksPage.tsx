import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_tasks, create_task, update_task } from '../api-client';
import type { TaskResponse, TaskRequest, TaskListParams, AssigneeType, TaskStatus, Priority } from '../types';
import { ASSIGNEE_TYPE_OPTIONS, TASK_STATUS_OPTIONS, PRIORITY_OPTIONS } from '../types';

export default function TasksPage() {
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TaskListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<TaskRequest>({
    employee_id: '',
    title: '',
    description: '',
    assignee_type: 'HR',
    priority: 'MEDIUM',
    due_date: null,
    depends_on_task_id: null
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadTasks = async (params: TaskListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_tasks(params);
      setTasks(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof TaskListParams, value: string | string[] | boolean) => {
    setFilters(prev => ({ ...prev, [key]: value || undefined }));
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_task(createForm);
      setShowCreateModal(false);
      setCreateForm({
        employee_id: '',
        title: '',
        description: '',
        assignee_type: 'HR',
        priority: 'MEDIUM',
        due_date: null,
        depends_on_task_id: null
      });
      setToast('Task created successfully');
      loadTasks(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const getStatusClass = (status: TaskStatus) => {
    switch (status) {
      case 'NOT_STARTED': return 'status-pending';
      case 'IN_PROGRESS': return 'status-in-progress';
      case 'COMPLETED': return 'status-completed';
      case 'OVERDUE': return 'status-overdue';
      default: return 'status-pending';
    }
  };

  const getPriorityClass = (priority: Priority) => {
    switch (priority) {
      case 'HIGH': return 'priority-high';
      case 'MEDIUM': return 'priority-medium';
      case 'LOW': return 'priority-low';
      default: return 'priority-medium';
    }
  };

  const columns: Column<TaskResponse>[] = [
    { key: 'employee_name', header: 'Employee' },
    { key: 'title', header: 'Title' },
    { key: 'assignee_type', header: 'Assignee' },
    { 
      key: 'priority', 
      header: 'Priority',
      render: (value) => (
        <span className={`status-pill ${getPriorityClass(value as Priority)}`}>
          {value as string}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`status-pill ${getStatusClass(value as TaskStatus)}`}>
          {value as string}
        </span>
      )
    },
    { 
      key: 'due_date', 
      header: 'Due Date',
      render: (value) => value ? new Date(value as string).toLocaleDateString() : 'No due date'
    },
    { 
      key: 'days_until_due', 
      header: 'Days Until Due',
      render: (value) => value !== null ? `${value} days` : 'N/A'
    },
    { 
      key: 'created_at', 
      header: 'Created',
      render: (value) => new Date(value as string).toLocaleDateString()
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1>Tasks</h1>
        <p>Manage onboarding tasks and assignments</p>
      </div>

      <div className="filters-section">
        <div className="filters-header">
          <h3>Filters</h3>
        </div>
        <div className="filters-grid">
          <div className="form-group">
            <label>Employee Search</label>
            <input
              type="text"
              className="form-control"
              placeholder="Search employee"
              onChange={(e) => handleFilterChange('employee_id', e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Assignee Type</label>
            <select
              multiple
              className="form-control"
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value) as AssigneeType[];
                handleFilterChange('assignee_type', values);
              }}
            >
              {ASSIGNEE_TYPE_OPTIONS.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Status</label>
            <select
              multiple
              className="form-control"
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value) as TaskStatus[];
                handleFilterChange('status', values);
              }}
            >
              {TASK_STATUS_OPTIONS.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Priority</label>
            <select
              className="form-control"
              value={filters.priority || ''}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
            >
              <option value="">All Priorities</option>
              {PRIORITY_OPTIONS.map(priority => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>
              <input
                type="checkbox"
                className="checkbox"
                checked={filters.overdue_only || false}
                onChange={(e) => handleFilterChange('overdue_only', e.target.checked)}
              />
              Overdue only
            </label>
          </div>
          <div className="form-group">
            <label></label>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + Create Task
            </button>
          </div>
        </div>
      </div>

      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        emptyMessage="No tasks found"
      />

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Task</h2>
              <button className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>Employee ID*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.employee_id}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, employee_id: e.target.value }))}
                      placeholder="Enter employee ID"
                    />
                  </div>
                  <div className="form-group">
                    <label>Title*</label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      value={createForm.title}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={createForm.description || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label>Assignee Type*</label>
                    <select
                      className="form-control"
                      required
                      value={createForm.assignee_type}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, assignee_type: e.target.value as AssigneeType }))}
                    >
                      {ASSIGNEE_TYPE_OPTIONS.map(type => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Priority*</label>
                    <select
                      className="form-control"
                      required
                      value={createForm.priority}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, priority: e.target.value as Priority }))}
                    >
                      {PRIORITY_OPTIONS.map(priority => (
                        <option key={priority} value={priority}>{priority}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Due Date</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={createForm.due_date || ''}
                      onChange={(e) => setCreateForm(prev => ({ ...prev, due_date: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast">
          {toast}
        </div>
      )}
    </div>
  );
}