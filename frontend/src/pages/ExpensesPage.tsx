import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DataTable, { Column } from '../components/DataTable';
import type { ExpenseResponse, ExpenseListParams, ExpenseCreateRequest, ExpenseUpdateRequest, ProjectResponse } from '../types';
import { get_expenses, create_expense, update_expense, delete_expense, submit_expense, get_projects } from '../api-client';
import { STATUS_OPTIONS, CATEGORY_OPTIONS } from '../types';

export default function ExpensesPage() {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseResponse | null>(null);
  const [createForm, setCreateForm] = useState<ExpenseCreateRequest>({
    description: '',
    amount: 0,
    expense_date: new Date().toISOString().split('T')[0],
    category: 'travel',
  });
  const [editForm, setEditForm] = useState<ExpenseUpdateRequest | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);

  useEffect(() => {
    loadData();
    loadProjects();
  }, [filters]);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await get_expenses(filters);
      setExpenses(data.expenses);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const data = await get_projects();
      setProjects(data);
    } catch (e) {
      console.error('Failed to load projects:', e);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newExpense = await create_expense(createForm);
      setExpenses([newExpense, ...expenses]);
      setShowCreateModal(false);
      setCreateForm({
        description: '',
        amount: 0,
        expense_date: new Date().toISOString().split('T')[0],
        category: 'travel',
      });
      setToast('Expense created successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense || !editForm) return;
    try {
      const updated = await update_expense(editingExpense.id, editForm);
      setExpenses(expenses.map(exp => exp.id === updated.id ? updated : exp));
      setShowEditModal(false);
      setEditingExpense(null);
      setEditForm(null);
      setToast('Expense updated successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await delete_expense(id);
      setExpenses(expenses.filter(exp => exp.id !== id));
      setToast('Expense deleted successfully');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleSubmit = async (id: string) => {
    setSubmitting(id);
    try {
      const updated = await submit_expense(id);
      setExpenses(expenses.map(exp => exp.id === updated.id ? updated : exp));
      setToast('Expense submitted for approval');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(null);
    }
  };

  const openEditModal = (expense: ExpenseResponse) => {
    setEditingExpense(expense);
    setEditForm({
      description: expense.description,
      amount: expense.amount,
      expense_date: expense.expense_date,
      category: expense.category,
      merchant: expense.merchant,
      project_id: expense.project_id,
      notes: expense.notes,
    });
    setShowEditModal(true);
  };

  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  const getStatusPill = (status: string) => (
    <span className={`status-pill status-${status}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );

  const getCategoryBadge = (category: string) => (
    <span className={`category-badge category-${category}`}>
      {category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
    </span>
  );

  const columns: Column<ExpenseResponse>[] = [
    { key: 'expense_number', header: 'Number' },
    { key: 'description', header: 'Description' },
    { key: 'amount', header: 'Amount', render: (value) => formatCurrency(Number(value)) },
    { key: 'expense_date', header: 'Date', render: (value) => formatDate(String(value)) },
    { key: 'category', header: 'Category', render: (value) => getCategoryBadge(String(value)) },
    { key: 'merchant', header: 'Merchant' },
    { key: 'project_name', header: 'Project' },
    { key: 'status', header: 'Status', render: (value) => getStatusPill(String(value)) },
    {
      key: 'id',
      header: 'Actions',
      render: (value, row) => (
        <div className="actions">
          <button className="btn btn-secondary btn-sm" onClick={() => openEditModal(row)}>
            Edit
          </button>
          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(String(value))}>
            Delete
          </button>
          {row.status === 'draft' && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => handleSubmit(String(value))}
              disabled={submitting === String(value)}
            >
              {submitting === String(value) ? 'Submitting...' : 'Submit'}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Expenses</h1>
        <p className="page-subtitle">Manage your expense reports</p>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select
            className="select"
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
          >
            <option value="">All</option>
            {STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="select"
            value={filters.category || ''}
            onChange={(e) => setFilters({ ...filters, category: e.target.value as any })}
          >
            <option value="">All</option>
            {CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>{category.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_from || ''}
            onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="input"
            value={filters.date_to || ''}
            onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="input"
            placeholder="Search expenses..."
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>

        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          New Expense
        </button>
      </div>

      <DataTable
        data={expenses}
        columns={columns}
        loading={loading}
        emptyMessage="No expenses found. Create your first expense to get started."
      />

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Create New Expense</h2>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label required">Description</label>
                <input
                  type="text"
                  className="form-input"
                  required
                  value={createForm.description}
                  onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  required
                  value={createForm.amount}
                  onChange={(e) => setCreateForm({ ...createForm, amount: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Date</label>
                <input
                  type="date"
                  className="form-input"
                  required
                  value={createForm.expense_date}
                  onChange={(e) => setCreateForm({ ...createForm, expense_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select
                  className="form-select"
                  required
                  value={createForm.category}
                  onChange={(e) => setCreateForm({ ...createForm, category: e.target.value as any })}
                >
                  {CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Merchant</label>
                <input
                  type="text"
                  className="form-input"
                  value={createForm.merchant || ''}
                  onChange={(e) => setCreateForm({ ...createForm, merchant: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Project</label>
                <select
                  className="form-select"
                  value={createForm.project_id || ''}
                  onChange={(e) => setCreateForm({ ...createForm, project_id: e.target.value })}
                >
                  <option value="">Select project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={createForm.notes || ''}
                  onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingExpense && editForm && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Expense</h2>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEdit}>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.description || ''}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  value={editForm.amount || ''}
                  onChange={(e) => setEditForm({ ...editForm, amount: Number(e.target.value) })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.expense_date || ''}
                  onChange={(e) => setEditForm({ ...editForm, expense_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={editForm.category || ''}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value as any })}
                >
                  {CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>{category.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Merchant</label>
                <input
                  type="text"
                  className="form-input"
                  value={editForm.merchant || ''}
                  onChange={(e) => setEditForm({ ...editForm, merchant: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Project</label>
                <select
                  className="form-select"
                  value={editForm.project_id || ''}
                  onChange={(e) => setEditForm({ ...editForm, project_id: e.target.value })}
                >
                  <option value="">Select project</option>
                  {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  value={editForm.notes || ''}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Update</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast success">
          {toast}
          <button onClick={() => setToast(null)} style={{ float: 'right', background: 'none', border: 'none' }}>×</button>
        </div>
      )}
    </div>
  );
}