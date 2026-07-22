import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import type { BudgetResponse, BudgetCreate, BudgetUpdate, CategoryResponse, Period } from '../types';
import { get_budgets, create_budget, update_budget, delete_budget, get_categories } from '../api-client';
import { PERIOD_OPTIONS } from '../types';

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<BudgetResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetResponse | null>(null);
  const [form, setForm] = useState<BudgetCreate>({
    name: '',
    amount: 0,
    period: 'monthly',
    category_ids: [],
    alert_threshold: 0.8,
  });
  const [toast, setToast] = useState<string | null>(null);

  const loadBudgets = async () => {
    try {
      setLoading(true);
      const response = await get_budgets();
      setBudgets(response);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await get_categories();
      setCategories(response);
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  useEffect(() => {
    loadBudgets();
    loadCategories();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create_budget(form);
      setShowModal(false);
      setForm({
        name: '',
        amount: 0,
        period: 'monthly',
        category_ids: [],
        alert_threshold: 0.8,
      });
      loadBudgets();
      setToast('Budget created successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBudget) return;
    
    try {
      const updateData: BudgetUpdate = { ...form };
      await update_budget(editingBudget.id, updateData);
      setEditingBudget(null);
      setShowModal(false);
      loadBudgets();
      setToast('Budget updated successfully');
    } catch (err) {
      setToast((err as Error).message);
    }
  };

  const handleEdit = (budget: BudgetResponse) => {
    setEditingBudget(budget);
    setForm({
      name: budget.name,
      amount: budget.amount,
      period: budget.period,
      category_ids: budget.categories.map(cat => cat.id),
      alert_threshold: budget.alert_threshold,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this budget?')) {
      try {
        await delete_budget(id);
        loadBudgets();
        setToast('Budget deleted successfully');
      } catch (err) {
        setToast((err as Error).message);
      }
    }
  };

  const getBudgetStatus = (budget: BudgetResponse) => {
    const percentage = (budget.spent_amount / budget.amount) * 100;
    if (percentage >= 100) return 'over_budget';
    if (percentage >= budget.alert_threshold * 100) return 'approaching_limit';
    return 'under_budget';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'under_budget':
        return <span className="badge badge-success">Under Budget</span>;
      case 'approaching_limit':
        return <span className="badge badge-warning">Approaching Limit</span>;
      case 'over_budget':
        return <span className="badge badge-danger">Over Budget</span>;
      default:
        return <span className="badge">Unknown</span>;
    }
  };

  const columns: Column<BudgetResponse>[] = [
    { key: 'name', header: 'Budget Name' },
    {
      key: 'period',
      header: 'Period',
      render: (period) => String(period).charAt(0).toUpperCase() + String(period).slice(1),
    },
    {
      key: 'amount',
      header: 'Budget Amount',
      render: (amount) => `$${Number(amount).toFixed(2)}`,
    },
    {
      key: 'spent_amount',
      header: 'Spent',
      render: (spent) => `$${Number(spent).toFixed(2)}`,
    },
    {
      key: 'remaining_amount',
      header: 'Remaining',
      render: (remaining) => `$${Number(remaining).toFixed(2)}`,
    },
    {
      key: 'id',
      header: 'Status',
      render: (_, budget) => {
        const status = getBudgetStatus(budget);
        const percentage = (budget.spent_amount / budget.amount) * 100;
        return (
          <div>
            {getStatusBadge(status)}
            <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
              <div
                className={`progress-fill ${
                  status === 'over_budget' ? 'progress-danger' :
                  status === 'approaching_limit' ? 'progress-warning' : 'progress-success'
                }`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'id',
      header: 'Actions',
      render: (_, budget) => (
        <div className="actions">
          <button
            onClick={() => handleEdit(budget)}
            className="btn btn-outline"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Edit
          </button>
          <button
            onClick={() => handleDelete(budget.id)}
            className="btn btn-danger"
            style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  const handleCategoryToggle = (categoryId: string) => {
    setForm(prev => ({
      ...prev,
      category_ids: prev.category_ids.includes(categoryId)
        ? prev.category_ids.filter(id => id !== categoryId)
        : [...prev.category_ids, categoryId],
    }));
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Budgets</h1>
        <p className="page-subtitle">Manage your spending budgets</p>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary"
        >
          Add Budget
        </button>
      </div>

      <DataTable
        data={budgets}
        columns={columns}
        loading={loading}
        emptyMessage="No budgets found. Create your first budget to track spending!"
      />

      {showModal && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingBudget ? 'Edit Budget' : 'Add Budget'}
              </h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowModal(false);
                  setEditingBudget(null);
                }}
              >
                ×
              </button>
            </div>
            <form onSubmit={editingBudget ? handleUpdate : handleCreate}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Budget Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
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
                      <label className="form-label">Period *</label>
                      <select
                        className="form-select"
                        value={form.period}
                        onChange={(e) => setForm(prev => ({ ...prev, period: e.target.value as Period }))}
                        required
                      >
                        {PERIOD_OPTIONS.map(period => (
                          <option key={period} value={period}>
                            {period.charAt(0).toUpperCase() + period.slice(1)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Categories *</label>
                    <div style={{ maxHeight: '150px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem' }}>
                      {categories.map(category => (
                        <label key={category.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.25rem 0' }}>
                          <input
                            type="checkbox"
                            checked={form.category_ids.includes(category.id)}
                            onChange={() => handleCategoryToggle(category.id)}
                          />
                          <span>{category.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Alert Threshold ({Math.round((form.alert_threshold || 0) * 100)}%)
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      className="form-input"
                      value={form.alert_threshold || 0}
                      onChange={(e) => setForm(prev => ({ ...prev, alert_threshold: Number(e.target.value) }))}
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
                    setEditingBudget(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingBudget ? 'Update' : 'Create'}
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