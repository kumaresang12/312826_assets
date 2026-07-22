import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { ExpenseResponse, ExpenseListParams, ExpenseCreate, ExpenseUpdate, CategoryResponse, TagResponse } from '../types';
import { get_expenses, create_expense, update_expense, delete_expense, get_categories, get_tags, export_expenses } from '../api-client';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [tags, setTags] = useState<TagResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseResponse | null>(null);
  const [form, setForm] = useState<ExpenseCreate>({
    amount: 0,
    description: '',
    date: new Date().toISOString().split('T')[0],
    category_id: '',
    tags: [],
    receipt_url: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    page_size: 20,
    total: 0,
    total_pages: 0,
  });

  const loadExpenses = async (params: ExpenseListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_expenses(params);
      setExpenses(response.items);
      setPagination({
        page: response.page,
        page_size: response.page_size,
        total: response.total,
        total_pages: response.total_pages,
      });
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    try {
      const [categoriesRes, tagsRes] = await Promise.all([
        get_categories(),
        get_tags(),
      ]);
      setCategories(categoriesRes);
      setTags(tagsRes);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    loadExpenses(filters);
  }, [filters]);

  const handleFilterChange = (key: keyof ExpenseListParams, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value || undefined,
      page: 1,
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_expense(form);
      setShowModal(false);
      setForm({
        amount: 0,
        description: '',
        date: new Date().toISOString().split('T')[0],
        category_id: '',
        tags: [],
        receipt_url: null,
      });
      loadExpenses(filters);
      setToast('Expense created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;
    
    try {
      const updateData: ExpenseUpdate = { ...form };
      await update_expense(editingExpense.id, updateData);
      setEditingExpense(null);
      setShowModal(false);
      loadExpenses(filters);
      setToast('Expense updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (expense: ExpenseResponse) => {
    setEditingExpense(expense);
    setForm({
      amount: expense.amount,
      description: expense.description,
      date: expense.date,
      category_id: expense.category.id,
      tags: expense.tags.map(tag => tag.name),
      receipt_url: expense.receipt_url,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      try {
        await delete_expense(id);
        loadExpenses(filters);
        setToast('Expense deleted successfully');
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const handleExport = async () => {
    try {
      const blob = await export_expenses({ 
        format: 'csv',
        date_from: filters.date_from,
        date_to: filters.date_to,
        category_id: filters.category_id,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'expenses.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<ExpenseResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'description', header: 'Description' },
    {
      key: 'category',
      header: 'Category',
      render: (_, expense) => (
        <span className="badge" style={{ backgroundColor: expense.category.color, color: 'white' }}>
          {expense.category.name}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (amount) => `$${Number(amount).toFixed(2)}`,
    },
    {
      key: 'tags',
      header: 'Tags',
      render: (_, expense) => (
        <div className="tag-chips">
          {expense.tags.map(tag => (
            <span key={tag.id} className="tag-chip">
              {tag.name}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, expense) => (
        <div className="actions">
          <button
            onClick={() => handleEdit(expense)}
            className="btn btn-outline"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(expense.id)}
            className="btn btn-danger"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expenses</h1>
        <p className="page-subtitle">Manage your expense records</p>
      </div>

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Search</label>
          <input
            type="text"
            className="form-input"
            placeholder="Search expenses..."
            value={filters.search || ''}
            onChange={(e) => handleFilterChange('search', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select
            className="form-select"
            value={filters.category_id || ''}
            onChange={(e) => handleFilterChange('category_id', e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">From Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">To Date</label>
          <input
            type="date"
            className="form-input"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignSelf: 'end' }}>
          <button
            onClick={() => setShowModal(true)}
            className="btn btn-primary"
          >
            Add Expense
          </button>
          <button
            onClick={handleExport}
            className="btn btn-outline"
          >
            Export
          </button>
        </div>
      </div>

      <DataTable
        data={expenses}
        columns={columns}
        loading={loading}
        emptyMessage="No expenses found. Add your first expense to get started!"
      />

      {pagination.total_pages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handleFilterChange('page', pagination.page - 1)}
            disabled={pagination.page === 1}
          >
            Previous
          </button>
          <span>{pagination.page} of {pagination.total_pages}</span>
          <button
            onClick={() => handleFilterChange('page', pagination.page + 1)}
            disabled={pagination.page === pagination.total_pages}
          >
            Next
          </button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingExpense ? 'Edit Expense' : 'Add Expense'}
              </h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingExpense(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={editingExpense ? handleUpdate : handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Description *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.description}
                      onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-grid-2">
                    <div className="form-group">
                      <label className="form-label">Amount *</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        className="form-input"
                        value={form.amount}
                        onChange={(e) => setForm(prev => ({ ...prev, amount: Number(e.target.value) }))}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Date *</label>
                      <input
                        type="date"
                        className="form-input"
                        value={form.date}
                        onChange={(e) => setForm(prev => ({ ...prev, date: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      className="form-select"
                      value={form.category_id}
                      onChange={(e) => setForm(prev => ({ ...prev, category_id: e.target.value }))}
                      required
                    >
                      <option value="">Select Category</option>
                      {categories.map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Receipt URL</label>
                    <input
                      type="url"
                      className="form-input"
                      value={form.receipt_url || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, receipt_url: e.target.value || null }))}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setShowModal(false);
                    setEditingExpense(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingExpense ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('successfully') ? 'toast-success' : 'toast-error'}`}>
          {toast}
          <button
            style={{ float: 'right', background: 'none', border: 'none' }}
            onClick={() => setToast(null)}
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}