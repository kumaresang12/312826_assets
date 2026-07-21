import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { activateTenant, rerunTowerProvisioning } from "../../api-client";
import { BASE } from "../../api-client";
import type { Tenant, ProvisioningStatus } from "../../types";

interface ActivationStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
}

function TowerStatusBadge({ status }: { status: ProvisioningStatus | null }) {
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
      {status || "Not started"}
    </span>
  );
}

export default function ActivationStep({ tenant, onUpdate }: ActivationStepProps) {
  const navigate = useNavigate();
  const [activating, setActivating] = useState(false);

  const enabledTowers = tenant.towers.filter((t) => t.enabled);
  const allReady = enabledTowers.every((t) => t.provisioning_status === "Ready");
  const anyFailed = enabledTowers.some((t) => t.provisioning_status === "Failed");
  const isReadyForActivation = tenant.status === "Ready for activation";
  const isActive = tenant.status === "Active";

  const handleActivate = async () => {
    setActivating(true);
    try {
      const updated = await activateTenant(tenant.id);
      onUpdate(updated);
    } catch (error) {
      console.error("Failed to activate tenant:", error);
    } finally {
      setActivating(false);
    }
  };

  const handleRerun = async (towerId: string) => {
    try {
      const updated = await rerunTowerProvisioning(tenant.id, towerId);
      onUpdate(updated);
    } catch (error) {
      console.error("Failed to re-run provisioning:", error);
    }
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Activation</h2>
        <p className="wizard-content-subtitle">
          {isActive
            ? "This tenant is now active."
            : "Provisioning complete. Review tower status and activate when ready."}
        </p>
      </div>

      {/* Alert */}
      {allReady && !anyFailed && (
        <div className="alert alert-success">
          <svg className="alert-icon" viewBox="0 0 20 20" fill="none">
            <path d="M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18ZM13.7071 8.70711L9.70711 12.7071C9.31658 13.0976 8.68342 13.0976 8.29289 12.7071L6.29289 10.7071C5.90237 10.3166 5.90237 9.68342 6.29289 9.29289C6.68342 8.90237 7.31658 8.90237 7.70711 9.29289L9 10.5858L12.2929 7.29289C12.6834 6.90237 13.3166 6.90237 13.7071 7.29289C14.0976 7.68342 14.0976 8.31658 13.7071 8.70711Z" fill="#27D590"/>
          </svg>
          <span className="alert-text">All towers provisioned successfully</span>
        </div>
      )}

      {anyFailed && (
        <div className="alert alert-error">
          <svg className="alert-icon" viewBox="0 0 20 20" fill="none">
            <path d="M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18ZM10 6C10.5523 6 11 6.44772 11 7V10C11 10.5523 10.5523 11 10 11C9.44772 11 9 10.5523 9 10V7C9 6.44772 9.44772 6 10 6ZM10 14C10.5523 14 11 13.5523 11 13C11 12.4477 10.5523 12 10 12C9.44772 12 9 12.4477 9 13C9 13.5523 9.44772 14 10 14Z" fill="#FF7373"/>
          </svg>
          <span className="alert-text">Some towers failed to provision</span>
        </div>
      )}

      {/* Tower Status */}
      <div>
        <div className="input-label" style={{ marginBottom: "var(--spacing-2)" }}>Tower status</div>
        <div className="input-hint" style={{ marginBottom: "var(--spacing-4)" }}>
          Provisioning results for each enabled tower.
        </div>

        {enabledTowers.map((tower) => (
          <div key={tower.tower_id} className="summary-item">
            <div className="summary-item-label">{tower.tower_name}</div>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
              <TowerStatusBadge status={tower.provisioning_status} />
              {tower.provisioning_status === "Failed" && (
                <button
                  className="btn btn-primary"
                  onClick={() => handleRerun(tower.tower_id)}
                  style={{ padding: "var(--spacing-2) var(--spacing-3)" }}
                >
                  <img
                    src={`${BASE}/icons/refresh-ccw-01.svg`}
                    alt=""
                    width={16}
                    height={16}
                  />
                  Re-run
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="wizard-actions">
        {isActive ? (
          <button
            className="btn btn-outline"
            onClick={() => navigate("/")}
          >
            Back to Dashboard
          </button>
        ) : (
          <button
            className="btn btn-primary"
            onClick={handleActivate}
            disabled={!allReady || !isReadyForActivation || activating}
          >
            {activating ? "Activating..." : "Activate tenant"}
          </button>
        )}
      </div>
    </>
  );
}
