import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  get_expenses, 
  create_expense, 
  update_expense, 
  delete_expense, 
  submit_expense 
} from '../api-client';
import type { 
  ExpenseResponse, 
  ExpenseRequest, 
  ExpenseListParams,
  ExpenseCategory,
  ExpenseStatus
} from '../types';
import { EXPENSE_CATEGORY_OPTIONS, EXPENSE_STATUS_OPTIONS } from '../types';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseResponse | null>(null);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [form, setForm] = useState<ExpenseRequest>({
    category: 'travel',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    description: '',
    business_purpose: ''
  });

  const loadExpenses = async (filterParams: ExpenseListParams = {}) => {
    try {
      setLoading(true);
      const data = await get_expenses(filterParams);
      setExpenses(data.expenses);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses(filters);
  }, [filters]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof ExpenseListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingExpense) {
        const updated = await update_expense(editingExpense.id, form);
        setExpenses(prev => prev.map(exp => exp.id === updated.id ? updated : exp));
        setToast('Expense updated successfully');
      } else {
        const created = await create_expense(form);
        setExpenses(prev => [created, ...prev]);
        setToast('Expense created successfully');
      }
      setShowModal(false);
      setEditingExpense(null);
      resetForm();
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (expense: ExpenseResponse) => {
    setEditingExpense(expense);
    setForm({
      category: expense.category,
      amount: expense.amount,
      date: expense.date,
      description: expense.description,
      business_purpose: expense.business_purpose || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (expense: ExpenseResponse) => {
    if (window.confirm(`Delete expense "${expense.description}"?`)) {
      try {
        await delete_expense(expense.id);
        setExpenses(prev => prev.filter(exp => exp.id !== expense.id));
        setToast('Expense deleted successfully');
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const handleSubmitExpense = async (expense: ExpenseResponse) => {
    setSubmitting(expense.id);
    try {
      const updated = await submit_expense(expense.id);
      setExpenses(prev => prev.map(exp => exp.id === updated.id ? updated : exp));
      setToast('Expense submitted for approval');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(null);
    }
  };

  const resetForm = () => {
    setForm({
      category: 'travel',
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      description: '',
      business_purpose: ''
    });
  };

  const openCreateModal = () => {
    resetForm();
    setEditingExpense(null);
    setShowModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getStatusBadge = (status: ExpenseStatus) => {
    return <span className={`badge badge-${status}`}>{status}</span>;
  };

  const columns: Column<ExpenseResponse>[] = [
    {
      key: 'expense_number',
      header: 'Expense #'
    },
    {
      key: 'employee_name',
      header: 'Employee'
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => <span className="currency">{formatCurrency(Number(value))}</span>
    },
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
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(value as ExpenseStatus)
    },
    {
      key: 'submitted_at',
      header: 'Submitted',
      render: (value) => value ? new Date(String(value)).toLocaleDateString() : '-'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, expense) => (
        <div className="actions">
          <button 
            className="icon-btn" 
            onClick={() => handleEdit(expense)}
            title="Edit"
          >
            ✏️
          </button>
          <button 
            className="icon-btn" 
            onClick={() => handleDelete(expense)}
            title="Delete"
          >
            🗑️
          </button>
          {expense.status === 'draft' && (
            <button 
              className="btn btn-primary"
              onClick={() => handleSubmitExpense(expense)}
              disabled={submitting === expense.id}
            >
              {submitting === expense.id ? 'Submitting...' : 'Submit'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Expenses</h1>
        <p className="page-subtitle">Manage your expense reports</p>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">Status</label>
          <select 
            className="form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All</option>
            {EXPENSE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select 
            className="form-select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All</option>
            {EXPENSE_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Start Date</label>
          <input 
            type="date"
            className="form-input"
            value={filters.start_date || ''}
            onChange={(e) => handleFilterChange('start_date', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label className="filter-label">End Date</label>
          <input 
            type="date"
            className="form-input"
            value={filters.end_date || ''}
            onChange={(e) => handleFilterChange('end_date', e.target.value)}
          />
        </div>

        <button className="btn btn-primary" onClick={openCreateModal}>
          + New Expense
        </button>

        <button className="btn btn-secondary" onClick={() => loadExpenses(filters)}>
          Refresh
        </button>
      </div>

      <DataTable 
        data={expenses}
        columns={columns}
        loading={loading}
        emptyMessage="No expenses found"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingExpense ? 'Edit Expense' : 'New Expense'}
              </h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select 
                  className="form-select"
                  value={form.category}
                  onChange={(e) => setForm(prev => ({ ...prev, category: e.target.value as ExpenseCategory }))}
                  required
                >
                  {EXPENSE_CATEGORY_OPTIONS.map(category => (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Amount *</label>
                <input 
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="99999.99"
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

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea 
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  maxLength={500}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Business Purpose</label>
                <textarea 
                  className="form-textarea"
                  value={form.business_purpose}
                  onChange={(e) => setForm(prev => ({ ...prev, business_purpose: e.target.value }))}
                  maxLength={1000}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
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
        <div className="toast">{toast}</div>
      )}
    </div>
  );
}