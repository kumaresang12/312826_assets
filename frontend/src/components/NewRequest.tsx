import { useState, useEffect, FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle,
  Home,
  Plus,
  ArrowLeft,
  Paperclip,
  X,
  AlertCircle,
} from "lucide-react";
import { getCategories, getAgents, createRequest } from "../api-client";
import type {
  User,
  Category,
  Priority,
  ServiceRequestCreate,
} from "../types";

interface NewRequestProps {
  user: User;
}

interface FormData extends ServiceRequestCreate {
  attachments: File[];
}

interface FormErrors {
  title?: string;
  category_id?: string;
  sub_category_id?: string;
  description?: string;
  general?: string;
}

export default function NewRequest({ user }: NewRequestProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<{
    ticketId: string;
    title: string;
    priority: Priority;
  } | null>(null);

  const [formData, setFormData] = useState<FormData>({
    title: "",
    category_id: "",
    sub_category_id: null,
    priority: "medium",
    description: "",
    due_date: null,
    preferred_assignee_id: null,
    attachments: [],
  });

  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, agentsData] = await Promise.all([
          getCategories(),
          getAgents(),
        ]);
        setCategories(cats);
        setAgents(agentsData);
      } catch (error) {
        console.error("Failed to fetch form data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const selectedCategory = categories.find(
    (c) => c.id === formData.category_id
  );

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.length > 200) {
      newErrors.title = "Title must be less than 200 characters";
    }

    if (!formData.category_id) {
      newErrors.category_id = "Category is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    } else if (formData.description.length > 5000) {
      newErrors.description = "Description must be less than 5000 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const result = await createRequest(
        {
          title: formData.title,
          category_id: formData.category_id,
          sub_category_id: formData.sub_category_id,
          priority: formData.priority,
          description: formData.description,
          due_date: formData.due_date,
          preferred_assignee_id: formData.preferred_assignee_id,
        },
        user.id
      );

      setSubmitSuccess({
        ticketId: result.ticket_id,
        title: result.title,
        priority: result.priority,
      });
    } catch (error) {
      setErrors({
        general:
          error instanceof Error
            ? error.message
            : "Failed to submit request. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const validFiles = Array.from(files).filter((file) => {
        // Max 10MB per file
        return file.size <= 10 * 1024 * 1024;
      });
      setFormData({
        ...formData,
        attachments: [...formData.attachments, ...validFiles],
      });
    }
  };

  const removeFile = (index: number) => {
    const newAttachments = [...formData.attachments];
    newAttachments.splice(index, 1);
    setFormData({ ...formData, attachments: newAttachments });
  };

  const getEstimatedResponse = (priority: Priority) => {
    const times = {
      critical: "1 hour",
      high: "4 hours",
      medium: "8 hours",
      low: "24 hours",
    };
    return times[priority];
  };

  const resetForm = () => {
    setFormData({
      title: "",
      category_id: "",
      sub_category_id: null,
      priority: "medium",
      description: "",
      due_date: null,
      preferred_assignee_id: null,
      attachments: [],
    });
    setSubmitSuccess(null);
    setErrors({});
  };

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton skeleton-text" style={{ width: "60%" }} />
          <div className="skeleton skeleton-text" style={{ width: "80%" }} />
          <div className="skeleton skeleton-text" style={{ width: "40%" }} />
        </div>
      </div>
    );
  }

  // Success State
  if (submitSuccess) {
    return (
      <div className="card">
        <div className="success-state">
          <div className="success-icon">
            <CheckCircle />
          </div>
          <h2 className="success-title">Request Submitted Successfully!</h2>
          <p className="success-message">
            Your request has been created and assigned a ticket ID.
          </p>

          <div className="success-details">
            <div className="success-detail-item">
              <span className="success-detail-label">Ticket ID</span>
              <span className="success-detail-value">{submitSuccess.ticketId}</span>
            </div>
            <div className="success-detail-item">
              <span className="success-detail-label">Title</span>
              <span className="success-detail-value">{submitSuccess.title}</span>
            </div>
            <div className="success-detail-item">
              <span className="success-detail-label">Expected Response</span>
              <span className="success-detail-value">
                Within {getEstimatedResponse(submitSuccess.priority)}
              </span>
            </div>
          </div>

          <div className="success-actions">
            <Link
              to={`/requests/${submitSuccess.ticketId}`}
              className="btn btn-primary"
            >
              View Request
            </Link>
            <button className="btn btn-secondary" onClick={resetForm}>
              <Plus size={18} />
              Submit Another
            </button>
            <Link to="/" className="btn btn-ghost">
              <Home size={18} />
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <Link to="/" className="btn btn-ghost btn-sm">
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Submit New Request</h2>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="card-body">
            {errors.general && (
              <div
                className="login-error"
                style={{ marginBottom: "var(--spacing-4)" }}
              >
                <AlertCircle
                  size={18}
                  style={{ display: "inline", marginRight: "var(--spacing-2)" }}
                />
                {errors.general}
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="title" className="form-label required">
                  Title
                </label>
                <input
                  id="title"
                  type="text"
                  className={`form-input ${errors.title ? "error" : ""}`}
                  placeholder="Brief summary of your request"
                  maxLength={200}
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  disabled={isSubmitting}
                />
                {errors.title && <p className="form-error">{errors.title}</p>}
                <p className="form-hint">
                  {formData.title.length}/200 characters
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="priority" className="form-label required">
                  Priority
                </label>
                <select
                  id="priority"
                  className="form-select"
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      priority: e.target.value as Priority,
                    })
                  }
                  disabled={isSubmitting}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="category" className="form-label required">
                  Category
                </label>
                <select
                  id="category"
                  className={`form-select ${errors.category_id ? "error" : ""}`}
                  value={formData.category_id}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      category_id: e.target.value,
                      sub_category_id: null,
                    })
                  }
                  disabled={isSubmitting}
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
                {errors.category_id && (
                  <p className="form-error">{errors.category_id}</p>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="subcategory" className="form-label">
                  Sub-category
                </label>
                <select
                  id="subcategory"
                  className="form-select"
                  value={formData.sub_category_id || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      sub_category_id: e.target.value || null,
                    })
                  }
                  disabled={isSubmitting || !selectedCategory}
                >
                  <option value="">Select a sub-category</option>
                  {selectedCategory?.sub_categories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description" className="form-label required">
                Description
              </label>
              <textarea
                id="description"
                className={`form-textarea ${errors.description ? "error" : ""}`}
                placeholder="Provide detailed information about your request..."
                maxLength={5000}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                disabled={isSubmitting}
                rows={6}
              />
              {errors.description && (
                <p className="form-error">{errors.description}</p>
              )}
              <p className="form-hint">
                {formData.description.length}/5000 characters
              </p>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="duedate" className="form-label">
                  Due Date (Optional)
                </label>
                <input
                  id="duedate"
                  type="date"
                  className="form-input"
                  min={new Date().toISOString().split("T")[0]}
                  value={formData.due_date || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      due_date: e.target.value || null,
                    })
                  }
                  disabled={isSubmitting}
                />
              </div>

              {user.role === "admin" && (
                <div className="form-group">
                  <label htmlFor="assignee" className="form-label">
                    Preferred Assignee
                  </label>
                  <select
                    id="assignee"
                    className="form-select"
                    value={formData.preferred_assignee_id || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        preferred_assignee_id: e.target.value || null,
                      })
                    }
                    disabled={isSubmitting}
                  >
                    <option value="">Auto-assign</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Attachments (Optional)</label>
              <div
                style={{
                  border: "2px dashed var(--border-medium)",
                  borderRadius: "var(--radius-lg)",
                  padding: "var(--spacing-6)",
                  textAlign: "center",
                  background: "var(--bg-secondary)",
                }}
              >
                <input
                  type="file"
                  id="attachments"
                  multiple
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                  disabled={isSubmitting}
                />
                <label
                  htmlFor="attachments"
                  style={{ cursor: "pointer", color: "var(--color-primary-600)" }}
                >
                  <Paperclip
                    size={24}
                    style={{ marginBottom: "var(--spacing-2)" }}
                  />
                  <div>
                    <strong>Click to upload</strong> or drag and drop
                  </div>
                  <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-tertiary)" }}>
                    Max 10MB per file
                  </div>
                </label>
              </div>

              {formData.attachments.length > 0 && (
                <div style={{ marginTop: "var(--spacing-3)" }}>
                  {formData.attachments.map((file, index) => (
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "var(--spacing-2) var(--spacing-3)",
                        background: "var(--bg-secondary)",
                        borderRadius: "var(--radius-md)",
                        marginBottom: "var(--spacing-2)",
                      }}
                    >
                      <span style={{ fontSize: "var(--font-size-sm)" }}>
                        {file.name}
                        <span style={{ color: "var(--text-tertiary)", marginLeft: "var(--spacing-2)" }}>
                          ({(file.size / 1024).toFixed(1)} KB)
                        </span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        onClick={() => removeFile(index)}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card-footer">
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--spacing-3)" }}>
              <Link to="/" className="btn btn-secondary">
                Cancel
              </Link>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="loading-spinner" />
                    Submitting...
                  </>
                ) : (
                  "Submit Request"
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
