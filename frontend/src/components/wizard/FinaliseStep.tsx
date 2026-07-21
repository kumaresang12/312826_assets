import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getConfigSummary, provisionTenant, simulateProvisioning } from "../../api-client";
import { BASE } from "../../api-client";
import type { Tenant, ConfigSummary } from "../../types";

interface FinaliseStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
}

export default function FinaliseStep({ tenant, onUpdate }: FinaliseStepProps) {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<ConfigSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [provisioning, setProvisioning] = useState(false);
  const [provisionSent, setProvisionSent] = useState(false);

  useEffect(() => {
    loadSummary();
  }, [tenant.id]);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const data = await getConfigSummary(tenant.id);
      setSummary(data);
    } catch (error) {
      console.error("Failed to load summary:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleProvision = async () => {
    setProvisioning(true);
    try {
      const updated = await provisionTenant(tenant.id);
      onUpdate(updated);
      setProvisionSent(true);
      
      // Simulate provisioning completing after 2 seconds
      setTimeout(async () => {
        try {
          const simulatedTenant = await simulateProvisioning(tenant.id);
          onUpdate(simulatedTenant);
          navigate(`/tenants/${tenant.id}/activation`);
        } catch (error) {
          console.error("Simulation failed:", error);
        }
      }, 2000);
    } catch (error) {
      console.error("Failed to provision tenant:", error);
    } finally {
      setProvisioning(false);
    }
  };

  const handleGoToSection = (section: string) => {
    const sectionMap: Record<string, string> = {
      Profile: "profile",
      Towers: "towers",
      Entitlements: "entitlements",
      Authorisations: "authorisations",
      "Global Policy": "policies",
      Branding: "branding",
      Billing: "billing",
    };
    const path = sectionMap[section];
    if (path) {
      navigate(`/tenants/${tenant.id}/${path}`);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        Loading summary...
      </div>
    );
  }

  const isProvisioning = tenant.status === "Provisioning";
  const canProvision = summary?.all_complete && !isProvisioning && !provisionSent;

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Review & finalise</h2>
        <p className="wizard-content-subtitle">
          Check all settings before provisioning this tenant environment.
        </p>
      </div>

      {/* Alert */}
      {summary && (
        <div className={`alert ${summary.all_complete ? "alert-success" : "alert-error"}`}>
          <svg className="alert-icon" viewBox="0 0 20 20" fill="none">
            {summary.all_complete ? (
              <path d="M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18ZM13.7071 8.70711L9.70711 12.7071C9.31658 13.0976 8.68342 13.0976 8.29289 12.7071L6.29289 10.7071C5.90237 10.3166 5.90237 9.68342 6.29289 9.29289C6.68342 8.90237 7.31658 8.90237 7.70711 9.29289L9 10.5858L12.2929 7.29289C12.6834 6.90237 13.3166 6.90237 13.7071 7.29289C14.0976 7.68342 14.0976 8.31658 13.7071 8.70711Z" fill="#27D590"/>
            ) : (
              <path d="M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18ZM10 6C10.5523 6 11 6.44772 11 7V10C11 10.5523 10.5523 11 10 11C9.44772 11 9 10.5523 9 10V7C9 6.44772 9.44772 6 10 6ZM10 14C10.5523 14 11 13.5523 11 13C11 12.4477 10.5523 12 10 12C9.44772 12 9 12.4477 9 13C9 13.5523 9.44772 14 10 14Z" fill="#FF7373"/>
            )}
          </svg>
          <span className="alert-text">
            {summary.all_complete
              ? "All required steps complete"
              : `${summary.missing_items.length} required step${summary.missing_items.length > 1 ? "s" : ""} need${summary.missing_items.length === 1 ? "s" : ""} attention before provisioning`}
          </span>
        </div>
      )}

      {/* Summary */}
      <div>
        <div className="input-label" style={{ marginBottom: "var(--spacing-2)" }}>Configuration summary</div>
        <div className="input-hint" style={{ marginBottom: "var(--spacing-4)" }}>
          A summary of all configuration steps for this tenant.
        </div>

        {summary?.items.map((item) => (
          <div key={item.section} className="summary-item">
            <div>
              <div className="summary-item-label">{item.section}</div>
              <div className="summary-item-value">{item.description}</div>
            </div>
            {item.completed ? (
              <span className="summary-tag completed">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Completed
              </span>
            ) : (
              <span
                className="summary-tag incomplete"
                onClick={() => handleGoToSection(item.section)}
              >
                Go to {item.section.toLowerCase()}
                <img
                  src={`${BASE}/icons/arrow-right.svg`}
                  alt=""
                  width={12}
                  height={12}
                />
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="wizard-actions">
        <button
          className={`btn ${provisionSent ? "btn-outline" : "btn-primary"}`}
          onClick={handleProvision}
          disabled={!canProvision || provisioning}
          style={provisionSent ? { background: "var(--color-success)", borderColor: "var(--color-success)", color: "white" } : undefined}
        >
          {provisionSent ? (
            <>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 8L6 11L13 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Provision tenant request sent
            </>
          ) : provisioning ? (
            "Provisioning..."
          ) : (
            "Provision tenant"
          )}
        </button>
      </div>
    </>
  );
}
