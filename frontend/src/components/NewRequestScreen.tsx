import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle,
  ArrowLeft,
  Upload,
  X,
  FileText,
  Image,
  File,
} from "lucide-react";
import {
  getCategories,
  getAgents,
  createRequest,
} from "../api-client";
import type {
  User,
  Category,
  Priority,
  ServiceRequestCreate,
} from "../types";

interface NewRequestScreenProps {
  user: User;
}

interface FormData {
  title: string;
  category_id: string;
  sub_category_id: string;
  priority: Priority;
  description: string;
  due_date: string;
  preferred_assignee_id: string;
}

interface FileAttachment {
  id: string;
  file: File;
  name: string;
  size: number;
  type: string;
  preview?: string;
}

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const ESTIMATED_RESPONSE: Record<Priority, string> = {
  low: "Within 72 hours",
  medium: "Within 24 hours",
  high: "Within 8 hours",
  critical: "Within 4 hours",
};

export default function NewRequestScreen({ user }: NewRequestScreenProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<{
    ticketId: string;
    title: string;
    priority: Priority;
    requestId: string;
  } | null>(null);

  const [formData, setFormData] = useState<FormData>({
    title: "",
    category_id: "",
    sub_category_id: "",
    priority: "medium",
    description: "",
    due_date: "",
    preferred_assignee_id: "",
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);

  // Get subcategories based on selected category
  const selectedCategory = categories.find((c) => c.id === formData.category_id);
  const subCategories = selectedCategory?.sub_categories || [];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesData, agentsData] = await Promise.all([
          getCategories(),
          user.role === "admin" ? getAgents() : Promise.resolve([]),
        ]);
        setCategories(categoriesData);
        setAgents(agentsData);
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user.role]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear sub_category when category changes
    if (name === "category_id") {
      setFormData((prev) => ({ ...prev, sub_category_id: "" }));
    }

    // Clear error when field is updated
    if (errors[name as keyof FormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newAttachments: FileAttachment[] = [];

    Array.from(files).forEach((file) => {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert(`File "${file.name}" is too large. Maximum size is 10MB.`);
        return;
      }

      const attachment: FileAttachment = {
        id: crypto.randomUUID(),
        file,
        name: file.name,
        size: file.size,
        type: file.type,
      };

      // Create preview for images
      if (file.type.startsWith("image/")) {
        attachment.preview = URL.createObjectURL(file);
      }

      newAttachments.push(attachment);
    });

    setAttachments((prev) => [...prev, ...newAttachments]);

    // Reset input
    e.target.value = "";
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const attachment = prev.find((a) => a.id === id);
      if (attachment?.preview) {
        URL.revokeObjectURL(attachment.preview);
      }
      return prev.filter((a) => a.id !== id);
    });
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) return <Image size={20} />;
    if (type.includes("pdf") || type.includes("document")) return <FileText size={20} />;
    return <File size={20} />;
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.length > 200) {
      newErrors.title = "Title must be less than 200 characters";
    }

    if (!formData.category_id) {
      newErrors.category_id = "Category is required";
    }

    if (subCategories.length > 0 && !formData.sub_category_id) {
      newErrors.sub_category_id = "Sub-category is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    } else if (formData.description.length > 5000) {
      newErrors.description = "Description must be less than 5000 characters";
    }

    if (formData.due_date) {
      const dueDate = new Date(formData.due_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (dueDate < today) {
        newErrors.due_date = "Due date cannot be in the past";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const requestData: ServiceRequestCreate = {
        title: formData.title.trim(),
        category_id: formData.category_id,
        sub_category_id: formData.sub_category_id || null,
        priority: formData.priority,
        description: formData.description.trim(),
        due_date: formData.due_date || null,
        preferred_assignee_id: formData.preferred_assignee_id || null,
      };

      const result = await createRequest(requestData, user.id);

      setSubmitSuccess({
        ticketId: result.ticket_id,
        title: result.title,
        priority: result.priority,
        requestId: result.id,
      });
    } catch (error) {
      console.error("Failed to create request:", error);
      alert("Failed to create request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      category_id: "",
      sub_category_id: "",
      priority: "medium",
      description: "",
      due_date: "",
      preferred_assignee_id: "",
    });
    setAttachments([]);
    setErrors({});
    setSubmitSuccess(null);
  };

  // Get minimum date for date picker (today)
  const getMinDate = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-body">
          <div className="skeleton skeleton-text medium" />
          <div className="skeleton skeleton-text short" style={{ marginTop: "var(--spacing-4)" }} />
          <div className="skeleton" style={{ height: 200, marginTop: "var(--spacing-4)" }} />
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
            Your service request has been created and assigned a ticket number.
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
              <span className="success-detail-label">Estimated Response</span>
              <span className="success-detail-value">
                {ESTIMATED_RESPONSE[submitSuccess.priority]}
              </span>
            </div>
          </div>

          <div className="success-actions">
            <Link
              to={`/requests/${submitSuccess.requestId}`}
              className="btn btn-primary"
            >
              View Request
            </Link>
            <button className="btn btn-secondary" onClick={resetForm}>
              Submit Another
            </button>
            <Link to="/" className="btn btn-ghost">
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
          <Link to="/requests" className="btn btn-ghost btn-icon">
            <ArrowLeft />
          </Link>
          <h2 className="card-title">Submit New Request</h2>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card-body">
          <div className="form-row">
            {/* Title */}
            <div className="form-group" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="title" className="form-label required">
                Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                className={`form-input ${errors.title ? "error" : ""}`}
                placeholder="Brief summary of your request"
                value={formData.title}
                onChange={handleInputChange}
                maxLength={200}
              />
              {errors.title && <p className="form-error">{errors.title}</p>}
              <p className="form-hint">{formData.title.length}/200 characters</p>
            </div>

            {/* Category */}
            <div className="form-group">
              <label htmlFor="category_id" className="form-label required">
                Category
              </label>
              <select
                id="category_id"
                name="category_id"
                className={`form-select ${errors.category_id ? "error" : ""}`}
                value={formData.category_id}
                onChange={handleInputChange}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {errors.category_id && <p className="form-error">{errors.category_id}</p>}
            </div>

            {/* Sub-Category */}
            <div className="form-group">
              <label htmlFor="sub_category_id" className="form-label required">
                Sub-Category
              </label>
              <select
                id="sub_category_id"
                name="sub_category_id"
                className={`form-select ${errors.sub_category_id ? "error" : ""}`}
                value={formData.sub_category_id}
                onChange={handleInputChange}
                disabled={!formData.category_id || subCategories.length === 0}
              >
                <option value="">
                  {!formData.category_id
                    ? "Select a category first"
                    : subCategories.length === 0
                    ? "No sub-categories available"
                    : "Select a sub-category"}
                </option>
                {subCategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
              {errors.sub_category_id && (
                <p className="form-error">{errors.sub_category_id}</p>
              )}
            </div>

            {/* Priority */}
            <div className="form-group">
              <label htmlFor="priority" className="form-label required">
                Priority
              </label>
              <select
                id="priority"
                name="priority"
                className="form-select"
                value={formData.priority}
                onChange={handleInputChange}
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="form-hint">
                Estimated response: {ESTIMATED_RESPONSE[formData.priority]}
              </p>
            </div>

            {/* Due Date */}
            <div className="form-group">
              <label htmlFor="due_date" className="form-label">
                Due Date (Optional)
              </label>
              <input
                type="date"
                id="due_date"
                name="due_date"
                className={`form-input ${errors.due_date ? "error" : ""}`}
                value={formData.due_date}
                onChange={handleInputChange}
                min={getMinDate()}
              />
              {errors.due_date && <p className="form-error">{errors.due_date}</p>}
            </div>

            {/* Preferred Assignee (Admin only) */}
            {user.role === "admin" && (
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label htmlFor="preferred_assignee_id" className="form-label">
                  Preferred Assignee (Optional)
                </label>
                <select
                  id="preferred_assignee_id"
                  name="preferred_assignee_id"
                  className="form-select"
                  value={formData.preferred_assignee_id}
                  onChange={handleInputChange}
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

            {/* Description */}
            <div className="form-group" style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="description" className="form-label required">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                className={`form-textarea ${errors.description ? "error" : ""}`}
                placeholder="Please provide detailed information about your request..."
                value={formData.description}
                onChange={handleInputChange}
                maxLength={5000}
                style={{ minHeight: 150 }}
              />
              {errors.description && (
                <p className="form-error">{errors.description}</p>
              )}
              <p className="form-hint">
                {formData.description.length}/5000 characters
              </p>
            </div>

            {/* File Attachments */}
            <div className="form-group" style={{ gridColumn: "1 / -1" }}>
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
                  id="file-upload"
                  multiple
                  onChange={handleFileUpload}
                  style={{ display: "none" }}
                />
                <label
                  htmlFor="file-upload"
                  style={{
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "var(--spacing-2)",
                  }}
                >
                  <Upload size={32} style={{ color: "var(--text-tertiary)" }} />
                  <span style={{ fontSize: "var(--font-size-sm)", color: "var(--text-secondary)" }}>
                    Click to upload or drag and drop
                  </span>
                  <span
                    style={{
                      fontSize: "var(--font-size-xs)",
                      color: "var(--text-tertiary)",
                    }}
                  >
                    Max file size: 10MB
                  </span>
                </label>
              </div>

              {/* Attachment List */}
              {attachments.length > 0 && (
                <div
                  style={{
                    marginTop: "var(--spacing-3)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--spacing-2)",
                  }}
                >
                  {attachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--spacing-3)",
                        padding: "var(--spacing-3)",
                        background: "var(--bg-primary)",
                        border: "1px solid var(--border-light)",
                        borderRadius: "var(--radius-lg)",
                      }}
                    >
                      {attachment.preview ? (
                        <img
                          src={attachment.preview}
                          alt={attachment.name}
                          style={{
                            width: 40,
                            height: 40,
                            objectFit: "cover",
                            borderRadius: "var(--radius-md)",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            background: "var(--bg-secondary)",
                            borderRadius: "var(--radius-md)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "var(--text-tertiary)",
                          }}
                        >
                          {getFileIcon(attachment.type)}
                        </div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          className="text-truncate"
                          style={{
                            fontSize: "var(--font-size-sm)",
                            fontWeight: "var(--font-weight-medium)",
                          }}
                        >
                          {attachment.name}
                        </div>
                        <div
                          style={{
                            fontSize: "var(--font-size-xs)",
                            color: "var(--text-tertiary)",
                          }}
                        >
                          {formatFileSize(attachment.size)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAttachment(attachment.id)}
                        className="btn btn-ghost btn-icon btn-sm"
                        style={{ color: "var(--color-error-600)" }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="card-footer">
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--spacing-3)" }}>
            <Link to="/requests" className="btn btn-ghost">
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
  );
}
