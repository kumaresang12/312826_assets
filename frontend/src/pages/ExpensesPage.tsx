import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { 
  ExpenseResponse, 
  ExpenseListParams, 
  ExpenseCreateRequest,
  ExpenseUpdateRequest,
  EXPENSE_STATUS_OPTIONS,
  EXPENSE_CATEGORY_OPTIONS
} from '../types';
import { 
  get_expenses, 
  create_expense, 
  update_expense, 
  delete_expense, 
  submit_expense,
  upload_receipt
} from '../api-client';

function ExpensesPage() {
  const [expenses, setExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ExpenseListParams>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseResponse | null>(null);
  const [createForm, setCreateForm] = useState<ExpenseCreateRequest>({
    category: 'other',
    amount: 0,
    currency: 'USD',
    date: new Date().toISOString().split('T')[0],
    description: '',
    receipt_ids: []
  });
  const [editForm, setEditForm] = useState<ExpenseUpdateRequest>({});
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);

  const loadExpenses = async (params: ExpenseListParams = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await get_expenses(params);
      setExpenses(response.expenses);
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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newExpense = await create_expense(createForm);
      setExpenses(prev => [newExpense, ...prev]);
      setShowCreateModal(false);
      setCreateForm({
        category: 'other',
        amount: 0,
        currency: 'USD',
        date: new Date().toISOString().split('T')[0],
        description: '',
        receipt_ids: []
      });
      setToast('Expense created successfully');
    } catch (err) {
      setToast((err as Error).message);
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
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this expense?')) return;
    
    try {
      await delete_expense(id);
      setExpenses(prev => prev.filter(exp => exp.id !== id));
      setToast('Expense deleted successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleSubmit = async (id: string) => {
    setSubmitting(id);
    try {
      const updatedExpense = await submit_expense(id);
      setExpenses(prev => prev.map(exp => exp.id === updatedExpense.id ? updatedExpense : exp));
      setToast('Expense submitted for approval');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setSubmitting(null);
    }
  };

  const handleEdit = (expense: ExpenseResponse) => {
    setEditingExpense(expense);
    setEditForm({
      category: expense.category,
      amount: expense.amount,
      currency: expense.currency,
      date: expense.date,
      description: expense.description,
      receipt_ids: expense.receipts.map(r => r.id)
    });
    setShowEditModal(true);
  };

  const handleFileUpload = async (file: File, isEdit = false) => {
    setUploadingReceipt(true);
    try {
      const receipt = await upload_receipt(file);
      if (isEdit) {
        setEditForm(prev => ({
          ...prev,
          receipt_ids: [...(prev.receipt_ids || []), receipt.id]
        }));
      } else {
        setCreateForm(prev => ({
          ...prev,
          receipt_ids: [...prev.receipt_ids, receipt.id]
        }));
      }
      setToast('Receipt uploaded successfully');
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setUploadingReceipt(false);
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (status: string) => {
    return (
      <span className={`status-badge status-${status}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  const getCategoryBadge = (category: string) => {
    return (
      <span className="category-badge">
        {category}
      </span>
    );
  };

  const columns: Column<ExpenseResponse>[] = [
    {
      key: 'reference_number',
      header: 'Reference',
      render: (value) => <span>{value || 'N/A'}</span>
    },
    {
      key: 'date',
      header: 'Date',
      render: (value) => <span>{formatDate(value as string)}</span>
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => getCategoryBadge(value as string)
    },
    {
      key: 'description',
      header: 'Description'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (value, row) => <span>{formatCurrency(value as number, row.currency)}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(value as string)
    },
    {
      key: 'receipts',
      header: 'Receipts',
      render: (value) => {
        const receipts = value as ExpenseResponse['receipts'];
        return <span>{receipts.length > 0 ? `${receipts.length} file(s)` : 'None'}</span>;
      }
    },
    {
      key: 'created_at',
      header: 'Created',
      render: (value) => <span>{formatDate(value as string)}</span>
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, row) => (
        <div className="actions">
          {row.status === 'draft' && (
            <>
              <button
                className="btn btn-sm btn-primary"
                onClick={() => handleSubmit(row.id)}
                disabled={submitting === row.id}
              >
                {submitting === row.id ? 'Submitting...' : 'Submit'}
              </button>
              <button
                className="btn btn-sm btn-secondary"
                onClick={() => handleEdit(row)}
              >
                Edit
              </button>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => handleDelete(row.id)}
              >
                Delete
              </button>
            </>
          )}
          {row.status !== 'draft' && (
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleEdit(row)}
            >
              View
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

      <div className="filters">
        <div className="form-group">
          <label className="form-label">Status</label>
          <select
            className="form-control form-select"
            value={filters.status || ''}
            onChange={(e) => handleFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {EXPENSE_STATUS_OPTIONS.map(status => (
              <option key={status} value={status}>
                {status.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Category</label>
          <select
            className="form-control form-select"
            value={filters.category || ''}
            onChange={(e) => handleFilterChange('category', e.target.value)}
          >
            <option value="">All Categories</option>
            {EXPENSE_CATEGORY_OPTIONS.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Date From</label>
          <input
            type="date"
            className="form-control"
            value={filters.date_from || ''}
            onChange={(e) => handleFilterChange('date_from', e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Date To</label>
          <input
            type="date"
            className="form-control"
            value={filters.date_to || ''}
            onChange={(e) => handleFilterChange('date_to', e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 className="card-title">Expenses</h2>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              + New Expense
            </button>
          </div>
        </div>
        <div className="card-body">
          <DataTable
            data={expenses}
            columns={columns}
            loading={loading}
            error={error}
          />
        </div>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create New Expense</h3>
              <button
                className="modal-close"
                onClick={() => setShowCreateModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-control form-select"
                    value={createForm.category}
                    onChange={(e) => setCreateForm(prev => ({
                      ...prev,
                      category: e.target.value as ExpenseCreateRequest['category']
                    }))}
                    required
                  >
                    {EXPENSE_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>
                        {category}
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
                    className="form-control"
                    value={createForm.amount}
                    onChange={(e) => setCreateForm(prev => ({
                      ...prev,
                      amount: Number(e.target.value)
                    }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency</label>
                  <input
                    type="text"
                    className="form-control"
                    value={createForm.currency}
                    onChange={(e) => setCreateForm(prev => ({
                      ...prev,
                      currency: e.target.value
                    }))}
                    maxLength={3}
                    placeholder="USD"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    value={createForm.date}
                    onChange={(e) => setCreateForm(prev => ({
                      ...prev,
                      date: e.target.value
                    }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description *</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={createForm.description}
                    onChange={(e) => setCreateForm(prev => ({
                      ...prev,
                      description: e.target.value
                    }))}
                    maxLength={500}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Receipt Upload</label>
                  <input
                    type="file"
                    className="form-control"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(file, false);
                    }}
                    disabled={uploadingReceipt || createForm.receipt_ids.length >= 3}
                  />
                  <small style={{ color: 'var(--gray-500)' }}>
                    Up to 3 receipts allowed. {uploadingReceipt && 'Uploading...'}
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={uploadingReceipt}
                >
                  Create Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditModal && editingExpense && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingExpense.status === 'draft' ? 'Edit Expense' : 'View Expense'}
              </h3>
              <button
                className="modal-close"
                onClick={() => setShowEditModal(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control form-select"
                    value={editForm.category || editingExpense.category}
                    onChange={(e) => setEditForm(prev => ({
                      ...prev,
                      category: e.target.value as ExpenseUpdateRequest['category']
                    }))}
                    disabled={editingExpense.status !== 'draft'}
                  >
                    {EXPENSE_CATEGORY_OPTIONS.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="99999.99"
                    className="form-control"
                    value={editForm.amount ?? editingExpense.amount}
                    onChange={(e) => setEditForm(prev => ({
                      ...prev,
                      amount: Number(e.target.value)
                    }))}
                    disabled={editingExpense.status !== 'draft'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Currency</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editForm.currency ?? editingExpense.currency}
                    onChange={(e) => setEditForm(prev => ({
                      ...prev,
                      currency: e.target.value
                    }))}
                    maxLength={3}
                    disabled={editingExpense.status !== 'draft'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={editForm.date ?? editingExpense.date}
                    onChange={(e) => setEditForm(prev => ({
                      ...prev,
                      date: e.target.value
                    }))}
                    disabled={editingExpense.status !== 'draft'}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={editForm.description ?? editingExpense.description}
                    onChange={(e) => setEditForm(prev => ({
                      ...prev,
                      description: e.target.value
                    }))}
                    maxLength={500}
                    disabled={editingExpense.status !== 'draft'}
                  />
                </div>
                {editingExpense.status !== 'draft' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Status</label>
                      <div>{getStatusBadge(editingExpense.status)}</div>
                    </div>
                    {editingExpense.approval_comment && (
                      <div className="form-group">
                        <label className="form-label">Approval Comment</label>
                        <div style={{ padding: '0.5rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--border-radius)' }}>
                          {editingExpense.approval_comment}
                        </div>
                      </div>
                    )}
                    {editingExpense.rejection_reason && (
                      <div className="form-group">
                        <label className="form-label">Rejection Reason</label>
                        <div style={{ padding: '0.5rem', backgroundColor: '#fecaca', borderRadius: 'var(--border-radius)' }}>
                          {editingExpense.rejection_reason}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowEditModal(false)}
                >
                  Close
                </button>
                {editingExpense.status === 'draft' && (
                  <button
                    type="submit"
                    className="btn btn-primary"
                  >
                    Update Expense
                  </button>
                )}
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

export default ExpensesPage;