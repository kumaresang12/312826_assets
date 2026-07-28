import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { createItem, updateItem } from "../api-client";
import type { Item, ItemCreate, ItemStatus } from "../types";

interface ItemModalProps {
  item: Item | null;
  onClose: () => void;
  onSaved: () => void;
  onShowToast: (message: string, type: "success" | "error") => void;
}

export default function ItemModal({ item, onClose, onSaved, onShowToast }: ItemModalProps) {
  const [formData, setFormData] = useState<ItemCreate>({
    title: "",
    description: "",
    status: "active",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (item) {
      setFormData({
        title: item.title,
        description: item.description || "",
        status: item.status,
      });
    }
  }, [item]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.title.trim()) {
      setError("Title is required");
      return;
    }

    if (formData.title.length > 100) {
      setError("Title must be 100 characters or less");
      return;
    }

    if (formData.description && formData.description.length > 500) {
      setError("Description must be 500 characters or less");
      return;
    }

    setLoading(true);

    try {
      if (item) {
        await updateItem(item.id, {
          title: formData.title,
          description: formData.description || undefined,
          status: formData.status,
        });
        onShowToast("Item updated successfully", "success");
      } else {
        await createItem({
          title: formData.title,
          description: formData.description || undefined,
          status: formData.status,
        });
        onShowToast("Item created successfully", "success");
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item");
    } finally {
      setLoading(false);
    }
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{item ? "Edit Item" : "Create New Item"}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="form-error" style={{ marginBottom: "16px" }}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="title">
                Title <span style={{ color: "var(--color-error-500)" }}>*</span>
              </label>
              <input
                type="text"
                id="title"
                className="form-input"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Enter item title"
                maxLength={100}
                required
              />
              <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-gray-400)", marginTop: "4px" }}>
                {formData.title.length}/100 characters
              </p>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                className="form-textarea"
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Enter item description (optional)"
                maxLength={500}
                rows={4}
              />
              <p style={{ fontSize: "var(--font-size-xs)", color: "var(--color-gray-400)", marginTop: "4px" }}>
                {(formData.description || "").length}/500 characters
              </p>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="status">
                Status
              </label>
              <select
                id="status"
                className="form-select"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ItemStatus })}
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : item ? "Save Changes" : "Create Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
