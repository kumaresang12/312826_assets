import { useEffect, useState } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  RefreshCw,
  X,
} from "lucide-react";
import {
  getRecurringExpenses,
  getCategories,
  createRecurringExpense,
  updateRecurringExpense,
  deleteRecurringExpense,
} from "../api-client";
import type {
  RecurringExpense,
  RecurringExpenseCreate,
  Category,
  RecurrenceType,
} from "../types";

export default function RecurringExpenses() {
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<RecurringExpense | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [recResponse, catResponse] = await Promise.all([
        getRecurringExpenses(),
        getCategories(),
      ]);
      setRecurring(recResponse.data);
      setCategories(catResponse.data);
    } catch (error) {
      console.error("Failed to load data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRecurringExpense(id);
      setDeleteConfirm(null);
      loadData();
    } catch (error) {
      console.error("Failed to delete:", error);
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
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getRecurrenceLabel = (rec: RecurringExpense): string => {
    switch (rec.recurrence_type) {
      case "daily":
        return "Every day";
      case "weekly":
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        return `Every ${days[rec.day_of_week ?? 0]}`;
      case "monthly":
        return `Monthly on the ${rec.day_of_month}${getOrdinalSuffix(rec.day_of_month ?? 1)}`;
      default:
        return rec.recurrence_type;
    }
  };

  const getOrdinalSuffix = (n: number): string => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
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

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="page-title">Recurring Expenses</h1>
          <p className="page-subtitle">Manage your regular payments and subscriptions</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />
          Add Recurring
        </button>
      </div>

      {recurring.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <RefreshCw className="empty-state-icon" />
            <h3 className="empty-state-title">No recurring expenses</h3>
            <p className="empty-state-text">
              Set up recurring expenses for subscriptions, bills, and regular payments.
            </p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={18} />
              Add Recurring Expense
            </button>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Frequency</th>
                <th>Next Date</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
                <th style={{ width: "100px" }}></th>
              </tr>
            </thead>
            <tbody>
              {recurring.map((rec) => (
                <tr key={rec.id}>
                  <td style={{ fontWeight: 500 }}>{rec.name}</td>
                  <td>
                    <span
                      className="category-badge"
                      style={{
                        backgroundColor: `${getCategoryColor(rec.category_name)}15`,
                        color: getCategoryColor(rec.category_name),
                      }}
                    >
                      <span
                        className="category-dot"
                        style={{ backgroundColor: getCategoryColor(rec.category_name) }}
                      />
                      {rec.category_name}
                    </span>
                  </td>
                  <td>{getRecurrenceLabel(rec)}</td>
                  <td>{formatDate(rec.next_occurrence_date)}</td>
                  <td className="text-right font-mono" style={{ fontWeight: 500 }}>
                    {formatCurrency(rec.amount)}
                  </td>
                  <td>
                    <span
                      style={{
                        padding: "var(--spacing-1) var(--spacing-2)",
                        borderRadius: "var(--radius-full)",
                        fontSize: "var(--font-size-xs)",
                        fontWeight: 500,
                        backgroundColor: rec.is_active
                          ? "var(--color-success-50)"
                          : "var(--color-gray-100)",
                        color: rec.is_active
                          ? "var(--color-success-600)"
                          : "var(--color-gray-500)",
                      }}
                    >
                      {rec.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn btn-ghost btn-icon sm"
                        onClick={() => {
                          setEditItem(rec);
                          setShowModal(true);
                        }}
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-ghost btn-icon sm"
                        onClick={() => setDeleteConfirm(rec.id)}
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
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <RecurringModal
          recurring={editItem}
          categories={categories}
          onClose={() => {
            setShowModal(false);
            setEditItem(null);
          }}
          onSave={() => {
            setShowModal(false);
            setEditItem(null);
            loadData();
          }}
        />
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Delete Recurring Expense</h3>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete this recurring expense?</p>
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

// Recurring Modal Component
interface RecurringModalProps {
  recurring: RecurringExpense | null;
  categories: Category[];
  onClose: () => void;
  onSave: () => void;
}

interface RecurringForm {
  name: string;
  amount: string;
  category_id: string;
  recurrence_type: RecurrenceType;
  day_of_week: number;
  day_of_month: number;
  start_date: string;
  end_date: string;
  note: string;
  is_active: boolean;
}

function RecurringModal({ recurring, categories, onClose, onSave }: RecurringModalProps) {
  const [form, setForm] = useState<RecurringForm>({
    name: "",
    amount: "",
    category_id: categories[0]?.id || "",
    recurrence_type: "monthly",
    day_of_week: 1,
    day_of_month: 1,
    start_date: new Date().toISOString().split("T")[0],
    end_date: "",
    note: "",
    is_active: true,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (recurring) {
      setForm({
        name: recurring.name,
        amount: recurring.amount,
        category_id: recurring.category_id,
        recurrence_type: recurring.recurrence_type,
        day_of_week: recurring.day_of_week ?? 1,
        day_of_month: recurring.day_of_month ?? 1,
        start_date: recurring.start_date,
        end_date: recurring.end_date || "",
        note: recurring.note || "",
        is_active: recurring.is_active,
      });
    }
  }, [recurring]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    setLoading(true);

    try {
      const data: RecurringExpenseCreate = {
        name: form.name,
        amount: parseFloat(amount.toFixed(2)),
        category_id: form.category_id,
        recurrence_type: form.recurrence_type,
        start_date: form.start_date,
        note: form.note || undefined,
      };

      if (form.recurrence_type === "weekly") {
        data.day_of_week = form.day_of_week;
      }
      if (form.recurrence_type === "monthly") {
        data.day_of_month = form.day_of_month;
      }
      if (form.end_date) {
        data.end_date = form.end_date;
      }

      if (recurring) {
        await updateRecurringExpense(recurring.id, {
          ...data,
          is_active: form.is_active,
        });
      } else {
        await createRecurringExpense(data);
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setLoading(false);
    }
  };

  const weekDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            {recurring ? "Edit Recurring Expense" : "Add Recurring Expense"}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                type="text"
                className="form-input"
                placeholder="e.g., Netflix Subscription"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                maxLength={100}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="rec-amount">
                  Amount
                </label>
                <input
                  id="rec-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rec-category">
                  Category
                </label>
                <select
                  id="rec-category"
                  className="form-select"
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  required
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="recurrence">
                Frequency
              </label>
              <select
                id="recurrence"
                className="form-select"
                value={form.recurrence_type}
                onChange={(e) =>
                  setForm({ ...form, recurrence_type: e.target.value as RecurrenceType })
                }
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            {form.recurrence_type === "weekly" && (
              <div className="form-group">
                <label className="form-label" htmlFor="day-of-week">
                  Day of Week
                </label>
                <select
                  id="day-of-week"
                  className="form-select"
                  value={form.day_of_week}
                  onChange={(e) => setForm({ ...form, day_of_week: parseInt(e.target.value) })}
                >
                  {weekDays.map((day, index) => (
                    <option key={index} value={index}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {form.recurrence_type === "monthly" && (
              <div className="form-group">
                <label className="form-label" htmlFor="day-of-month">
                  Day of Month
                </label>
                <select
                  id="day-of-month"
                  className="form-select"
                  value={form.day_of_month}
                  onChange={(e) => setForm({ ...form, day_of_month: parseInt(e.target.value) })}
                >
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="start-date">
                  Start Date
                </label>
                <input
                  id="start-date"
                  type="date"
                  className="form-input"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="end-date">
                  End Date (optional)
                </label>
                <input
                  id="end-date"
                  type="date"
                  className="form-input"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rec-note">
                Note (optional)
              </label>
              <input
                id="rec-note"
                type="text"
                className="form-input"
                placeholder="Add a note..."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                maxLength={200}
              />
            </div>

            {recurring && (
              <div className="form-group">
                <label className="flex items-center gap-2" style={{ cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <span className="form-label" style={{ margin: 0 }}>
                    Active
                  </span>
                </label>
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving..." : recurring ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
