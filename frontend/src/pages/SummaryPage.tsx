import React, { useState, useEffect } from 'react';
import type { ExpenseSummaryResponse, BudgetResponse, ExpenseResponse } from '../types';
import { get_expense_summary, get_budgets, get_expenses } from '../api-client';

export default function SummaryPage() {
  const [summary, setSummary] = useState<ExpenseSummaryResponse | null>(null);
  const [budgets, setBudgets] = useState<BudgetResponse[]>([]);
  const [recentExpenses, setRecentExpenses] = useState<ExpenseResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [summaryRes, budgetsRes, expensesRes] = await Promise.all([
        get_expense_summary({ period: 'month' }),
        get_budgets(),
        get_expenses({ page_size: 5, sort_by: 'date', order: 'desc' }),
      ]);
      setSummary(summaryRes);
      setBudgets(budgetsRes);
      setRecentExpenses(expensesRes.items);
    } catch (err) {
      setToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const alertBudgets = budgets.filter(budget => 
    (budget.spent_amount / budget.amount) >= budget.alert_threshold
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Overview of your expenses and budgets</p>
      </div>

      {summary && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">${summary.total_expenses.toFixed(2)}</div>
            <div className="stat-label">Total Expenses This Month</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.expense_count}</div>
            <div className="stat-label">Number of Expenses</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">${summary.average_expense.toFixed(2)}</div>
            <div className="stat-label">Average Expense</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{budgets.length}</div>
            <div className="stat-label">Active Budgets</div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Expenses</h2>
          </div>
          <div className="card-content">
            {recentExpenses.length === 0 ? (
              <div className="empty-state">
                <p>No recent expenses found.</p>
              </div>
            ) : (
              <div>
                {recentExpenses.map(expense => (
                  <div key={expense.id} style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    padding: '0.75rem 0',
                    borderBottom: '1px solid var(--border)'
                  }}>
                    <div>
                      <div style={{ fontWeight: '500' }}>{expense.description}</div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        {expense.category.name} • {expense.date}
                      </div>
                    </div>
                    <div style={{ fontWeight: '600' }}>
                      ${expense.amount.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Budget Alerts</h2>
          </div>
          <div className="card-content">
            {alertBudgets.length === 0 ? (
              <div className="empty-state">
                <p>All budgets are on track!</p>
              </div>
            ) : (
              <div>
                {alertBudgets.map(budget => {
                  const percentage = (budget.spent_amount / budget.amount) * 100;
                  const isOverBudget = percentage >= 100;
                  return (
                    <div key={budget.id} style={{ 
                      padding: '0.75rem 0',
                      borderBottom: '1px solid var(--border)'
                    }}>
                      <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        marginBottom: '0.5rem'
                      }}>
                        <div style={{ fontWeight: '500' }}>{budget.name}</div>
                        <span className={`badge ${isOverBudget ? 'badge-danger' : 'badge-warning'}`}>
                          {isOverBudget ? 'Over Budget' : 'Alert'}
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className={`progress-fill ${isOverBudget ? 'progress-danger' : 'progress-warning'}`}
                          style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                      </div>
                      <div style={{ 
                        fontSize: '0.875rem', 
                        color: 'var(--text-secondary)',
                        marginTop: '0.25rem'
                      }}>
                        ${budget.spent_amount.toFixed(2)} of ${budget.amount.toFixed(2)} ({percentage.toFixed(0)}%)
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast toast-error">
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