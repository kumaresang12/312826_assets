import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  getTenant,
  updateTenant,
  listIndustries,
  listRegions,
  listHeadcountRanges,
  getTenantTowers,
  reprovisionTenantTower,
} from "../api-client";
import type {
  TenantResponse,
  TenantUpdateRequest,
  IndustryResponse,
  HeadcountRangeResponse,
  TenantTowerResponse,
  ProvisioningStatus,
  HeadcountRange,
} from "../types";

type WizardStep =
  | "profile"
  | "towers"
  | "configuration"
  | "entitlements"
  | "authorisations"
  | "global-policy"
  | "branding"
  | "billing"
  | "finalise";

const WIZARD_STEPS: { id: WizardStep; label: string }[] = [
  { id: "profile", label: "Profile" },
  { id: "towers", label: "Towers" },
  { id: "configuration", label: "Configuration" },
  { id: "entitlements", label: "Entitlements" },
  { id: "authorisations", label: "Authorisations" },
  { id: "global-policy", label: "Global Policy" },
  { id: "branding", label: "Branding" },
  { id: "billing", label: "Billing" },
  { id: "finalise", label: "Finalise" },
];

interface TenantProfileFormData {
  name: string;
  region: string;
  industry: string;
  headcount_range: string;
  mission: string;
}

const provisioningStatusLabels: Record<ProvisioningStatus, string> = {
  not_started: "Not started",
  pending: "Provisioning",
  in_progress: "Provisioning",
  success: "Ready",
  failed: "Failed",
};

export default function TenantProfileWizard() {
  const { id } = useParams<{ id: string }>();
  const [currentStep, setCurrentStep] = useState<WizardStep>("profile");
  const [tenant, setTenant] = useState<TenantResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reference data
  const [industries, setIndustries] = useState<IndustryResponse[]>([]);
  const [headcountRanges, setHeadcountRanges] = useState<HeadcountRangeResponse[]>([]);

  // Form state
  const [formData, setFormData] = useState<TenantProfileFormData>({
    name: "",
    region: "",
    industry: "",
    headcount_range: "",
    mission: "",
  });

  // Dropdown states
  const [industryDropdownOpen, setIndustryDropdownOpen] = useState(false);
  const [headcountDropdownOpen, setHeadcountDropdownOpen] = useState(false);

  // Towers state
  const [towers, setTowers] = useState<TenantTowerResponse[]>([]);
  const [towersLoading, setTowersLoading] = useState(false);
  const [reprovisioningTowerId, setReprovisioningTowerId] = useState<string | null>(null);

  const fetchTenant = useCallback(async () => {
    if (!id) return;
    try {
      const data = await getTenant(id);
      setTenant(data);
      setFormData({
        name: data.name || "",
        region: data.region || "",
        industry: data.industry || "",
        headcount_range: data.headcount_range || "",
        mission: data.mission || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tenant");
    }
  }, [id]);

  const fetchReferenceData = useCallback(async () => {
    try {
      const [industriesData, , headcountData] = await Promise.all([
        listIndustries(),
        listRegions(),
        listHeadcountRanges(),
      ]);
      setIndustries(industriesData);
      setHeadcountRanges(headcountData);
    } catch (err) {
      console.error("Failed to load reference data:", err);
    }
  }, []);

  const fetchTowers = useCallback(async () => {
    if (!id) return;
    setTowersLoading(true);
    try {
      const data = await getTenantTowers(id);
      setTowers(data);
    } catch (err) {
      console.error("Failed to load towers:", err);
    } finally {
      setTowersLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchTenant(), fetchReferenceData()]);
      setLoading(false);
    };
    loadData();
  }, [fetchTenant, fetchReferenceData]);

  useEffect(() => {
    if (currentStep === "towers" && towers.length === 0) {
      fetchTowers();
    }
  }, [currentStep, towers.length, fetchTowers]);

  const handleInputChange = (field: keyof TenantProfileFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = async () => {
    if (!id || !tenant) return;

    // Validate required fields
    if (!formData.name.trim()) {
      setError("Tenant name is required");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const updateData: TenantUpdateRequest = {
        name: formData.name,
        region: formData.region || undefined,
        industry: formData.industry || undefined,
        headcount_range: (formData.headcount_range || undefined) as HeadcountRange | undefined,
        mission: formData.mission || undefined,
      };
      await updateTenant(id, updateData);
      // Navigate to next step (Towers)
      setCurrentStep("towers");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save tenant");
    } finally {
      setSaving(false);
    }
  };

  const handleTowersNext = async () => {
    // Navigate to Configuration step (placeholder for now)
    setCurrentStep("configuration");
  };

  const handleTowersBack = () => {
    setCurrentStep("profile");
  };

  const handleReprovision = async (towerId: string) => {
    if (!id) return;
    setReprovisioningTowerId(towerId);
    setError(null);
    try {
      const updatedTower = await reprovisionTenantTower(id, towerId);
      setTowers((prev) =>
        prev.map((t) => (t.tower_id === towerId ? updatedTower : t))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to re-provision tower");
    } finally {
      setReprovisioningTowerId(null);
    }
  };

  const handleStepClick = (step: WizardStep) => {
    // Only allow navigating to completed or current step
    const currentIndex = WIZARD_STEPS.findIndex((s) => s.id === currentStep);
    const targetIndex = WIZARD_STEPS.findIndex((s) => s.id === step);
    if (targetIndex <= currentIndex) {
      setCurrentStep(step);
    }
  };

  const getSelectedIndustryName = () => {
    const industry = industries.find((i) => i.code === formData.industry);
    return industry?.name || "";
  };

  const getSelectedHeadcountLabel = () => {
    const range = headcountRanges.find((h) => h.code === formData.headcount_range);
    return range?.label || "";
  };

  const getTenantStatusLabel = () => {
    if (!tenant) return "Drafting";
    const hasFailedTower = towers.some((t) => t.provisioning_status === "failed");
    if (hasFailedTower) return "Provisioning failed";
    return tenant.status === "drafting" ? "Drafting" : tenant.status.replace(/_/g, " ");
  };

  const getTenantStatusClass = () => {
    if (!tenant) return "drafting";
    const hasFailedTower = towers.some((t) => t.provisioning_status === "failed");
    if (hasFailedTower) return "failed";
    return tenant.status;
  };

  if (loading) {
    return (
      <div className="wizard-container">
        <div className="wizard-loading">Loading...</div>
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="wizard-container">
        <div className="wizard-error">Tenant not found</div>
      </div>
    );
  }

  return (
    <div className="wizard-layout">
      {/* Wizard Sidebar */}
      <aside className="wizard-sidebar">
        <div className="wizard-sidebar-header">
          <span className="wizard-sidebar-title">Tenant Settings</span>
          <div className="wizard-status-tag">
            <span className={`wizard-status-dot ${getTenantStatusClass()}`} />
            <span className="wizard-status-text">{getTenantStatusLabel()}</span>
          </div>
        </div>
        <nav className="wizard-steps">
          {WIZARD_STEPS.map((step, index) => {
            const currentIndex = WIZARD_STEPS.findIndex((s) => s.id === currentStep);
            const isActive = step.id === currentStep;
            const isCompleted = index < currentIndex;
            const isDisabled = index > currentIndex;

            return (
              <button
                key={step.id}
                className={`wizard-step ${
                  isActive ? "active" : isCompleted ? "completed" : "pending"
                } ${isDisabled ? "disabled" : ""}`}
                onClick={() => handleStepClick(step.id)}
                disabled={isDisabled}
              >
                <span
                  className={`wizard-step-indicator ${
                    isActive ? "active" : isCompleted ? "completed" : "pending"
                  }`}
                />
                <span className="wizard-step-label">{step.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Wizard Content */}
      <main className="wizard-content">
        {currentStep === "profile" && (
          <>
            <div className="wizard-content-header">
              <h1 className="wizard-title">Tenant Profile</h1>
              <p className="wizard-subtitle">Update your tenant profile details here.</p>
            </div>

            {error && <div className="wizard-error-banner">{error}</div>}

            <div className="wizard-form">
              {/* Tenant ID - Read Only */}
              <div className="wizard-form-row">
                <div className="wizard-form-label-group">
                  <label className="wizard-form-label">Tenant id</label>
                  <span className="wizard-form-hint">Unique identifier for the tenant</span>
                </div>
                <div className="wizard-form-input-group">
                  <input
                    type="text"
                    className="wizard-form-input readonly"
                    value={tenant.id}
                    readOnly
                    disabled
                  />
                </div>
              </div>

              {/* Tenant Name */}
              <div className="wizard-form-row">
                <div className="wizard-form-label-group">
                  <label className="wizard-form-label">Tenant name</label>
                  <span className="wizard-form-hint">Name of the tenant</span>
                </div>
                <div className="wizard-form-input-group">
                  <input
                    type="text"
                    className="wizard-form-input"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    placeholder="Tenant name"
                  />
                </div>
              </div>

              {/* Region */}
              <div className="wizard-form-row">
                <div className="wizard-form-label-group">
                  <label className="wizard-form-label">Region</label>
                  <span className="wizard-form-hint">Deployment or operational region</span>
                </div>
                <div className="wizard-form-input-group">
                  <input
                    type="text"
                    className="wizard-form-input"
                    value={formData.region}
                    onChange={(e) => handleInputChange("region", e.target.value)}
                    placeholder="us-east-1"
                  />
                </div>
              </div>

              {/* Industry Dropdown */}
              <div className="wizard-form-row">
                <div className="wizard-form-label-group">
                  <label className="wizard-form-label">Industry</label>
                  <span className="wizard-form-hint">
                    Helps R.AI agents contextualise domain-specific workflows and terminology.
                  </span>
                </div>
                <div className="wizard-form-input-group">
                  <div className="wizard-dropdown">
                    <button
                      type="button"
                      className="wizard-dropdown-trigger"
                      onClick={() => {
                        setIndustryDropdownOpen(!industryDropdownOpen);
                        setHeadcountDropdownOpen(false);
                      }}
                    >
                      <span className={formData.industry ? "" : "placeholder"}>
                        {getSelectedIndustryName() || "Select industry"}
                      </span>
                      <ChevronDownIcon />
                    </button>
                    {industryDropdownOpen && (
                      <div className="wizard-dropdown-menu">
                        {industries.map((industry) => (
                          <button
                            key={industry.code}
                            type="button"
                            className={`wizard-dropdown-item ${
                              formData.industry === industry.code ? "selected" : ""
                            }`}
                            onClick={() => {
                              handleInputChange("industry", industry.code);
                              setIndustryDropdownOpen(false);
                            }}
                          >
                            <span>{industry.name}</span>
                            {formData.industry === industry.code && <CheckIcon />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Headcount Range Dropdown */}
              <div className="wizard-form-row">
                <div className="wizard-form-label-group">
                  <label className="wizard-form-label">Headcount range</label>
                  <span className="wizard-form-hint">
                    Used to calibrate capacity defaults and entitlement recommendations.
                  </span>
                </div>
                <div className="wizard-form-input-group">
                  <div className="wizard-dropdown">
                    <button
                      type="button"
                      className="wizard-dropdown-trigger"
                      onClick={() => {
                        setHeadcountDropdownOpen(!headcountDropdownOpen);
                        setIndustryDropdownOpen(false);
                      }}
                    >
                      <span className={formData.headcount_range ? "" : "placeholder"}>
                        {getSelectedHeadcountLabel() || "Select headcount range"}
                      </span>
                      <ChevronDownIcon />
                    </button>
                    {headcountDropdownOpen && (
                      <div className="wizard-dropdown-menu">
                        {headcountRanges.map((range) => (
                          <button
                            key={range.code}
                            type="button"
                            className={`wizard-dropdown-item ${
                              formData.headcount_range === range.code ? "selected" : ""
                            }`}
                            onClick={() => {
                              handleInputChange("headcount_range", range.code);
                              setHeadcountDropdownOpen(false);
                            }}
                          >
                            <span>{range.label}</span>
                            {formData.headcount_range === range.code && <CheckIcon />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Mission Textarea */}
              <div className="wizard-form-row">
                <div className="wizard-form-label-group">
                  <label className="wizard-form-label">Mission</label>
                  <span className="wizard-form-hint">
                    Describe what this organisation exists to do. Sent as background context to all
                    AI interactions on this tenant.
                  </span>
                </div>
                <div className="wizard-form-input-group">
                  <textarea
                    className="wizard-form-textarea"
                    value={formData.mission}
                    onChange={(e) => handleInputChange("mission", e.target.value)}
                    placeholder="Enter a description..."
                    rows={6}
                  />
                </div>
              </div>
            </div>

            <div className="wizard-actions">
              <button
                className="wizard-next-btn"
                onClick={handleNext}
                disabled={saving}
              >
                {saving ? "Saving..." : "Next"}
              </button>
            </div>
          </>
        )}

        {currentStep === "towers" && (
          <>
            <div className="wizard-content-header">
              <h1 className="wizard-title">Tenant towers (platform modules)</h1>
              <p className="wizard-subtitle">
                Configure which Reinvention towers are enabled for this tenant environment.
              </p>
            </div>

            {error && <div className="wizard-error-banner">{error}</div>}

            {towersLoading ? (
              <div className="towers-loading">Loading towers...</div>
            ) : (
              <div className="towers-list">
                {towers.map((tower) => (
                  <div
                    key={tower.tower_id}
                    className={`tower-item ${tower.provisioning_status === "failed" ? "failed" : ""}`}
                  >
                    <div className="tower-item-content">
                      <div className="tower-name">{tower.tower_name}</div>
                      <div className="tower-row">
                        <div className="tower-description">
                          {tower.tower_description}
                        </div>
                        <div className="tower-status-container">
                          <div className="tower-status-tag">
                            <span className={`tower-status-dot ${tower.provisioning_status}`} />
                            <span className="tower-status-text">
                              {provisioningStatusLabels[tower.provisioning_status]}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    {tower.provisioning_status === "failed" && (
                      <div className="tower-error-row">
                        <div className="tower-error-message">
                          Contact the tower team to identify the issue before re-running.
                          {tower.contact_email && (
                            <>
                              {" → "}
                              <a href={`mailto:${tower.contact_email}`}>{tower.contact_email}</a>
                            </>
                          )}
                        </div>
                        <button
                          className="tower-rerun-btn"
                          onClick={() => handleReprovision(tower.tower_id)}
                          disabled={reprovisioningTowerId === tower.tower_id}
                        >
                          {reprovisioningTowerId === tower.tower_id ? "Re-running..." : "Re-run"}
                          <RefreshIcon />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="wizard-actions-towers">
              <button className="wizard-back-btn" onClick={handleTowersBack}>
                Back
              </button>
              <button className="wizard-next-btn" onClick={handleTowersNext}>
                Next
              </button>
            </div>
          </>
        )}

        {currentStep !== "profile" && currentStep !== "towers" && (
          <div className="wizard-placeholder">
            <p>{currentStep.charAt(0).toUpperCase() + currentStep.slice(1).replace(/-/g, " ")} configuration will be implemented in a future build.</p>
            <button
              className="wizard-back-btn"
              onClick={() => setCurrentStep("towers")}
            >
              Back to Towers
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

// Icons
function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="dropdown-icon">
      <path d="M5 8L10 13L15 8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="check-icon">
      <path d="M4 10L8 14L16 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 10C2 5.58 5.58 2 10 2C12.76 2 15.21 3.34 16.72 5.42L18 4V8H14L15.53 6.47C14.31 4.96 12.28 4 10 4C6.69 4 4 6.69 4 10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 10C18 14.42 14.42 18 10 18C7.24 18 4.79 16.66 3.28 14.58L2 16V12H6L4.47 13.53C5.69 15.04 7.72 16 10 16C13.31 16 16 13.31 16 10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}