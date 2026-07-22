import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_expenses, create_expense, update_expense, delete_expense } from '../api-client';
import type { ExpenseResponse, ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseListParams } from '../types';

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseResponse | null>(null);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [form, setForm] = useState<ExpenseCreateRequest>({
    amount: 0,
    category: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
    merchant: ''
  });

  const loadExpenses = async (params: ExpenseListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_expenses(params);
      setExpenses(response.items);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses(filters);
  }, [filters]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_expense(form);
      setToast('Expense created successfully');
      setShowModal(false);
      resetForm();
      loadExpenses(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpense) return;
    try {
      await update_expense(editingExpense.id, form as ExpenseUpdateRequest);
      setToast('Expense updated successfully');
      setShowModal(false);
      setEditingExpense(null);
      resetForm();
      loadExpenses(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    try {
      await delete_expense(id);
      setToast('Expense deleted successfully');
      loadExpenses(filters);
    } catch (error) {
      setToast((error as Error).message);
    }
  };

  const resetForm = () => {
    setForm({
      amount: 0,
      category: '',
      date: new Date().toISOString().split('T')[0],
      description: '',
      merchant: ''
    });
  };

  const openCreateModal = () => {
    setEditingExpense(null);
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (expense: ExpenseResponse) => {
    setEditingExpense(expense);
    setForm({
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      description: expense.description || '',
      merchant: expense.merchant || ''
    });
    setShowModal(true);
  };

  const columns: Column<ExpenseResponse>[] = [
    {
      key: 'date',
      header: 'Date'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'category',
      header: 'Category'
    },
    {
      key: 'merchant',
      header: 'Merchant',
      render: (value) => value || 'N/A'
    },
    {
      key: 'description',
      header: 'Description',
      render: (value) => value || 'N/A'
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button 
            className="btn btn-sm btn-secondary"
            onClick={() => openEditModal(row)}
          >
            Edit
          </button>
          <button 
            className="btn btn-sm btn-danger"
            onClick={() => handleDelete(row.id)}
          >
            Delete
          </button>
        </div>
      )
    }
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Expenses</h1>
        <button className="btn btn-primary" onClick={openCreateModal}>
          + Add Expense
        </button>
      </div>

      <div className="filters">
        <h3>Filters</h3>
        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label">Date From</label>
            <input
              type="date"
              className="form-control"
              value={filters.date_from || ''}
              onChange={(e) => setFilters({ ...filters, date_from: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Date To</label>
            <input
              type="date"
              className="form-control"
              value={filters.date_to || ''}
              onChange={(e) => setFilters({ ...filters, date_to: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <input
              type="text"
              className="form-control"
              value={filters.category || ''}
              onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              placeholder="Filter by category"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Min Amount</label>
            <input
              type="number"
              className="form-control"
              value={filters.min_amount || ''}
              onChange={(e) => setFilters({ ...filters, min_amount: Number(e.target.value) })}
              step="0.01"
            />
          </div>
        </div>
      </div>

      <DataTable
        data={expenses}
        columns={columns}
        loading={loading}
        emptyMessage="No expenses found"
      />

      {showModal && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {editingExpense ? 'Edit Expense' : 'Create Expense'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              <form onSubmit={editingExpense ? handleUpdate : handleCreate}>
                <div className="form-group">
                  <label className="form-label">Amount *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                    required
                    step="0.01"
                    min="0.01"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Merchant</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.merchant}
                    onChange={(e) => setForm({ ...form, merchant: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="modal-footer">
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
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          {toast}
        </div>
      )}
    </div>
  );
}