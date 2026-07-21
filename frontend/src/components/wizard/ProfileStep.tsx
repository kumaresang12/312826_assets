import { useState } from "react";
import { updateTenantProfile } from "../../api-client";
import type { Tenant, TenantProfileUpdate } from "../../types";

interface ProfileStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

const INDUSTRIES = [
  "Retail",
  "Consumer Goods",
  "Financial Services",
  "Health",
  "Pharmaceutical",
  "Public Sector",
  "Manufacturing",
  "Travel & Hospitality",
  "Technology",
  "Energy",
  "Telecommunications",
];

const HEADCOUNT_RANGES = [
  "1-50",
  "51-200",
  "201-500",
  "501-1000",
  "1001-5000",
  "5001-10000",
  "10,001+ Large enterprise",
];

export default function ProfileStep({ tenant, onUpdate, onNext }: ProfileStepProps) {
  const [formData, setFormData] = useState<TenantProfileUpdate>({
    tenant_name: tenant.profile.tenant_name || "",
    region: tenant.profile.region || "",
    industry: tenant.profile.industry || "",
    headcount_range: tenant.profile.headcount_range || "",
    mission: tenant.profile.mission || "",
    organization_name: tenant.profile.organization_name || "",
  });
  const [industryOpen, setIndustryOpen] = useState(false);
  const [headcountOpen, setHeadcountOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantProfile(tenant.id, formData);
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save profile:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Tenant Profile</h2>
        <p className="wizard-content-subtitle">Update your tenant profile details here.</p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-6)" }}>
        {/* Tenant ID */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Tenant id</div>
            <div className="input-hint">Unique identifier for the tenant</div>
          </div>
          <div className="form-row-input">
            <input
              type="text"
              className="input"
              value={tenant.id}
              disabled
              style={{ background: "var(--color-surface)" }}
            />
          </div>
        </div>

        {/* Tenant Name */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Tenant name</div>
            <div className="input-hint">Name of the tenant</div>
          </div>
          <div className="form-row-input">
            <input
              type="text"
              className="input"
              placeholder="Tenant name"
              value={formData.tenant_name}
              onChange={(e) => setFormData({ ...formData, tenant_name: e.target.value })}
            />
          </div>
        </div>

        {/* Region */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Region</div>
            <div className="input-hint">Deployment or operational region</div>
          </div>
          <div className="form-row-input">
            <input
              type="text"
              className="input"
              placeholder="us-east-1"
              value={formData.region}
              onChange={(e) => setFormData({ ...formData, region: e.target.value })}
            />
          </div>
        </div>

        {/* Industry */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Industry</div>
            <div className="input-hint">Helps R.AI agents contextualise domain-specific workflows and terminology.</div>
          </div>
          <div className="form-row-input">
            <div className="dropdown">
              <button
                type="button"
                className="dropdown-trigger"
                onClick={() => setIndustryOpen(!industryOpen)}
              >
                <span>{formData.industry || "Select industry"}</span>
                <svg className="dropdown-arrow" viewBox="0 0 20 20" fill="none">
                  <path d="M5 8L10 13L15 8" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {industryOpen && (
                <div className="dropdown-menu">
                  {INDUSTRIES.map((industry) => (
                    <div
                      key={industry}
                      className={`dropdown-item ${formData.industry === industry ? "selected" : ""}`}
                      onClick={() => {
                        setFormData({ ...formData, industry });
                        setIndustryOpen(false);
                      }}
                    >
                      <span>{industry}</span>
                      {formData.industry === industry && (
                        <svg className="dropdown-check" viewBox="0 0 20 20" fill="none">
                          <path d="M4 10L8 14L16 6" stroke="#7F56D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Headcount Range */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Headcount range</div>
            <div className="input-hint">Used to calibrate capacity defaults and entitlement recommendations.</div>
          </div>
          <div className="form-row-input">
            <div className="dropdown">
              <button
                type="button"
                className="dropdown-trigger"
                onClick={() => setHeadcountOpen(!headcountOpen)}
              >
                <span>{formData.headcount_range || "Select headcount range"}</span>
                <svg className="dropdown-arrow" viewBox="0 0 20 20" fill="none">
                  <path d="M5 8L10 13L15 8" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {headcountOpen && (
                <div className="dropdown-menu">
                  {HEADCOUNT_RANGES.map((range) => (
                    <div
                      key={range}
                      className={`dropdown-item ${formData.headcount_range === range ? "selected" : ""}`}
                      onClick={() => {
                        setFormData({ ...formData, headcount_range: range });
                        setHeadcountOpen(false);
                      }}
                    >
                      <span>{range}</span>
                      {formData.headcount_range === range && (
                        <svg className="dropdown-check" viewBox="0 0 20 20" fill="none">
                          <path d="M4 10L8 14L16 6" stroke="#7F56D9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mission */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Mission</div>
            <div className="input-hint">Describe what this organisation exists to do. Sent as background context to all AI interactions on this tenant.</div>
          </div>
          <div className="form-row-input">
            <textarea
              className="textarea"
              placeholder="Enter a description..."
              value={formData.mission}
              onChange={(e) => setFormData({ ...formData, mission: e.target.value })}
              maxLength={2000}
            />
          </div>
        </div>

        {/* Organization Name */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Organization name</div>
            <div className="input-hint">Legal organization name</div>
          </div>
          <div className="form-row-input">
            <input
              type="text"
              className="input"
              placeholder="Organization name"
              value={formData.organization_name}
              onChange={(e) => setFormData({ ...formData, organization_name: e.target.value })}
            />
          </div>
        </div>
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
