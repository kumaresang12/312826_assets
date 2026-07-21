import { useState, useEffect, useCallback } from "react";
import { Routes, Route, useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { getTenant } from "../api-client";
import type { Tenant, TenantStatus, WizardStep } from "../types";
import ProfileStep from "./wizard/ProfileStep";
import TowersStep from "./wizard/TowersStep";
import ConfigurationStep from "./wizard/ConfigurationStep";
import EntitlementsStep from "./wizard/EntitlementsStep";
import AuthorisationsStep from "./wizard/AuthorisationsStep";
import PoliciesStep from "./wizard/PoliciesStep";
import BrandingStep from "./wizard/BrandingStep";
import BillingStep from "./wizard/BillingStep";
import FinaliseStep from "./wizard/FinaliseStep";
import ActivationStep from "./wizard/ActivationStep";

function StatusBadge({ status }: { status: TenantStatus }) {
  const getStatusClass = () => {
    switch (status) {
      case "Active":
        return "active";
      case "Ready for activation":
        return "ready";
      case "Drafting":
        return "drafting";
      case "Provisioning":
        return "provisioning";
      case "Suspended":
      case "Provisioning failed":
        return "failed";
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

const WIZARD_STEPS: { key: WizardStep; label: string; path: string }[] = [
  { key: "profile", label: "Profile", path: "profile" },
  { key: "towers", label: "Towers", path: "towers" },
  { key: "configuration", label: "Configuration", path: "configuration" },
  { key: "entitlements", label: "Entitlements", path: "entitlements" },
  { key: "authorisations", label: "Authorisations", path: "authorisations" },
  { key: "policies", label: "Global Policy", path: "policies" },
  { key: "branding", label: "Branding", path: "branding" },
  { key: "billing", label: "Billing", path: "billing" },
  { key: "finalise", label: "Finalise", path: "finalise" },
];

export default function TenantWizard() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);

  const currentStep = location.pathname.split("/").pop() || "profile";
  const currentStepIndex = WIZARD_STEPS.findIndex((s) => s.path === currentStep);

  const loadTenant = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const data = await getTenant(tenantId);
      setTenant(data);
    } catch (error) {
      console.error("Failed to load tenant:", error);
      navigate("/");
    } finally {
      setLoading(false);
    }
  }, [tenantId, navigate]);

  useEffect(() => {
    loadTenant();
  }, [loadTenant]);

  const handleNext = () => {
    if (currentStepIndex < WIZARD_STEPS.length - 1) {
      navigate(`/tenants/${tenantId}/${WIZARD_STEPS[currentStepIndex + 1].path}`);
    }
  };

  const handleTenantUpdate = (updatedTenant: Tenant) => {
    setTenant(updatedTenant);
  };

  const isStepCompleted = (stepKey: WizardStep): boolean => {
    if (!tenant) return false;
    switch (stepKey) {
      case "profile":
        return !!(tenant.profile.tenant_name && tenant.profile.industry);
      case "towers":
        return tenant.towers.some((t) => t.enabled);
      case "configuration":
        return true; // Optional
      case "entitlements":
        return true; // Optional
      case "authorisations":
        return tenant.authorisation.owners.length > 0 && !!tenant.authorisation.identity_provider_id;
      case "policies":
        return true; // Optional
      case "branding":
        return true; // Optional
      case "billing":
        return true; // Optional
      case "finalise":
        return tenant.status !== "Drafting";
      default:
        return false;
    }
  };

  const isStepActive = (stepPath: string) => currentStep === stepPath;

  // Check if we need to show activation step
  const showActivation = tenant && (tenant.status === "Ready for activation" || tenant.status === "Provisioning" || tenant.status === "Active");

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        Loading...
      </div>
    );
  }

  if (!tenant) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        Tenant not found
      </div>
    );
  }

  return (
    <div className="wizard-layout">
      {/* Sidebar */}
      <div className="wizard-sidebar">
        <div className="wizard-sidebar-header">
          <div className="wizard-sidebar-title">Tenant Settings</div>
          <div style={{ marginTop: "var(--spacing-2)" }}>
            <StatusBadge status={tenant.status} />
          </div>
        </div>
        
        <nav className="wizard-steps">
          {WIZARD_STEPS.map((step) => (
            <Link
              key={step.key}
              to={`/tenants/${tenantId}/${step.path}`}
              className={`wizard-step ${isStepActive(step.path) ? "active" : ""} ${isStepCompleted(step.key) ? "completed" : ""}`}
              style={{ textDecoration: "none" }}
            >
              <div className="wizard-step-indicator">
                {isStepCompleted(step.key) && (
                  <svg width="8" height="6" viewBox="0 0 8 6" fill="none">
                    <path d="M1 3L3 5L7 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </div>
              <span className="wizard-step-label">{step.label}</span>
            </Link>
          ))}
          
          {showActivation && (
            <Link
              to={`/tenants/${tenantId}/activation`}
              className={`wizard-step ${currentStep === "activation" ? "active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              <div className="wizard-step-indicator" style={{ borderColor: "var(--color-accent)" }} />
              <span className="wizard-step-label">Activation</span>
            </Link>
          )}
        </nav>
      </div>

      {/* Content */}
      <div className="wizard-content">
        <Routes>
          <Route
            path="profile"
            element={
              <ProfileStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="towers"
            element={
              <TowersStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="configuration"
            element={
              <ConfigurationStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="entitlements"
            element={
              <EntitlementsStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="authorisations"
            element={
              <AuthorisationsStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="policies"
            element={
              <PoliciesStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="branding"
            element={
              <BrandingStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="billing"
            element={
              <BillingStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
                onNext={handleNext}
              />
            }
          />
          <Route
            path="finalise"
            element={
              <FinaliseStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
              />
            }
          />
          <Route
            path="activation"
            element={
              <ActivationStep
                tenant={tenant}
                onUpdate={handleTenantUpdate}
              />
            }
          />
        </Routes>
      </div>
    </div>
  );
}
