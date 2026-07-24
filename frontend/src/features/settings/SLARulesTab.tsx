import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { slaApi, categoriesApi } from "../../api-client";
import { useToast } from "../../context/ToastContext";
import { SLARuleOut, CategoryOut, Priority } from "../../types";
import { SkeletonLoader, ConfirmDialog, EmptyState } from "../../components/shared";

const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Critical"];

export function SLARulesTab() {
  const { addToast } = useToast();

  const [rules, setRules] = useState<SLARuleOut[]>([]);
  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editingRule, setEditingRule] = useState<SLARuleOut | null>(null);
  const [categoryId, setCategoryId] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [responseTimeHours, setResponseTimeHours] = useState(4);
  const [resolutionTimeHours, setResolutionTimeHours] = useState(24);
  const [escalationPolicy, setEscalationPolicy] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteId, setDeleteId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rls, cats] = await Promise.all([
        slaApi.list(),
        categoriesApi.list(),
      ]);
      setRules(rls);
      setCategories(cats);
    } catch {
      addToast("error", "Failed to load SLA rules");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!categoryId || resolutionTimeHours < responseTimeHours) {
      addToast("error", "Resolution time must be >= response time");
      return;
    }
    setSaving(true);
    try {
      if (editingRule) {
        await slaApi.patch(editingRule.id, {
          categoryId,
          priority,
          responseTimeHours,
          resolutionTimeHours,
          escalationPolicy: escalationPolicy || null,
        });
        addToast("success", "SLA rule updated");
      } else {
        await slaApi.create({
          categoryId,
          priority,
          responseTimeHours,
          resolutionTimeHours,
          escalationPolicy: escalationPolicy || null,
        });
        addToast("success", "SLA rule created");
      }
      resetForm();
      loadData();
    } catch (error) {
      addToast("error", error instanceof Error ? error.message : "Failed to save SLA rule");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await slaApi.delete(deleteId);
      addToast("success", "SLA rule deleted");
      loadData();
    } catch {
      addToast("error", "Failed to delete SLA rule");
    } finally {
      setDeleteId(null);
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingRule(null);
    setCategoryId("");
    setPriority("Medium");
    setResponseTimeHours(4);
    setResolutionTimeHours(24);
    setEscalationPolicy("");
  };

  const openEditForm = (rule: SLARuleOut) => {
    setEditingRule(rule);
    setCategoryId(rule.categoryId);
    setPriority(rule.priority);
    setResponseTimeHours(rule.responseTimeHours);
    setResolutionTimeHours(rule.resolutionTimeHours);
    setEscalationPolicy(rule.escalationPolicy || "");
    setShowForm(true);
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>SLA Rules</h3>
        </div>
        <div className="card-body">
          <SkeletonLoader rows={5} />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h3>SLA Rules</h3>
          <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
            <Plus size={16} />
            Add Rule
          </button>
        </div>
        <div className="card-body">
          {/* Form */}
          {showForm && (
            <div className="card mb-4" style={{ padding: "var(--space-4)" }}>
              <h4 className="mb-4">{editingRule ? "Edit SLA Rule" : "New SLA Rule"}</h4>
              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Response Time (hours)</label>
                  <input
                    type="number"
                    value={responseTimeHours}
                    onChange={(e) => setResponseTimeHours(Number(e.target.value))}
                    min={0.5}
                    step={0.5}
                  />
                </div>
                <div className="form-group">
                  <label>Resolution Time (hours)</label>
                  <input
                    type="number"
                    value={resolutionTimeHours}
                    onChange={(e) => setResolutionTimeHours(Number(e.target.value))}
                    min={responseTimeHours}
                    step={0.5}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Escalation Policy (optional)</label>
                <input
                  type="text"
                  value={escalationPolicy}
                  onChange={(e) => setEscalationPolicy(e.target.value)}
                  placeholder="E.g., Escalate to manager after 50% of resolution time"
                />
              </div>
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving || !categoryId}>
                  {saving ? <span className="loading-spinner" /> : "Save"}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={resetForm}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Rules Table */}
          {rules.length === 0 ? (
            <EmptyState
              title="No SLA rules yet"
              description="Define SLA rules to track response and resolution times"
            />
          ) : (
            <div className="table-container">
              <table className="table sla-rules-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Response Time</th>
                    <th>Resolution Time</th>
                    <th>Escalation</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((rule) => (
                    <tr key={rule.id}>
                      <td>{rule.categoryName}</td>
                      <td>
                        <span className={`badge priority-badge-${rule.priority.toLowerCase()}`}>
                          {rule.priority}
                        </span>
                      </td>
                      <td>{rule.responseTimeHours}h</td>
                      <td>{rule.resolutionTimeHours}h</td>
                      <td className="truncate" style={{ maxWidth: 200 }}>
                        {rule.escalationPolicy || "-"}
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <button className="btn btn-ghost btn-sm" onClick={() => openEditForm(rule)}>
                            <Edit2 size={14} />
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setDeleteId(rule.id)}>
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
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete SLA Rule"
        message="Are you sure you want to delete this SLA rule?"
        variant="danger"
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </>
  );
}
