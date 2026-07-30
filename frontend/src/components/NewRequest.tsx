import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, AlertCircle, Upload } from "lucide-react";
import { createRequest, getCategories } from "../api-client";
import { CategoryWithChildren, RequestCreate, RequestPriority, User } from "../types";

interface NewRequestProps {
  user: User;
}

const PRIORITIES: { value: RequestPriority; label: string; description: string }[] = [
  { value: "low", label: "Low", description: "Non-urgent issues" },
  { value: "medium", label: "Medium", description: "Normal priority" },
  { value: "high", label: "High", description: "Important issues" },
  { value: "critical", label: "Critical", description: "Business critical" },
];

export default function NewRequest({ user }: NewRequestProps) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<CategoryWithChildren[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ ticketId: string; requestId: string } | null>(null);

  const [formData, setFormData] = useState<{
    title: string;
    description: string;
    category_id: string;
    subcategory_id: string;
    priority: RequestPriority;
  }>({
    title: "",
    description: "",
    category_id: "",
    subcategory_id: "",
    priority: "medium",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  };

  const selectedCategory = categories.find((c) => c.id === formData.category_id);
  const subcategories = selectedCategory?.children || [];

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title || formData.title.length < 10) {
      newErrors.title = "Title must be at least 10 characters";
    }
    if (!formData.description || formData.description.length < 50) {
      newErrors.description = "Description must be at least 50 characters";
    }
    if (!formData.category_id) {
      newErrors.category_id = "Please select a category";
    }
    if (subcategories.length > 0 && !formData.subcategory_id) {
      newErrors.subcategory_id = "Please select a subcategory";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validate()) {
      return;
    }

    setIsLoading(true);
    try {
      const requestData: RequestCreate = {
        title: formData.title,
        description: formData.description,
        category_id: formData.category_id,
        priority: formData.priority,
      };

      if (formData.subcategory_id) {
        requestData.subcategory_id = formData.subcategory_id;
      }

      const result = await createRequest(requestData, user.id);
      setSuccess({ ticketId: result.ticket_id, requestId: result.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create request");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      // Reset subcategory when category changes
      ...(name === "category_id" ? { subcategory_id: "" } : {}),
    }));
    // Clear error when field is edited
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  if (success) {
    return (
      <div className="card" style={{ maxWidth: 600, margin: "0 auto" }}>
        <div className="card-body" style={{ textAlign: "center", padding: "var(--spacing-12)" }}>
          <div
            style={{
              width: 80,
              height: 80,
              background: "var(--color-success-50)",
              borderRadius: "var(--radius-full)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto var(--spacing-6)",
            }}
          >
            <CheckCircle size={40} color="var(--color-success-600)" />
          </div>
          <h2 style={{ marginBottom: "var(--spacing-2)" }}>Request Submitted Successfully!</h2>
          <p style={{ color: "var(--color-gray-500)", marginBottom: "var(--spacing-6)" }}>
            Your ticket ID is <strong>{success.ticketId}</strong>
          </p>
          <div style={{ display: "flex", gap: "var(--spacing-3)", justifyContent: "center" }}>
            <button
              className="btn btn-primary"
              onClick={() => navigate(`/requests/${success.requestId}`)}
            >
              View Request
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSuccess(null);
                setFormData({
                  title: "",
                  description: "",
                  category_id: "",
                  subcategory_id: "",
                  priority: "medium",
                });
              }}
            >
              Submit Another
            </button>
            <button className="btn btn-secondary" onClick={() => navigate("/")}>
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ maxWidth: 800, margin: "0 auto" }}>
      <div className="card-header">
        <h3 className="card-title">Submit a New Request</h3>
      </div>
      <form onSubmit={handleSubmit}>
        <div className="card-body">
          {error && (
            <div className="alert alert-error" style={{ marginBottom: "var(--spacing-6)" }}>
              <AlertCircle />
              <span>{error}</span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label required">Title</label>
            <input
              type="text"
              name="title"
              className={`form-input ${errors.title ? "error" : ""}`}
              placeholder="Brief description of your issue"
              value={formData.title}
              onChange={handleChange}
              maxLength={200}
            />
            {errors.title && <span className="form-error">{errors.title}</span>}
            <span className="form-help">{formData.title.length}/200 characters</span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-4)" }}>
            <div className="form-group">
              <label className="form-label required">Category</label>
              <select
                name="category_id"
                className={`form-select ${errors.category_id ? "error" : ""}`}
                value={formData.category_id}
                onChange={handleChange}
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              {errors.category_id && <span className="form-error">{errors.category_id}</span>}
            </div>

            <div className="form-group">
              <label className="form-label required">Subcategory</label>
              <select
                name="subcategory_id"
                className={`form-select ${errors.subcategory_id ? "error" : ""}`}
                value={formData.subcategory_id}
                onChange={handleChange}
                disabled={!formData.category_id || subcategories.length === 0}
              >
                <option value="">
                  {!formData.category_id
                    ? "Select a category first"
                    : subcategories.length === 0
                    ? "No subcategories"
                    : "Select a subcategory"}
                </option>
                {subcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
              {errors.subcategory_id && <span className="form-error">{errors.subcategory_id}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label required">Priority</label>
            <div className="form-radio-group">
              {PRIORITIES.map((p) => (
                <label key={p.value} className="form-radio">
                  <input
                    type="radio"
                    name="priority"
                    value={p.value}
                    checked={formData.priority === p.value}
                    onChange={handleChange}
                  />
                  <span>
                    <span className={`badge badge-priority-${p.value}`}>{p.label}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label required">Description</label>
            <textarea
              name="description"
              className={`form-textarea ${errors.description ? "error" : ""}`}
              placeholder="Please provide detailed information about your issue..."
              value={formData.description}
              onChange={handleChange}
              rows={6}
              maxLength={10000}
            />
            {errors.description && <span className="form-error">{errors.description}</span>}
            <span className="form-help">
              {formData.description.length}/10000 characters (minimum 50)
            </span>
          </div>

          <div className="form-group">
            <label className="form-label">Attachments (optional)</label>
            <div
              style={{
                border: "2px dashed var(--color-gray-300)",
                borderRadius: "var(--radius-lg)",
                padding: "var(--spacing-8)",
                textAlign: "center",
                color: "var(--color-gray-500)",
                cursor: "pointer",
              }}
            >
              <Upload
                size={32}
                style={{ margin: "0 auto var(--spacing-2)", color: "var(--color-gray-400)" }}
              />
              <p>Drag and drop files here, or click to browse</p>
              <p style={{ fontSize: "var(--font-size-sm)", marginTop: "var(--spacing-1)" }}>
                Max 10MB per file. Supported: images, PDF, Word, Excel
              </p>
            </div>
          </div>
        </div>

        <div className="card-footer" style={{ display: "flex", gap: "var(--spacing-3)", justifyContent: "flex-end" }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={isLoading}>
            {isLoading ? (
              <>
                <span className="loading-spinner loading-spinner-sm" />
                Submitting...
              </>
            ) : (
              "Submit Request"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
