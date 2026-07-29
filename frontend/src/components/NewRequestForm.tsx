import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { getCategories, getAgents, createRequest } from "../api-client";
import type {
  User,
  Category,
  Priority,
  RequestCreate,
} from "../types";

interface NewRequestFormProps {
  user: User;
}

interface FormData {
  title: string;
  description: string;
  category_id: string;
  subcategory_id: string;
  priority: Priority;
  due_date: string;
  assignee_id: string;
}

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: "low", label: "Low", color: "var(--color-primary-500)" },
  { value: "medium", label: "Medium", color: "var(--color-warning-500)" },
  { value: "high", label: "High", color: "var(--color-warning-600)" },
  { value: "critical", label: "Critical", color: "var(--color-error-500)" },
];

export default function NewRequestForm({ user }: NewRequestFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<{ ticketId: string; requestId: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [form, setForm] = useState<FormData>({
    title: "",
    description: "",
    category_id: "",
    subcategory_id: "",
    priority: "medium",
    due_date: "",
    assignee_id: "",
  });

  const canSetPriority = user.role === "agent" || user.role === "admin";
  const canSetAssignee = user.role === "agent" || user.role === "admin";

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesData, agentsData] = await Promise.all([
          getCategories(true),
          canSetAssignee ? getAgents() : Promise.resolve([]),
        ]);
        setCategories(categoriesData);
        setAgents(agentsData);
      } catch (error) {
        console.error("Failed to fetch form data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [canSetAssignee]);

  const selectedCategory = categories.find((c) => c.id === form.category_id);
  const subcategories = selectedCategory?.subcategories?.filter((s) => s.is_active) || [];

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.title.trim()) {
      newErrors.title = "Title is required";
    } else if (form.title.length < 5) {
      newErrors.title = "Title must be at least 5 characters";
    } else if (form.title.length > 100) {
      newErrors.title = "Title cannot exceed 100 characters";
    }

    if (!form.category_id) {
      newErrors.category_id = "Category is required";
    }

    if (!form.subcategory_id && subcategories.length > 0) {
      newErrors.subcategory_id = "Sub-category is required";
    }

    if (!form.description.trim()) {
      newErrors.description = "Description is required";
    } else if (form.description.length < 20) {
      newErrors.description = "Description must be at least 20 characters";
    } else if (form.description.length > 2000) {
      newErrors.description = "Description cannot exceed 2000 characters";
    }

    if (form.due_date) {
      const dueDate = new Date(form.due_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (dueDate < today) {
        newErrors.due_date = "Due date must be in the future";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const updates: Partial<FormData> = { [name]: value };
      
      // Clear subcategory when category changes
      if (name === "category_id") {
        updates.subcategory_id = "";
      }
      
      return { ...prev, ...updates };
    });
    
    // Clear error on change
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);

    try {
      const requestData: RequestCreate = {
        title: form.title.trim(),
        description: form.description.trim(),
        category_id: form.category_id,
        subcategory_id: form.subcategory_id || undefined,
        priority: form.priority,
        due_date: form.due_date || undefined,
        assignee_id: form.assignee_id || undefined,
      };

      const result = await createRequest(requestData, user.id);
      setSuccess({ ticketId: result.ticket_id, requestId: result.id });
    } catch (error) {
      console.error("Failed to create request:", error);
      setErrors({ submit: "Failed to submit request. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNewRequest = () => {
    setSuccess(null);
    setForm({
      title: "",
      description: "",
      category_id: "",
      subcategory_id: "",
      priority: "medium",
      due_date: "",
      assignee_id: "",
    });
    setErrors({});
  };

  if (loading) {
    return (
      <div className="loading-overlay" style={{ position: "relative", minHeight: 400 }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="card" style={{ maxWidth: 600, margin: "0 auto", textAlign: "center" }}>
        <div className="card-body" style={{ padding: "var(--spacing-12)" }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              background: "var(--color-success-100)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto var(--spacing-6)",
            }}
          >
            <CheckCircle size={40} color="var(--color-success-600)" />
          </div>
          <h2 style={{ marginBottom: "var(--spacing-2)" }}>Request Submitted!</h2>
          <p className="text-muted" style={{ marginBottom: "var(--spacing-6)" }}>
            Your service request has been successfully submitted.
          </p>

          <div
            style={{
              background: "var(--color-slate-50)",
              borderRadius: "var(--radius-lg)",
              padding: "var(--spacing-4)",
              marginBottom: "var(--spacing-6)",
            }}
          >
            <div className="text-sm text-muted">Ticket ID</div>
            <div style={{ fontSize: "var(--font-size-xl)", fontWeight: 600 }}>
              {success.ticketId}
            </div>
          </div>

          <div style={{ display: "flex", gap: "var(--spacing-3)", justifyContent: "center" }}>
            <button className="btn btn-secondary" onClick={handleNewRequest}>
              Submit Another Request
            </button>
            <Link to={`/requests/${success.requestId}`} className="btn btn-primary">
              View Request Details
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)" }}>
          <Link to="/" className="btn btn-icon btn-ghost">
            <ArrowLeft />
          </Link>
          <div>
            <h1 className="page-title">New Service Request</h1>
            <p className="page-subtitle">
              Fill in the details below to submit a new request
            </p>
          </div>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 800 }}>
        <form onSubmit={handleSubmit}>
          <div className="card-body">
            {errors.submit && (
              <div className="login-error" style={{ marginBottom: "var(--spacing-4)" }}>
                {errors.submit}
              </div>
            )}

            <div className="form-group">
              <label className="form-label required" htmlFor="title">
                Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                className={`form-input ${errors.title ? "error" : ""}`}
                placeholder="Brief description of your request"
                value={form.title}
                onChange={handleChange}
                maxLength={100}
              />
              {errors.title ? (
                <div className="form-error">{errors.title}</div>
              ) : (
                <div className="form-hint">{form.title.length}/100 characters</div>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label required" htmlFor="category_id">
                  Category
                </label>
                <select
                  id="category_id"
                  name="category_id"
                  className={`form-select ${errors.category_id ? "error" : ""}`}
                  value={form.category_id}
                  onChange={handleChange}
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {errors.category_id && (
                  <div className="form-error">{errors.category_id}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label required" htmlFor="subcategory_id">
                  Sub-category
                </label>
                <select
                  id="subcategory_id"
                  name="subcategory_id"
                  className={`form-select ${errors.subcategory_id ? "error" : ""}`}
                  value={form.subcategory_id}
                  onChange={handleChange}
                  disabled={!form.category_id || subcategories.length === 0}
                >
                  <option value="">
                    {!form.category_id
                      ? "Select a category first"
                      : subcategories.length === 0
                      ? "No sub-categories"
                      : "Select a sub-category"}
                  </option>
                  {subcategories.map((subcategory) => (
                    <option key={subcategory.id} value={subcategory.id}>
                      {subcategory.name}
                    </option>
                  ))}
                </select>
                {errors.subcategory_id && (
                  <div className="form-error">{errors.subcategory_id}</div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <div className="radio-group">
                {PRIORITY_OPTIONS.map((option) => (
                  <label key={option.value} className="radio-option">
                    <input
                      type="radio"
                      name="priority"
                      className="radio"
                      value={option.value}
                      checked={form.priority === option.value}
                      onChange={handleChange}
                      disabled={!canSetPriority}
                    />
                    <span
                      className="radio-label"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-2)",
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: option.color,
                        }}
                      />
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
              {!canSetPriority && (
                <div className="form-hint">
                  Only agents and admins can change priority
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label required" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                className={`form-textarea ${errors.description ? "error" : ""}`}
                placeholder="Provide detailed information about your request..."
                value={form.description}
                onChange={handleChange}
                maxLength={2000}
                rows={6}
              />
              {errors.description ? (
                <div className="form-error">{errors.description}</div>
              ) : (
                <div className="form-hint">{form.description.length}/2000 characters</div>
              )}
            </div>

            {canSetAssignee && (
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="assignee_id">
                    Assign To
                  </label>
                  <select
                    id="assignee_id"
                    name="assignee_id"
                    className="form-select"
                    value={form.assignee_id}
                    onChange={handleChange}
                  >
                    <option value="">Unassigned</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.first_name} {agent.last_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="due_date">
                    Due Date
                  </label>
                  <input
                    type="date"
                    id="due_date"
                    name="due_date"
                    className={`form-input ${errors.due_date ? "error" : ""}`}
                    value={form.due_date}
                    onChange={handleChange}
                    min={new Date().toISOString().split("T")[0]}
                  />
                  {errors.due_date && (
                    <div className="form-error">{errors.due_date}</div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="form-actions" style={{ padding: "var(--spacing-4) var(--spacing-6)" }}>
            <Link to="/" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="loading-spinner" size={18} />
                  Submitting...
                </>
              ) : (
                "Submit Request"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
