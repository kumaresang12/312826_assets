import { useEffect, useState, useRef } from "react";
import { X } from "lucide-react";
import { getCategories, createExpense, updateExpense } from "../api-client";
import type { Expense, ExpenseCreate, Category } from "../types";

interface ExpenseModalProps {
  expense: Expense | null;
  onClose: () => void;
  onSave: () => void;
}

interface ExpenseForm {
  amount: string;
  category_id: string;
  date: string;
  note: string;
}

export default function ExpenseModal({ expense, onClose, onSave }: ExpenseModalProps) {
  const amountRef = useRef<HTMLInputElement>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<ExpenseForm>({
    amount: "",
    category_id: "",
    date: new Date().toISOString().split("T")[0],
    note: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (expense) {
      setForm({
        amount: expense.amount,
        category_id: expense.category_id,
        date: expense.date,
        note: expense.note || "",
      });
    }
  }, [expense]);

  useEffect(() => {
    // Auto-focus amount field
    if (amountRef.current && !expense) {
      amountRef.current.focus();
    }
  }, [expense]);

  const loadCategories = async () => {
    try {
      const response = await getCategories();
      setCategories(response.data);
      if (!expense && response.data.length > 0) {
        setForm((prev) => ({ ...prev, category_id: response.data[0].id }));
      }
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) {
      setError("Please enter a valid amount greater than 0");
      return;
    }

    if (!form.category_id) {
      setError("Please select a category");
      return;
    }

    setLoading(true);

    try {
      const data: ExpenseCreate = {
        amount: parseFloat(amount.toFixed(2)),
        category_id: form.category_id,
        date: form.date,
        note: form.note || undefined,
      };

      if (expense) {
        await updateExpense(expense.id, data);
      } else {
        await createExpense(data);
      }

      onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save expense");
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (categoryId: string): string => {
    const category = categories.find((c) => c.id === categoryId);
    return category?.color || "#6b7280";
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{expense ? "Edit Expense" : "Add Expense"}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="alert alert-error">{error}</div>}

            <div className="form-group">
              <label className="form-label" htmlFor="amount">
                Amount
              </label>
              <div style={{ position: "relative" }}>
                <span
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--color-gray-500)",
                    fontSize: "var(--font-size-lg)",
                  }}
                >
                  $
                </span>
                <input
                  ref={amountRef}
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  style={{
                    paddingLeft: "28px",
                    fontSize: "var(--font-size-xl)",
                    fontWeight: "500",
                  }}
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                className="form-select"
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                required
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {form.category_id && (
                <div
                  style={{
                    width: "100%",
                    height: "4px",
                    borderRadius: "2px",
                    marginTop: "var(--spacing-2)",
                    backgroundColor: getCategoryColor(form.category_id),
                  }}
                />
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="date">
                Date
              </label>
              <input
                id="date"
                type="date"
                className="form-input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="note">
                Note (optional)
              </label>
              <textarea
                id="note"
                className="form-textarea"
                rows={2}
                maxLength={200}
                placeholder="Add a note..."
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
              <small
                style={{
                  fontSize: "var(--font-size-xs)",
                  color: "var(--color-gray-400)",
                }}
              >
                {form.note.length}/200 characters
              </small>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Saving..." : expense ? "Update" : "Add Expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
