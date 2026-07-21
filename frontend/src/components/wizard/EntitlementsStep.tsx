import { useState } from "react";
import { updateTenantEntitlements } from "../../api-client";
import type { Tenant, TenantTowerConfig } from "../../types";

interface EntitlementsStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

export default function EntitlementsStep({ tenant, onUpdate, onNext }: EntitlementsStepProps) {
  const enabledTowers = tenant.towers.filter((t) => t.enabled);
  const [entitlements, setEntitlements] = useState<Record<string, Record<string, string>>>(
    Object.fromEntries(enabledTowers.map((t) => [t.tower_id, t.entitlements || {}]))
  );
  const [saving, setSaving] = useState(false);

  const updateEntitlement = (towerId: string, key: string, value: string) => {
    setEntitlements((prev) => ({
      ...prev,
      [towerId]: { ...prev[towerId], [key]: value },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantEntitlements(
        tenant.id,
        Object.entries(entitlements).map(([tower_id, ent]) => ({
          tower_id,
          entitlements: ent,
        }))
      );
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save entitlements:", error);
    } finally {
      setSaving(false);
    }
  };

  const renderTowerEntitlements = (tower: TenantTowerConfig) => {
    const ent = entitlements[tower.tower_id] || {};
    const fields = getTowerEntitlementFields(tower.tower_key);

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-4)" }}>
        {fields.map((field) => (
          <div key={field.key} className="form-row">
            <div className="form-row-label">
              <div className="input-label">{field.label}</div>
              <div className="input-hint">{field.hint}</div>
            </div>
            <div className="form-row-input">
              <input
                type={field.type}
                className="input"
                placeholder={field.placeholder}
                value={ent[field.key] || ""}
                onChange={(e) => updateEntitlement(tower.tower_id, field.key, e.target.value)}
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Entitlements</h2>
        <p className="wizard-content-subtitle">
          Resource limits defined by the client contract.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-8)" }}>
        {enabledTowers.map((tower) => (
          <div key={tower.tower_id}>
            <div style={{ marginBottom: "var(--spacing-4)" }}>
              <div className="tower-card-name">{tower.tower_name}</div>
              <div className="tower-card-description" style={{ marginTop: "var(--spacing-1)" }}>
                {getTowerDescription(tower.tower_key)}
              </div>
            </div>
            {renderTowerEntitlements(tower)}
          </div>
        ))}
      </div>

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

interface EntitlementField {
  key: string;
  label: string;
  hint: string;
  placeholder: string;
  type: string;
}

function getTowerEntitlementFields(towerKey: string): EntitlementField[] {
  const fields: Record<string, EntitlementField[]> = {
    construct: [
      { key: "max_agents", label: "Max agents", hint: "Maximum number of agents allowed", placeholder: "100", type: "number" },
      { key: "max_workflows", label: "Max workflows", hint: "Maximum number of workflows", placeholder: "50", type: "number" },
    ],
    integration_hub: [
      { key: "max_connections", label: "Max connections", hint: "Maximum number of connections", placeholder: "10", type: "number" },
      { key: "api_calls_per_day", label: "API calls per day", hint: "Daily API call limit", placeholder: "10000", type: "number" },
    ],
    enterprise_memory: [
      { key: "storage_gb", label: "Storage (GB)", hint: "Maximum storage in GB", placeholder: "100", type: "number" },
      { key: "max_documents", label: "Max documents", hint: "Maximum documents stored", placeholder: "50000", type: "number" },
      { key: "retention_days", label: "Retention (days)", hint: "Data retention period", placeholder: "365", type: "number" },
    ],
    marketplace: [
      { key: "max_bundles", label: "Max bundles", hint: "Maximum bundles to deploy", placeholder: "20", type: "number" },
      { key: "max_agents", label: "Max agents from marketplace", hint: "Maximum agents from marketplace", placeholder: "50", type: "number" },
    ],
    tools: [
      { key: "log_retention_days", label: "Log retention (days)", hint: "Log retention period", placeholder: "30", type: "number" },
      { key: "max_dashboards", label: "Max dashboards", hint: "Maximum custom dashboards", placeholder: "10", type: "number" },
    ],
    control_tower: [
      { key: "max_policies", label: "Max policies", hint: "Maximum policies", placeholder: "50", type: "number" },
      { key: "max_rules", label: "Max rules", hint: "Maximum rules per policy", placeholder: "100", type: "number" },
      { key: "audit_retention_days", label: "Audit retention (days)", hint: "Audit log retention", placeholder: "365", type: "number" },
    ],
  };
  return fields[towerKey] || [];
}

function getTowerDescription(towerKey: string): string {
  const descriptions: Record<string, string> = {
    construct: "Agent builder and orchestration engine. Designs, deploys, and runs AI workflows across the platform.",
    integration_hub: "Connects R.AI to enterprise systems such as ServiceNow, SAP, Jira, and Salesforce.",
    enterprise_memory: "Persistent knowledge store that retains context, files, and outputs across agent sessions.",
    marketplace: "Agent and bundle distribution layer. Discover and deploy pre-built solutions for common use cases.",
    tools: "Observability and evaluation layer. Monitors agent activity, performance, and outcomes in real time.",
    control_tower: "Governance and policy enforcement plane. Applies rules and controls across all towers and workflows.",
  };
  return descriptions[towerKey] || "";
}
