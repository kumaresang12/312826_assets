import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { get_expenses, get_categories, create_expense, update_expense, delete_expense } from '../api-client';
import DataTable, { Column } from '../components/DataTable';
import type { ExpenseResponse, ExpenseListParams, CategoryResponse, ExpenseCreateRequest, ExpenseUpdateRequest } from '../types';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseResponse | null>(null);
  const [createForm, setCreateForm] = useState<ExpenseCreateRequest>({
    category_id: '',
    amount: 0,
    date: '',
    description: ''
  });
  const [editForm, setEditForm] = useState<ExpenseUpdateRequest>({});
  const [pagination, setPagination] = useState({ page: 1, page_size: 20, total: 0, total_pages: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const loadExpenses = async () => {
    setLoading(true);
    try {
      const data = await get_expenses(filters);
      setExpenses(data.data);
      setPagination(data.pagination);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await get_categories();
      setCategories(data.data);
    } catch (e) {
      console.error('Failed to load categories:', e);
    }
  };

  useEffect(() => {
    const categoryId = searchParams.get('category_id');
    const search = searchParams.get('search');
    if (categoryId || search) {
      setFilters(prev => ({ ...prev, category_id: categoryId || undefined, search: search || undefined }));
    }
  }, [searchParams]);

  useEffect(() => {
    loadExpenses();
  }, [filters]);

  useEffect(() => {
    loadCategories();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newExpense = await create_expense(createForm);
      setExpenses(prev => [newExpense, ...prev]);
      setShowCreateModal(false);
      setCreateForm({ category_id: '', amount: 0, date: '', description: '' });
      setToast('Expense created successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;
    
    try {
      const updatedExpense = await update_expense(editingExpense.id, editForm);
      setExpenses(prev => prev.map(exp => exp.id === updatedExpense.id ? updatedExpense : exp));
      setShowEditModal(false);
      setEditingExpense(null);
      setEditForm({});
      setToast('Expense updated successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    
    try {
      await delete_expense(id);
      setExpenses(prev => prev.filter(exp => exp.id !== id));
      setToast('Expense deleted successfully');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleEdit = (expense: ExpenseResponse) => {
    setEditingExpense(expense);
    setEditForm({
      category_id: expense.category_id,
      amount: expense.amount,
      date: expense.date,
      description: expense.description
    });
    setShowEditModal(true);
  };

  const handlePageChange = (newPage: number) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const columns: Column<ExpenseResponse>[] = [
    {
      key: 'date',
      header: 'Date',
      render: (value) => new Date(String(value)).toLocaleDateString()
    },
    {
      key: 'description',
      header: 'Description'
    },
    {
      key: 'category_name',
      header: 'Category',
      render: (_, row) => (
        <span className="category-pill" style={{ backgroundColor: row.category_color }}>
          {row.category_name}
        </span>
      )
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          <button className="icon-btn" onClick={() => handleEdit(row)} title="Edit">
            ✏️
          </button>
          <button className="icon-btn" onClick={() => handleDelete(row.id)} title="Delete">
            🗑️
          </button>
        </div>
      )
    }
  ];

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expenses</h1>
        <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          + Add Expense
        </button>
      </div>

      <div className="filters">
        <div className="filter-group">
          <label>Category</label>
          <select 
            value={filters.category_id || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, category_id: e.target.value || undefined }))}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
        <div className="filter-group">
          <label>From Date</label>
          <input 
            type="date" 
            value={filters.date_from || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, date_from: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label>To Date</label>
          <input 
            type="date" 
            value={filters.date_to || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, date_to: e.target.value || undefined }))}
          />
        </div>
        <div className="filter-group">
          <label>Search</label>
          <input 
            type="text" 
            placeholder="Search descriptions..." 
            value={filters.search || ''} 
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value || undefined }))}
          />
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : error ? (
        <div className="card">
          <div className="form-error">Error: {error}</div>
        </div>
      ) : (
        <>
          <DataTable data={expenses} columns={columns} />
          
          <div className="pagination">
            <button 
              onClick={() => handlePageChange(pagination.page - 1)}
              disabled={pagination.page <= 1}
            >
              Previous
            </button>
            <span>
              Page {pagination.page} of {pagination.total_pages} ({pagination.total} total)
            </span>
            <button 
              onClick={() => handlePageChange(pagination.page + 1)}
              disabled={pagination.page >= pagination.total_pages}
            >
              Next
            </button>
          </div>
        </>
      )}

      {showCreateModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Add Expense</h2>
              <button className="close-btn" onClick={() => setShowCreateModal(false)}>×</button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select 
                  className="form-input"
                  value={createForm.category_id} 
                  onChange={(e) => setCreateForm(prev => ({ ...prev, category_id: e.target.value }))}
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="999999.99"
                  className="form-input"
                  value={createForm.amount}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input
                  type="date"
                  className="form-input"
                  value={createForm.date}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, date: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea
                  className="form-input"
                  maxLength={500}
                  rows={3}
                  value={createForm.description}
                  onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingExpense && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h2 className="modal-title">Edit Expense</h2>
              <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select 
                  className="form-input"
                  value={editForm.category_id || editingExpense.category_id} 
                  onChange={(e) => setEditForm(prev => ({ ...prev, category_id: e.target.value }))}
                >
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="999999.99"
                  className="form-input"
                  value={editForm.amount !== undefined ? editForm.amount : editingExpense.amount}
                  onChange={(e) => setEditForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={editForm.date || editingExpense.date}
                  onChange={(e) => setEditForm(prev => ({ ...prev, date: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-input"
                  maxLength={500}
                  rows={3}
                  value={editForm.description !== undefined ? editForm.description : editingExpense.description}
                  onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Expense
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