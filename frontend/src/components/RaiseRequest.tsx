import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Info } from "lucide-react";
import { createRequest, getEmployees } from "../api-client";
import type { RequestCreate, Category, Priority, EmployeeWithMetrics } from "../types";

const CATEGORIES: Category[] = [
  "Infrastructure",
  "Email / Comms",
  "Network",
  "Hardware",
  "Onboarding",
  "Software",
  "Facilities",
];

const PRIORITIES: Priority[] = ["critical", "high", "medium", "low"];

const SLA_INFO: Record<Priority, string> = {
  critical: "Critical priority — SLA target: 4 hours response, 8 hours resolution",
  high: "High priority — SLA target: 8 hours response, 24 hours resolution",
  medium: "Medium priority — SLA target: 24 hours response, 72 hours resolution",
  low: "Low priority — SLA target: 72 hours response, 7 days resolution",
};

interface FormData {
  title: string;
  category: Category | "";
  priority: Priority | "";
  description: string;
  affected_service: string;
  location: string;
  reporter_id: string;
  contact_email: string;
}

export default function RaiseRequest() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<EmployeeWithMetrics[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    title: "",
    category: "",
    priority: "",
    description: "",
    affected_service: "",
    location: "",
    reporter_id: "",
    contact_email: "",
  });

  useEffect(() => {
    getEmployees().then((data) => {
      setEmployees(data);
      // Default to first employee (usually admin)
      if (data.length > 0) {
        const admin = data.find((e) => e.role === "admin") || data[0];
        setFormData((prev) => ({
          ...prev,
          reporter_id: admin.id,
          contact_email: admin.email,
        }));
      }
    });
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleReporterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const employeeId = e.target.value;
    const employee = employees.find((emp) => emp.id === employeeId);
    setFormData((prev) => ({
      ...prev,
      reporter_id: employeeId,
      contact_email: employee?.email || "",
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.category || !formData.priority || !formData.description || !formData.reporter_id) {
      alert("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const requestData: RequestCreate = {
        title: formData.title,
        description: formData.description,
        category: formData.category as Category,
        priority: formData.priority as Priority,
        reporter_id: formData.reporter_id,
        affected_service: formData.affected_service || null,
        location: formData.location || null,
        contact_email: formData.contact_email || null,
      };
      
      await createRequest(requestData);
      navigate("/");
    } catch (err) {
      console.error(err);
      alert("Failed to create request");
    } finally {
      setLoading(false);
    }
  };

  const selectedReporter = employees.find((e) => e.id === formData.reporter_id);

  return (
    <>
      <header className="page-header">
        <div className="page-breadcrumb">
          <Link to="/" className="breadcrumb-link">Requests</Link>
          <span style={{ color: "var(--color-text-muted)" }}>/</span>
          <span className="breadcrumb-current">Raise New Request</span>
        </div>
      </header>

      <div className="page-body" style={{ overflow: "auto", padding: "0" }}>
        <form className="form-container" onSubmit={handleSubmit}>
          <div className="form-header">
            <h2 className="form-title">New Service Request</h2>
            <p className="form-subtitle">Fill in the details below. Fields marked * are required.</p>
          </div>

          <div className="form-body">
            <div className="form-row full">
              <div className="form-group">
                <label className="form-label">
                  Request title <span className="required">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  className="form-input"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Enter a brief title for your request"
                  maxLength={200}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">
                  Category <span className="required">*</span>
                </label>
                <select
                  name="category"
                  className="form-select"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Priority <span className="required">*</span>
                </label>
                <select
                  name="priority"
                  className="form-select"
                  value={formData.priority}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select priority</option>
                  {PRIORITIES.map((pri) => (
                    <option key={pri} value={pri}>
                      {pri.charAt(0).toUpperCase() + pri.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row full">
              <div className="form-group">
                <label className="form-label">
                  Description <span className="required">*</span>
                </label>
                <textarea
                  name="description"
                  className="form-textarea"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the issue or request in detail"
                  maxLength={1000}
                  required
                />
                <div className="char-counter">
                  {formData.description.length} / 1000
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Affected service</label>
                <input
                  type="text"
                  name="affected_service"
                  className="form-input"
                  value={formData.affected_service}
                  onChange={handleChange}
                  placeholder="e.g., Web Application, Email"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Location / Department</label>
                <input
                  type="text"
                  name="location"
                  className="form-input"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g., Engineering — Floor 4"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">
                  Reported by <span className="required">*</span>
                </label>
                <select
                  name="reporter_id"
                  className="form-select"
                  value={formData.reporter_id}
                  onChange={handleReporterChange}
                  required
                  style={{ paddingLeft: selectedReporter ? "36px" : undefined }}
                >
                  <option value="">Select reporter</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Contact email</label>
                <input
                  type="email"
                  name="contact_email"
                  className="form-input"
                  value={formData.contact_email}
                  onChange={handleChange}
                  placeholder="email@company.com"
                />
              </div>
            </div>

            <div className="form-row full">
              <div className="form-group">
                <label className="form-label">
                  Attachments <span className="optional">(optional)</span>
                </label>
                <div className="file-upload">
                  <div className="file-upload-text">📎 Drop files here or click to upload</div>
                  <div className="file-upload-hint">PNG, JPG, PDF up to 10MB</div>
                </div>
              </div>
            </div>

            {formData.priority && (
              <div className="sla-info">
                <Info size={16} style={{ color: "var(--color-resolved-text)", flexShrink: 0 }} />
                <span className="sla-info-text">
                  ℹ {SLA_INFO[formData.priority as Priority]}
                </span>
              </div>
            )}
          </div>

          <div className="form-footer">
            <Link to="/" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? "Submitting..." : "Submit request →"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
