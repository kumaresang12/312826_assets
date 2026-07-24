import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Upload, X, CheckCircle } from "lucide-react";
import { requestsApi, categoriesApi, usersApi } from "../../api-client";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import { CategoryOut, UserPublic, Priority, RequestCreate, AttachmentCreate } from "../../types";
import "./NewRequestPage.css";

const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Critical"];

export function NewRequestPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { user } = useAuth();

  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [agents, setAgents] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<{ id: string; ticketNumber: string } | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [dueDate, setDueDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [attachments, setAttachments] = useState<AttachmentCreate[]>([]);

  const selectedCategory = categories.find((c) => c.id === categoryId);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const cats = await categoriesApi.list();
      setCategories(cats);
      
      if (user?.role === "Agent" || user?.role === "Admin") {
        const agts = await usersApi.listAgents();
        setAgents(agts);
      }
    } catch {
      addToast("error", "Failed to load form data");
    }
  };

  // Reset subcategory when category changes
  useEffect(() => {
    setSubCategoryId("");
  }, [categoryId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (attachments.length + files.length > 5) {
      addToast("error", "Maximum 5 attachments allowed");
      return;
    }

    for (const file of Array.from(files)) {
      if (file.size > 5 * 1024 * 1024) {
        addToast("error", `File ${file.name} exceeds 5MB limit`);
        continue;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const attachment: AttachmentCreate = {
          filename: file.name,
          contentType: file.type,
          sizeBytes: file.size,
          dataUrl: reader.result as string,
        };
        setAttachments((prev) => [...prev, attachment]);
      };
      reader.readAsDataURL(file);
    }

    e.target.value = "";
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !description.trim() || !categoryId || !subCategoryId) {
      addToast("error", "Please fill in all required fields");
      return;
    }

    setLoading(true);

    try {
      const request: RequestCreate = {
        title: title.trim(),
        description: description.trim(),
        categoryId,
        subCategoryId,
        priority,
        dueDate: dueDate || null,
        assigneeId: assigneeId || null,
        attachments,
      };

      const created = await requestsApi.create(request);
      setCreatedTicket({ id: created.id, ticketNumber: created.ticketNumber });
      setShowSuccess(true);
    } catch {
      addToast("error", "Failed to create request");
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (showSuccess && createdTicket) {
    return (
      <div className="new-request-page">
        <div className="success-modal-container">
          <div className="success-modal card">
            <div className="success-icon">
              <CheckCircle size={48} />
            </div>
            <h2>Request Created Successfully!</h2>
            <p className="success-ticket">Ticket Number: <strong>{createdTicket.ticketNumber}</strong></p>
            <p className="success-message">
              Your request has been submitted and will be reviewed by our team.
            </p>
            <div className="success-actions">
              <Link to={`/requests/${createdTicket.id}`} className="btn btn-primary">
                View Request
              </Link>
              <button className="btn btn-secondary" onClick={() => {
                setShowSuccess(false);
                setTitle("");
                setDescription("");
                setCategoryId("");
                setSubCategoryId("");
                setPriority("Medium");
                setDueDate("");
                setAssigneeId("");
                setAttachments([]);
              }}>
                Create Another
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="new-request-page">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button className="btn btn-ghost" onClick={() => navigate(-1)}>
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="page-title">New Service Request</h1>
            <p className="page-subtitle">Submit a new request for assistance</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="request-form card">
        <div className="card-body">
          {/* Title */}
          <div className="form-group">
            <label htmlFor="title">Title *</label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Brief description of your request"
              maxLength={200}
              required
            />
            <span className="form-hint">{title.length}/200 characters</span>
          </div>

          {/* Category & Subcategory */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="category">Category *</label>
              <select
                id="category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="subcategory">Subcategory *</label>
              <select
                id="subcategory"
                value={subCategoryId}
                onChange={(e) => setSubCategoryId(e.target.value)}
                disabled={!categoryId}
                required
              >
                <option value="">Select a subcategory</option>
                {selectedCategory?.subCategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Priority & Due Date */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="priority">Priority *</label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                required
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="dueDate">Due Date (Optional)</label>
              <input
                id="dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
              />
            </div>
          </div>

          {/* Assignee (Agent/Admin only) */}
          {(user?.role === "Agent" || user?.role === "Admin") && (
            <div className="form-group">
              <label htmlFor="assignee">Assign To (Optional)</label>
              <select
                id="assignee"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
              >
                <option value="">Leave unassigned</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Description */}
          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please provide detailed information about your request..."
              rows={6}
              required
            />
          </div>

          {/* Attachments */}
          <div className="form-group">
            <label>Attachments (Optional)</label>
            <div className="attachment-dropzone">
              <input
                type="file"
                id="attachments"
                multiple
                onChange={handleFileChange}
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
              />
              <label htmlFor="attachments" className="dropzone-label">
                <Upload size={24} />
                <span>Click to upload or drag and drop</span>
                <span className="dropzone-hint">Max 5 files, 5MB each</span>
              </label>
            </div>

            {attachments.length > 0 && (
              <div className="attachment-list">
                {attachments.map((att, index) => (
                  <div key={index} className="attachment-chip">
                    <span className="attachment-name">{att.filename}</span>
                    <span className="attachment-size">{formatFileSize(att.sizeBytes)}</span>
                    <button
                      type="button"
                      className="attachment-remove"
                      onClick={() => removeAttachment(index)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card-footer">
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? <span className="loading-spinner" /> : "Submit Request"}
          </button>
        </div>
      </form>
    </div>
  );
}
