import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_onboarding_tasks, create_onboarding_task, update_onboarding_task, delete_onboarding_task, complete_onboarding_task, get_employees } from '../api-client';
import DataTable, { type Column } from '../components/DataTable';
import type { OnboardingTaskResponse, OnboardingTaskRequest, TaskListParams, EmployeeResponse } from '../types';
import { TASK_STATUS_OPTIONS, TASK_CATEGORY_OPTIONS, TASK_PRIORITY_OPTIONS } from '../types';

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<OnboardingTaskResponse[]>([]);
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completingTask, setCompletingTask] = useState<OnboardingTaskResponse | null>(null);
  const [editingTask, setEditingTask] = useState<OnboardingTaskResponse | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    employee: true,
    status: true,
    category: false,
    assignee: false,
  });

  const [filters, setFilters] = useState<TaskListParams>({
    employee_id: '',
    status: [],
    category: [],
    assignee_id: '',
  });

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
    setLoading(true);
    try {
      const [tasksData, employeesData] = await Promise.all([
        get_onboarding_tasks(filters),
        get_employees()
      ]);
      setTasks(tasksData.tasks);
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
  }, [filters]);

  const handleFilterChange = (field: keyof TaskListParams, value: any) => {
    setFilters({ ...filters, [field]: value });
  };

  const toggleSection = (section: string) => {
    setOpenSections({ ...openSections, [section]: !openSections[section] });
  };

  const handleCreate = async () => {
    try {
      const newTask = await create_onboarding_task(form);
      setTasks([...tasks, newTask]);
      setShowModal(false);
      resetForm();
      setToast('Task created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (task: OnboardingTaskResponse) => {
    setEditingTask(task);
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
    setShowModal(true);
  };

  const handleUpdate = async () => {
    if (!editingTask) return;
    try {
      const updatedTask = await update_onboarding_task(editingTask.id, form);
      setTasks(tasks.map(t => t.id === editingTask.id ? updatedTask : t));
      setShowModal(false);
      setEditingTask(null);
      resetForm();
      setToast('Task updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await delete_onboarding_task(id);
      setTasks(tasks.filter(t => t.id !== id));
      setToast('Task deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleComplete = (task: OnboardingTaskResponse) => {
    setCompletingTask(task);
    setCompletionNotes('');
    setShowCompleteModal(true);
  };

  const submitComplete = async () => {
    if (!completingTask) return;
    try {
      const updatedTask = await complete_onboarding_task(completingTask.id, { completion_notes: completionNotes });
      setTasks(tasks.map(t => t.id === completingTask.id ? updatedTask : t));
      setShowCompleteModal(false);
      setCompletingTask(null);
      setCompletionNotes('');
      setToast('Task completed successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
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
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingTask(null);
    resetForm();
  };

  const columns: Column<OnboardingTaskResponse>[] = [
    { key: 'task_number', header: 'Task #' },
    { key: 'title', header: 'Title' },
    { key: 'employee_name', header: 'Employee' },
    { key: 'assignee_name', header: 'Assignee' },
    {
      key: 'category',
      header: 'Category',
      render: (value) => (
        <span className={`badge badge-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => (
        <span className={`badge badge-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <span className={`badge badge-${value}`}>{String(value)}</span>
      )
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'is_overdue',
      header: 'Overdue',
      render: (value) => value ? '⚠️' : ''
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions-cell">
          <button
            onClick={() => navigate(`/tasks/${row.id}`)}
            className="btn btn-sm btn-secondary"
          >
            Details
          </button>
          {row.status !== 'completed' && (
            <button
              onClick={() => handleComplete(row)}
              className="btn btn-sm btn-primary"
            >
              Complete
            </button>
          )}
          <button
            onClick={() => handleEdit(row)}
            className="icon-btn"
          >
            ✏️
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="icon-btn"
          >
            🗑️
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Onboarding Tasks</h1>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={loadData} className="btn btn-secondary">
            Refresh
          </button>
          <button onClick={() => setShowModal(true)} className="btn btn-primary">
            + Add Task
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filter-section">
          <div className="collapsible-header" onClick={() => toggleSection('employee')}>
            <span>Employee Filter</span>
            <span>{openSections.employee ? '▲' : '▼'}</span>
          </div>
          {openSections.employee && (
            <div className="collapsible-content">
              <div className="form-group">
                <label className="form-label">Employee</label>
                <select
                  className="form-select"
                  value={filters.employee_id || ''}
                  onChange={(e) => handleFilterChange('employee_id', e.target.value)}
                >
                  <option value="">All Employees</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="filter-section">
          <div className="collapsible-header" onClick={() => toggleSection('status')}>
            <span>Status Filter</span>
            <span>{openSections.status ? '▲' : '▼'}</span>
          </div>
          {openSections.status && (
            <div className="collapsible-content">
              <div className="checkbox-group">
                {TASK_STATUS_OPTIONS.map(status => (
                  <div key={status} className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={(filters.status || []).includes(status)}
                      onChange={(e) => {
                        const current = filters.status || [];
                        const updated = e.target.checked
                          ? [...current, status]
                          : current.filter(s => s !== status);
                        handleFilterChange('status', updated);
                      }}
                    />
                    <label>{status}</label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="filter-section">
          <div className="collapsible-header" onClick={() => toggleSection('category')}>
            <span>Category Filter</span>
            <span>{openSections.category ? '▲' : '▼'}</span>
          </div>
          {openSections.category && (
            <div className="collapsible-content">
              <div className="checkbox-group">
                {TASK_CATEGORY_OPTIONS.map(category => (
                  <div key={category} className="form-checkbox">
                    <input
                      type="checkbox"
                      checked={(filters.category || []).includes(category)}
                      onChange={(e) => {
                        const current = filters.category || [];
                        const updated = e.target.checked
                          ? [...current, category]
                          : current.filter(c => c !== category);
                        handleFilterChange('category', updated);
                      }}
                    />
                    <label>{category}</label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="filter-section">
          <div className="collapsible-header" onClick={() => toggleSection('assignee')}>
            <span>Assignee Filter</span>
            <span>{openSections.assignee ? '▲' : '▼'}</span>
          </div>
          {openSections.assignee && (
            <div className="collapsible-content">
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select
                  className="form-select"
                  value={filters.assignee_id || ''}
                  onChange={(e) => handleFilterChange('assignee_id', e.target.value)}
                >
                  <option value="">All Assignees</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="card-body">
            <p>Error: {error}</p>
          </div>
        </div>
      )}

      <DataTable
        data={tasks}
        columns={columns}
        loading={loading}
        emptyMessage="No tasks found."
      />

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingTask ? 'Edit Task' : 'Add Task'}
              </h3>
              <button onClick={closeModal} className="btn btn-secondary btn-sm">×</button>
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
              <button onClick={closeModal} className="btn btn-secondary">
                Cancel
              </button>
              <button 
                onClick={editingTask ? handleUpdate : handleCreate}
                className="btn btn-primary"
              >
                {editingTask ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCompleteModal && completingTask && (
        <div className="modal-overlay" onClick={() => setShowCompleteModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Complete Task</h3>
              <button onClick={() => setShowCompleteModal(false)} className="btn btn-secondary btn-sm">×</button>
            </div>
            <div className="modal-body">
              <p>Mark "{completingTask.title}" as completed?</p>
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