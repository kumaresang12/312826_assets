import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createCase } from "../api-client";
import type { CaseCreate, Category, Priority } from "../types";

const CATEGORIES: Category[] = [
  "Infrastructure",
  "Network",
  "Software",
  "Hardware",
  "Onboarding",
  "Facilities",
  "Email / Comms",
];

const PRIORITIES: Priority[] = ["Critical", "High", "Medium", "Low"];

const SLA_INFO: Record<Priority, { response: number; resolution: number }> = {
  Critical: { response: 4, resolution: 8 },
  High: { response: 8, resolution: 24 },
  Medium: { response: 24, resolution: 48 },
  Low: { response: 48, resolution: 72 },
};

const SERVICES = ["Web Application", "API", "Internal Dashboard", "Email System", "Network"];

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<{
    title: string;
    category: Category | "";
    priority: Priority | "";
    description: string;
    affected_service: string;
    location: string;
    reported_by_name: string;
    contact_email: string;
  }>({
    title: "",
    category: "",
    priority: "",
    description: "",
    affected_service: "",
    location: "",
    reported_by_name: "",
    contact_email: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.category || !formData.priority || !formData.description || !formData.reported_by_name) {
      return;
    }

    setSubmitting(true);
    try {
      const data: CaseCreate = {
        title: formData.title,
        category: formData.category as Category,
        priority: formData.priority as Priority,
        description: formData.description,
        reported_by: {
          name: formData.reported_by_name,
          email: formData.contact_email || undefined,
        },
        affected_service: formData.affected_service || undefined,
        location: formData.location || undefined,
        contact_email: formData.contact_email || undefined,
      };

      await createCase(data);
      navigate("/requests");
    } catch (error) {
      console.error("Failed to create case:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const slaInfo = formData.priority ? SLA_INFO[formData.priority as Priority] : null;

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div className="app-header">
        <div className="header-breadcrumb">
          <Link to="/requests" className="header-breadcrumb-link">Requests</Link>
          <span className="header-breadcrumb-separator"> / </span>
          <span className="header-breadcrumb-current">Raise New Request</span>
        </div>
      </div>

      {/* Content */}
      <div className="app-content" style={{ padding: "16px 56px" }}>
        <div className="card" style={{ maxWidth: "880px", margin: "0 auto" }}>
          <div className="card-header">
            <h2 className="card-title" style={{ fontSize: "15px", fontWeight: 700 }}>New Service Request</h2>
            <p style={{ fontSize: "12px", color: "var(--color-gray-400)", marginTop: "4px" }}>
              Fill in the details below. Fields marked * are required.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="card-body" style={{ padding: "24px 32px" }}>
              {/* Title */}
              <div className="form-group">
                <label className="form-label form-label-required">Request title</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter request title"
                  required
                />
              </div>

              {/* Category & Priority */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label form-label-required">Category</label>
                  <select
                    className="form-input form-select"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as Category })}
                    required
                  >
                    <option value="">Select category</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label form-label-required">Priority</label>
                  <select
                    className="form-input form-select"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                    required
                  >
                    <option value="">Select priority</option>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Description */}
              <div className="form-group">
                <label className="form-label form-label-required">Description</label>
                <textarea
                  className="form-input form-textarea"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value.slice(0, 1000) })}
                  placeholder="Describe the issue in detail..."
                  required
                />
                <div className="form-char-count">{formData.description.length} / 1000</div>
              </div>

              {/* Affected Service & Location */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label">Affected service</label>
                  <select
                    className="form-input form-select"
                    value={formData.affected_service}
                    onChange={(e) => setFormData({ ...formData, affected_service: e.target.value })}
                  >
                    <option value="">Select service</option>
                    {SERVICES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Location / Department</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="e.g., Engineering — Floor 4"
                  />
                </div>
              </div>

              {/* Reported By & Contact Email */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div className="form-group">
                  <label className="form-label form-label-required">Reported by</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.reported_by_name}
                    onChange={(e) => setFormData({ ...formData, reported_by_name: e.target.value })}
                    placeholder="Enter your name"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Contact email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.contact_email}
                    onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              {/* File Upload */}
              <div className="form-group">
                <label className="form-label">
                  Attachments <span style={{ color: "var(--color-gray-400)" }}>(optional)</span>
                </label>
                <div className="upload-zone">
                  <div className="upload-zone-text">📎 Drop files here or click to upload</div>
                  <div className="upload-zone-hint">PNG, JPG, PDF up to 10MB</div>
                </div>
              </div>

              {/* SLA Info Banner */}
              {slaInfo && (
                <div className="info-banner">
                  <span className="info-banner-text">
                    ℹ {formData.priority} priority — SLA target: {slaInfo.response} hours response, {slaInfo.resolution} hours resolution
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="card-footer" style={{ display: "flex", justifyContent: "space-between" }}>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => navigate("/requests")}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit request →"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
