import { useState, useEffect } from "react";
import { updateTenantPolicies, listPolicyCatalog } from "../../api-client";
import type { Tenant, PolicyCatalogItem, TenantPolicy } from "../../types";

interface PoliciesStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

function PolicyCatalogModal({
  isOpen,
  onClose,
  onAdd,
  existingPolicyIds,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (policies: PolicyCatalogItem[]) => void;
  existingPolicyIds: string[];
}) {
  const [catalog, setCatalog] = useState<PolicyCatalogItem[]>([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadCatalog();
    }
  }, [isOpen]);

  const loadCatalog = async () => {
    try {
      const data = await listPolicyCatalog();
      setCatalog(data);
    } catch (error) {
      console.error("Failed to load policy catalog:", error);
    }
  };

  const filteredCatalog = catalog.filter(
    (p) =>
      !existingPolicyIds.includes(p.id) &&
      (search === "" ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase()))
  );

  const toggleSelect = (policyId: string) => {
    if (selected.includes(policyId)) {
      setSelected(selected.filter((id) => id !== policyId));
    } else {
      setSelected([...selected, policyId]);
    }
  };

  const handleAdd = () => {
    const selectedPolicies = catalog.filter((p) => selected.includes(p.id));
    onAdd(selectedPolicies);
    setSelected([]);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">Policy Catalog</h3>
          <button className="modal-close" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M5 5L15 15M5 15L15 5" stroke="#667085" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
        <div className="modal-body">
          <input
            type="text"
            className="input"
            placeholder="Search policy"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ marginBottom: "var(--spacing-4)" }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
            {filteredCatalog.map((policy) => (
              <label key={policy.id} className="checkbox" style={{ alignItems: "flex-start" }}>
                <div
                  className={`checkbox-input ${selected.includes(policy.id) ? "checked" : ""}`}
                  onClick={() => toggleSelect(policy.id)}
                  style={{ marginTop: "4px" }}
                >
                  {selected.includes(policy.id) && (
                    <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                      <path d="M1 4L4 7L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </div>
                <div>
                  <div className="input-label">{policy.name}</div>
                  <div className="input-hint">{policy.description}</div>
                </div>
              </label>
            ))}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleAdd} disabled={selected.length === 0}>
            Add selected policies
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PoliciesStep({ tenant, onUpdate, onNext }: PoliciesStepProps) {
  const [policies, setPolicies] = useState<TenantPolicy[]>(tenant.policies);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAddPolicies = (newPolicies: PolicyCatalogItem[]) => {
    const newTenantPolicies = newPolicies.map((p) => ({
      id: crypto.randomUUID(),
      policy_id: p.id,
      name: p.name,
      description: p.description,
      type: p.type,
      value: p.default_value,
    }));
    setPolicies([...policies, ...newTenantPolicies]);
  };

  const handleRemovePolicy = (policyId: string) => {
    setPolicies(policies.filter((p) => p.id !== policyId));
  };

  const handleUpdatePolicyValue = (policyId: string, value: string) => {
    setPolicies(policies.map((p) => (p.id === policyId ? { ...p, value } : p)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantPolicies(tenant.id, {
        policies: policies.map((p) => ({ policy_id: p.policy_id, value: p.value || undefined })),
      });
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save policies:", error);
    } finally {
      setSaving(false);
    }
  };

  const renderPolicyControl = (policy: TenantPolicy) => {
    switch (policy.type) {
      case "toggle":
        return (
          <div className="button-group">
            <button
              type="button"
              className={`button-group-item ${policy.value === "on" ? "active" : ""}`}
              onClick={() => handleUpdatePolicyValue(policy.id, "on")}
            >
              On
            </button>
            <button
              type="button"
              className={`button-group-item ${policy.value === "off" ? "active" : ""}`}
              onClick={() => handleUpdatePolicyValue(policy.id, "off")}
            >
              Off
            </button>
          </div>
        );
      case "dropdown":
        return (
          <select
            className="input"
            value={policy.value || ""}
            onChange={(e) => handleUpdatePolicyValue(policy.id, e.target.value)}
          >
            <option value="">Select...</option>
            {getDropdownOptions(policy.policy_id).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );
      default:
        return (
          <input
            type="text"
            className="input"
            value={policy.value || ""}
            onChange={(e) => handleUpdatePolicyValue(policy.id, e.target.value)}
            placeholder="Enter value..."
          />
        );
    }
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Global Policy</h2>
        <p className="wizard-content-subtitle">
          Define how this tenant handles data, privacy, and AI behaviour across the platform.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
        {policies.map((policy) => (
          <div key={policy.id} className="policy-item">
            <div className="policy-item-content">
              <div className="input-label">{policy.name}</div>
              <div className="input-hint">{policy.description}</div>
            </div>
            <div className="policy-item-control">
              {renderPolicyControl(policy)}
            </div>
            <button className="delete-btn" onClick={() => handleRemovePolicy(policy.id)}>
              <svg className="delete-btn-icon" viewBox="0 0 16 16" fill="none">
                <path d="M4 4L12 12M4 12L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        ))}

        <button
          type="button"
          className="btn btn-outline"
          onClick={() => setCatalogOpen(true)}
          style={{ alignSelf: "flex-start", marginTop: "var(--spacing-2)" }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          Add from catalog
        </button>
      </div>

      <PolicyCatalogModal
        isOpen={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        onAdd={handleAddPolicies}
        existingPolicyIds={policies.map((p) => p.policy_id)}
      />

      <div className="wizard-actions">
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Saving..." : "Next"}
        </button>
      </div>
    </>
  );
}

function getDropdownOptions(policyId: string): { value: string; label: string }[] {
  // This would normally come from the API with the policy catalog
  const options: Record<string, { value: string; label: string }[]> = {
    default: [
      { value: "30_days", label: "30 days" },
      { value: "90_days", label: "90 days" },
      { value: "180_days", label: "180 days" },
      { value: "1_year", label: "1 year" },
      { value: "3_years", label: "3 years" },
      { value: "5_years", label: "5 years" },
      { value: "7_years", label: "7 years" },
      { value: "10_years", label: "10 years" },
      { value: "indefinitely", label: "Keep indefinitely" },
    ],
  };
  return options[policyId] || options.default;
}
