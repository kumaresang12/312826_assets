import { useState } from "react";
import { updateTenantTowers } from "../../api-client";
import type { Tenant, TenantTowerConfig, ProvisioningStatus } from "../../types";
import { BASE } from "../../api-client";

interface TowersStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

function ProvisioningStatusBadge({ status }: { status: ProvisioningStatus | null }) {
  if (!status) return null;
  
  const getStatusClass = () => {
    switch (status) {
      case "Ready":
        return "active";
      case "Failed":
        return "failed";
      case "Pending":
        return "provisioning";
      case "Not started":
        return "not-started";
      default:
        return "";
    }
  };

  return (
    <span className="status-badge">
      <span className={`status-dot ${getStatusClass()}`} />
      {status}
    </span>
  );
}

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (enabled: boolean) => void }) {
  return (
    <div className="toggle" onClick={() => onChange(!enabled)}>
      <div className={`toggle-track ${enabled ? "active" : ""}`}>
        <div className={`toggle-thumb ${!enabled ? "off" : ""}`} />
      </div>
    </div>
  );
}

export default function TowersStep({ tenant, onUpdate, onNext }: TowersStepProps) {
  const [towers, setTowers] = useState<TenantTowerConfig[]>(tenant.towers);
  const [saving, setSaving] = useState(false);

  const isProvisioning = tenant.status === "Provisioning" || tenant.status === "Ready for activation" || tenant.status === "Provisioning failed";

  const handleToggle = (towerId: string, enabled: boolean) => {
    if (isProvisioning) return;
    setTowers(towers.map((t) => (t.tower_id === towerId ? { ...t, enabled } : t)));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantTowers(
        tenant.id,
        towers.map((t) => ({ tower_id: t.tower_id, enabled: t.enabled }))
      );
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save towers:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleRerun = async (towerId: string) => {
    // Would call API to re-run provisioning
    console.log("Re-run provisioning for tower:", towerId);
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Tenant towers (platform modules)</h2>
        <p className="wizard-content-subtitle">
          Configure which Reinvention towers are enabled for this tenant environment.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {towers.map((tower) => (
          <div key={tower.tower_id} className="tower-card">
            <div className="tower-card-header">
              <div>
                <div className="tower-card-name">{tower.tower_name}</div>
                <div className="tower-card-description">
                  {getTowerDescription(tower.tower_key)}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-4)" }}>
                {isProvisioning && tower.enabled && (
                  <ProvisioningStatusBadge status={tower.provisioning_status} />
                )}
                {!isProvisioning && (
                  <Toggle
                    enabled={tower.enabled}
                    onChange={(enabled) => handleToggle(tower.tower_id, enabled)}
                  />
                )}
              </div>
            </div>
            
            {tower.provisioning_status === "Failed" && tower.provisioning_error && (
              <div className="tower-card-error">
                <div className="tower-card-error-text">
                  Contact the tower team to identify the issue before re-running. → {tower.tower_key}tower@accenture.com
                </div>
                <button
                  className="btn btn-primary"
                  style={{ marginTop: "var(--spacing-2)" }}
                  onClick={() => handleRerun(tower.tower_id)}
                >
                  <img
                    src={`${BASE}/icons/refresh-ccw-01.svg`}
                    alt=""
                    width={20}
                    height={20}
                  />
                  Re-run
                </button>
              </div>
            )}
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
