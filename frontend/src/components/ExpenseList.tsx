import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Edit2,
  Trash2,
  Plus,
  Receipt,
} from "lucide-react";
import { getExpenses, getCategories, deleteExpense } from "../api-client";
import type { Expense, Category, ExpenseFilters, PaginationInfo } from "../types";

interface ExpenseListProps {
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  refreshTrigger: number;
}

export default function ExpenseList({
  onAddExpense,
  onEditExpense,
  refreshTrigger,
}: ExpenseListProps) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: 20,
    total_pages: 0,
  });
  const [filters, setFilters] = useState<ExpenseFilters>({
    sort_by: "date",
    sort_order: "desc",
    page: 1,
    limit: 20,
  });
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [filters, refreshTrigger]);

  const loadCategories = async () => {
    try {
      const response = await getCategories();
      setCategories(response.data);
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  };

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const response = await getExpenses(filters);
      setExpenses(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load expenses:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (column: "date" | "amount") => {
    setFilters((prev) => ({
      ...prev,
      sort_by: column,
      sort_order:
        prev.sort_by === column && prev.sort_order === "desc" ? "asc" : "desc",
      page: 1,
    }));
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteExpense(id);
      setDeleteConfirm(null);
      loadExpenses();
    } catch (error) {
      console.error("Failed to delete expense:", error);
    }
  };

  const formatCurrency = (amount: string): string => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(parseFloat(amount));
  };

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getCategoryColor = (categoryName: string): string => {
    const colors: Record<string, string> = {
      "Food & Dining": "#ef4444",
      Transportation: "#3b82f6",
      Shopping: "#8b5cf6",
      Entertainment: "#ec4899",
      "Bills & Utilities": "#f59e0b",
      Healthcare: "#10b981",
      "Personal Care": "#06b6d4",
      Other: "#6b7280",
    };
    return colors[categoryName] || "#6b7280";
  };

  const SortIcon = ({ column }: { column: "date" | "amount" }) => {
    if (filters.sort_by !== column) return null;
    return filters.sort_order === "desc" ? (
      <ChevronDown size={14} />
    ) : (
      <ChevronUp size={14} />
    );
  };

  return (
    <div>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-subtitle">View and manage your expenses</p>
        </div>
        <button className="btn btn-primary" onClick={onAddExpense}>
          <Plus size={18} />
          Add Expense
        </button>
      </div>

      {/* Filters */}
      <div className="filters">
        <div className="filter-group">
          <label className="filter-label">From Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_from || ""}
            onChange={(e) =>
              setFilters({ ...filters, date_from: e.target.value || undefined, page: 1 })
            }
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">To Date</label>
          <input
            type="date"
            className="filter-input"
            value={filters.date_to || ""}
            onChange={(e) =>
              setFilters({ ...filters, date_to: e.target.value || undefined, page: 1 })
            }
          />
        </div>
        <div className="filter-group">
          <label className="filter-label">Category</label>
          <select
            className="filter-input"
            value={filters.category_id || ""}
            onChange={(e) =>
              setFilters({
                ...filters,
                category_id: e.target.value || undefined,
                page: 1,
              })
            }
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading">
          <div className="spinner" />
        </div>
      ) : expenses.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Receipt className="empty-state-icon" />
            <h3 className="empty-state-title">No expenses yet</h3>
            <p className="empty-state-text">
              Start tracking your spending by adding your first expense.
            </p>
            <button className="btn btn-primary" onClick={onAddExpense}>
              <Plus size={18} />
              Add Expense
            </button>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th
                  className="sortable"
                  onClick={() => handleSort("date")}
                  style={{ width: "140px" }}
                >
                  <span className="flex items-center gap-2">
                    Date
                    <SortIcon column="date" />
                  </span>
                </th>
                <th>Category</th>
                <th>Note</th>
                <th
                  className="sortable text-right"
                  onClick={() => handleSort("amount")}
                  style={{ width: "140px" }}
                >
                  <span
                    className="flex items-center gap-2"
                    style={{ justifyContent: "flex-end" }}
                  >
                    Amount
                    <SortIcon column="amount" />
                  </span>
                </th>
                <th style={{ width: "100px" }}></th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id}>
                  <td>{formatDate(expense.date)}</td>
                  <td>
                    <span
                      className="category-badge"
                      style={{
                        backgroundColor: `${getCategoryColor(expense.category_name)}15`,
                        color: getCategoryColor(expense.category_name),
                      }}
                    >
                      <span
                        className="category-dot"
                        style={{
                          backgroundColor: getCategoryColor(expense.category_name),
                        }}
                      />
                      {expense.category_name}
                    </span>
                  </td>
                  <td>
                    <span className="truncate" style={{ maxWidth: "300px", display: "block" }}>
                      {expense.note || "—"}
                    </span>
                  </td>
                  <td className="text-right font-mono" style={{ fontWeight: 500 }}>
                    {formatCurrency(expense.amount)}
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-ghost btn-icon sm"
                        onClick={() => onEditExpense(expense)}
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon sm"
                        onClick={() => setDeleteConfirm(expense.id)}
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="pagination">
            <div className="pagination-info">
              Showing {(pagination.page - 1) * pagination.limit + 1} to{" "}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
              {pagination.total} entries
            </div>
            <div className="pagination-buttons">
              <button
                className="btn btn-secondary btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <button
                className="btn btn-secondary btn-sm"
                disabled={pagination.page >= pagination.total_pages}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Delete Expense</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete this expense? This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
