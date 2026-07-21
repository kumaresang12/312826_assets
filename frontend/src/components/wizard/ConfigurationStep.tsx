import { useState } from "react";
import { updateTenantConfiguration } from "../../api-client";
import type { Tenant, TenantTowerConfig } from "../../types";

interface ConfigurationStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (checked: boolean) => void; label: string }) {
  return (
    <label className="checkbox">
      <div className={`checkbox-input ${checked ? "checked" : ""}`} onClick={() => onChange(!checked)}>
        {checked && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L4 7L9 1" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
      <span className="checkbox-label">{label}</span>
    </label>
  );
}

export default function ConfigurationStep({ tenant, onUpdate, onNext }: ConfigurationStepProps) {
  const enabledTowers = tenant.towers.filter((t) => t.enabled);
  const [configurations, setConfigurations] = useState<Record<string, Record<string, string>>>(
    Object.fromEntries(enabledTowers.map((t) => [t.tower_id, t.configuration || {}]))
  );
  const [saving, setSaving] = useState(false);

  const updateConfig = (towerId: string, key: string, value: string) => {
    setConfigurations((prev) => ({
      ...prev,
      [towerId]: { ...prev[towerId], [key]: value },
    }));
  };

  const toggleClassification = (towerId: string, classification: string) => {
    const current = configurations[towerId]?.classifications?.split(",").filter(Boolean) || [];
    const updated = current.includes(classification)
      ? current.filter((c) => c !== classification)
      : [...current, classification];
    updateConfig(towerId, "classifications", updated.join(","));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantConfiguration(
        tenant.id,
        Object.entries(configurations).map(([tower_id, configuration]) => ({
          tower_id,
          configuration,
        }))
      );
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save configuration:", error);
    } finally {
      setSaving(false);
    }
  };

  const renderTowerConfig = (tower: TenantTowerConfig) => {
    const config = configurations[tower.tower_id] || {};
    const classifications = config.classifications?.split(",").filter(Boolean) || [];

    switch (tower.tower_key) {
      case "construct":
        return (
          <div className="form-row">
            <div className="form-row-label">
              <div className="input-label">Classification context</div>
              <div className="input-hint">Context/category used for classification.</div>
            </div>
            <div className="form-row-input" style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-2)" }}>
              <Checkbox
                checked={classifications.includes("Internal")}
                onChange={() => toggleClassification(tower.tower_id, "Internal")}
                label="Internal"
              />
              <Checkbox
                checked={classifications.includes("Confidential")}
                onChange={() => toggleClassification(tower.tower_id, "Confidential")}
                label="Confidential"
              />
              <Checkbox
                checked={classifications.includes("Restricted")}
                onChange={() => toggleClassification(tower.tower_id, "Restricted")}
                label="Restricted"
              />
            </div>
          </div>
        );

      case "integration_hub":
        return (
          <div className="form-row">
            <div className="form-row-label">
              <div className="input-label">LiteLLM team id</div>
              <div className="input-hint">LiteLLM team identifier for this tenant</div>
            </div>
            <div className="form-row-input">
              <input
                type="text"
                className="input"
                placeholder="LiteLLM team id"
                value={config.litellm_team_id || ""}
                onChange={(e) => updateConfig(tower.tower_id, "litellm_team_id", e.target.value)}
              />
            </div>
          </div>
        );

      case "enterprise_memory":
        return (
          <>
            <div className="form-row">
              <div className="form-row-label">
                <div className="input-label">Classification context</div>
                <div className="input-hint">Context/category used for classification.</div>
              </div>
              <div className="form-row-input" style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-2)" }}>
                <Checkbox
                  checked={classifications.includes("Internal")}
                  onChange={() => toggleClassification(tower.tower_id, "Internal")}
                  label="Internal"
                />
                <Checkbox
                  checked={classifications.includes("Confidential")}
                  onChange={() => toggleClassification(tower.tower_id, "Confidential")}
                  label="Confidential"
                />
                <Checkbox
                  checked={classifications.includes("Restricted")}
                  onChange={() => toggleClassification(tower.tower_id, "Restricted")}
                  label="Restricted"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-row-label">
                <div className="input-label">LiteLLM team id</div>
                <div className="input-hint">LiteLLM team identifier for this tenant</div>
              </div>
              <div className="form-row-input">
                <input
                  type="text"
                  className="input"
                  placeholder="LiteLLM team id"
                  value={config.litellm_team_id || ""}
                  onChange={(e) => updateConfig(tower.tower_id, "litellm_team_id", e.target.value)}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-row-label">
                <div className="input-label">LiteLLM team key</div>
                <div className="input-hint">LiteLLM team authentication key for this tenant</div>
              </div>
              <div className="form-row-input">
                <input
                  type="password"
                  className="input"
                  placeholder="LiteLLM team key"
                  value={config.litellm_team_key || ""}
                  onChange={(e) => updateConfig(tower.tower_id, "litellm_team_key", e.target.value)}
                />
              </div>
            </div>
          </>
        );

      default:
        return (
          <div className="form-row">
            <div className="form-row-label">
              <div className="input-hint">No configuration required for this tower.</div>
            </div>
          </div>
        );
    }
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Tenant tower configuration</h2>
        <p className="wizard-content-subtitle">
          Each enabled tower declares its own required settings. Complete all mandatory fields before proceeding.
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
            {renderTowerConfig(tower)}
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
