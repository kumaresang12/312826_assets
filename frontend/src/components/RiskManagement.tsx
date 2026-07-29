/**
 * Risk Assessment page with rules management
 */
import { useState, useEffect } from "react";
import { Plus, Shield } from "lucide-react";
import Header from "./Header";
import { getRiskRules, createRiskRule } from "../api-client";
import type { RiskRule, RiskRuleCreate } from "../types";

export default function RiskManagement() {
  const [rules, setRules] = useState<RiskRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<RiskRuleCreate>({
    rule_name: "",
    rule_type: "SCORING",
    condition: "",
    action: "",
    message: "",
  });

  useEffect(() => {
    fetchRules();
  }, []);

  async function fetchRules() {
    setLoading(true);
    try {
      const data = await getRiskRules();
      setRules(data);
    } catch (error) {
      console.error("Failed to fetch rules:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createRiskRule(form);
      setShowForm(false);
      setForm({ rule_name: "", rule_type: "SCORING", condition: "", action: "", message: "" });
      await fetchRules();
    } catch (error) {
      console.error("Failed to create rule:", error);
    }
  }

  function getRuleTypeBadge(type: string): string {
    const map: Record<string, string> = { KNOCKOUT: "status-rejected", SCORING: "status-pending", POLICY: "loan-personal" };
    return map[type] || "badge-gray";
  }

  return (
    <>
      <Header
        title="Risk Assessment"
        actions={
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary">
            <Plus size={16} />
            Add Rule
          </button>
        }
      />
      <div className="page-content">
        {showForm && (
          <div className="card mb-6">
            <div className="card-header"><h3 className="card-title">New Risk Rule</h3></div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Rule Name</label>
                    <input
                      type="text"
                      value={form.rule_name}
                      onChange={(e) => setForm({ ...form, rule_name: e.target.value })}
                      className="form-input"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Rule Type</label>
                    <select
                      value={form.rule_type}
                      onChange={(e) => setForm({ ...form, rule_type: e.target.value })}
                      className="form-select"
                    >
                      <option value="KNOCKOUT">Knockout</option>
                      <option value="SCORING">Scoring</option>
                      <option value="POLICY">Policy</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Condition</label>
                  <input
                    type="text"
                    value={form.condition}
                    onChange={(e) => setForm({ ...form, condition: e.target.value })}
                    className="form-input"
                    placeholder="e.g., creditScore < 500"
                    required
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Action</label>
                    <input
                      type="text"
                      value={form.action}
                      onChange={(e) => setForm({ ...form, action: e.target.value })}
                      className="form-input"
                      placeholder="e.g., REJECT, REDUCE_SCORE"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Message</label>
                    <input
                      type="text"
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="form-input"
                      required
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="btn btn-primary">Create Rule</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-header"><h3 className="card-title"><Shield size={20} style={{ display: "inline", marginRight: "8px" }} />Risk Rules</h3></div>
          <div className="table-container">
            {loading ? (
              <div className="p-6 text-center"><div className="loading-spinner" /></div>
            ) : rules.length === 0 ? (
              <div className="empty-state"><div className="empty-state-title">No risk rules configured</div></div>
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Rule Name</th>
                    <th>Type</th>
                    <th>Condition</th>
                    <th>Action</th>
                    <th>Message</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((rule) => (
                    <tr key={rule.id}>
                      <td className="font-semibold">{rule.rule_name}</td>
                      <td><span className={`badge ${getRuleTypeBadge(rule.rule_type)}`}>{rule.rule_type}</span></td>
                      <td><code className="text-sm bg-gray-100 px-2 py-1 rounded">{rule.condition}</code></td>
                      <td>{rule.action}</td>
                      <td className="text-gray-500">{rule.message}</td>
                      <td><span className={`badge ${rule.is_active ? "status-approved" : "badge-gray"}`}>{rule.is_active ? "Active" : "Inactive"}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
