import { useState, useEffect } from 'react'
import { get_transactions, create_transaction, get_categories } from '../api-client'
import type { TransactionResponse, TransactionRequest, TransactionListParams, CategoryResponse } from '../types'
import DataTable, { Column } from '../components/DataTable'

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TransactionResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [filters, setFilters] = useState<TransactionListParams>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<TransactionRequest>({
    date: new Date().toISOString().split('T')[0],
    amount: 0,
    description: '',
    category_id: '',
    type: 'expense'
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async (params: TransactionListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_transactions(params);
      setTransactions(response.transactions);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await get_categories();
      setCategories(response.categories);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  useEffect(() => {
    loadData(filters);
  }, [filters]);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleFilterChange = (key: keyof TransactionListParams, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === '' ? undefined : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_transaction(form);
      setShowModal(false);
      setForm({
        date: new Date().toISOString().split('T')[0],
        amount: 0,
        description: '',
        category_id: '',
        type: 'expense'
      });
      loadData(filters);
      setToast('Transaction created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const columns: Column<TransactionResponse>[] = [
    { key: 'date', header: 'Date' },
    { key: 'description', header: 'Description' },
    { key: 'category_name', header: 'Category' },
    { 
      key: 'amount', 
      header: 'Amount',
      render: (value) => `$${Number(value).toFixed(2)}`
    },
    {
      key: 'type',
      header: 'Type',
      render: (value) => (
        <span className={`badge ${value === 'income' ? 'badge-success' : 'badge-danger'}`}>
          {String(value)}
        </span>
      )
    }
  ];

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>Error: {error}</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Transactions</h1>
        <p className="page-description">Manage your income and expense transactions</p>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Transactions</h2>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Add Transaction
          </button>
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="form-label">Month</label>
            <input
              type="month"
              className="form-input"
              value={filters.month || ''}
              onChange={(e) => handleFilterChange('month', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label className="form-label">Type</label>
            <select
              className="form-select"
              value={filters.type || ''}
              onChange={(e) => handleFilterChange('type', e.target.value)}
            >
              <option value="">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </div>
          <div className="filter-group">
            <label className="form-label">Category</label>
            <select
              className="form-select"
              value={filters.category || ''}
              onChange={(e) => handleFilterChange('category', e.target.value)}
            >
              <option value="">All</option>
              {categories.map(category => (
                <option key={category.id} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <button className="btn btn-secondary" onClick={() => loadData(filters)}>
              Refresh
            </button>
          </div>
        </div>

        <DataTable data={transactions} columns={columns} />
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">Add Transaction</h3>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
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
                  <label className="form-label">Description *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={form.category_id}
                    onChange={(e) => setForm(prev => ({ ...prev, category_id: e.target.value }))}
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.name} ({category.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Type *</label>
                  <select
                    className="form-select"
                    value={form.type}
                    onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value as 'income' | 'expense' }))}
                    required
                  >
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Transaction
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