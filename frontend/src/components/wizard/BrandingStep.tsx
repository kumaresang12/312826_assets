import { useState } from "react";
import { updateTenantBranding, detectBranding } from "../../api-client";
import type { Tenant, TenantBrandingUpdate } from "../../types";

interface BrandingStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

export default function BrandingStep({ tenant, onUpdate, onNext }: BrandingStepProps) {
  const [formData, setFormData] = useState<TenantBrandingUpdate>({
    website_url: tenant.branding.website_url || "",
    logo_url: tenant.branding.logo_url || "",
    primary_color: tenant.branding.primary_color || "",
    secondary_color: tenant.branding.secondary_color || "",
  });
  const [detected, setDetected] = useState({
    primary_color: tenant.branding.detected_primary_color || "",
    secondary_color: tenant.branding.detected_secondary_color || "",
    logo: tenant.branding.detected_logo || "",
  });
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleDetect = async () => {
    if (!formData.website_url) return;
    setDetecting(true);
    try {
      const result = await detectBranding(tenant.id, formData.website_url);
      setDetected({
        primary_color: result.detected_primary_color,
        secondary_color: result.detected_secondary_color,
        logo: result.detected_logo,
      });
      // Auto-fill if manual fields are empty
      if (!formData.primary_color) {
        setFormData((prev) => ({ ...prev, primary_color: result.detected_primary_color }));
      }
      if (!formData.secondary_color) {
        setFormData((prev) => ({ ...prev, secondary_color: result.detected_secondary_color }));
      }
    } catch (error) {
      console.error("Failed to detect branding:", error);
    } finally {
      setDetecting(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantBranding(tenant.id, formData);
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save branding:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Branding</h2>
        <p className="wizard-content-subtitle">
          Customise the visual identity of this tenant's R.AI environment.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-6)" }}>
        {/* Detect from website */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Detect from website</div>
            <div className="input-hint">
              Enter the tenant's website URL and R.AI will automatically extract their brand colors and logo.
            </div>
          </div>
          <div className="form-row-input" style={{ display: "flex", gap: "var(--spacing-2)" }}>
            <input
              type="url"
              className="input"
              placeholder="http://"
              value={formData.website_url}
              onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
              style={{ flex: 1 }}
            />
            <button
              className="btn btn-outline"
              onClick={handleDetect}
              disabled={detecting || !formData.website_url}
            >
              {detecting ? "Detecting..." : "Detect"}
            </button>
          </div>
        </div>

        {/* Detected Branding */}
        {(detected.primary_color || detected.secondary_color) && (
          <div className="branding-preview">
            <div className="branding-preview-title">Detected branding</div>
            <div className="branding-colors">
              {detected.primary_color && (
                <div className="branding-color">
                  <div
                    className="branding-color-swatch"
                    style={{ background: detected.primary_color }}
                  />
                  <div className="branding-color-label">Primary color</div>
                  <div className="branding-color-value">{detected.primary_color}</div>
                </div>
              )}
              {detected.secondary_color && (
                <div className="branding-color">
                  <div
                    className="branding-color-swatch"
                    style={{ background: detected.secondary_color }}
                  />
                  <div className="branding-color-label">Secondary color</div>
                  <div className="branding-color-value">{detected.secondary_color}</div>
                </div>
              )}
            </div>
            {detected.logo && (
              <div style={{ marginTop: "var(--spacing-4)" }}>
                <div className="branding-color-label">Logo</div>
                <div className="branding-color-value" style={{ marginTop: "var(--spacing-1)" }}>
                  Extracted from homepage, review before saving
                </div>
              </div>
            )}
          </div>
        )}

        {/* Manual Overrides */}
        <div style={{ marginTop: "var(--spacing-4)" }}>
          <div className="input-label" style={{ marginBottom: "var(--spacing-2)" }}>Manual overrides</div>
          <div className="input-hint" style={{ marginBottom: "var(--spacing-4)" }}>
            Upload assets directly or enter values to override anything detected above.
          </div>

          {/* Logo */}
          <div className="form-row">
            <div className="form-row-label">
              <div className="input-label">Logo</div>
              <div className="input-hint">Displayed in the platform header and emails. SVG or PNG recommended.</div>
            </div>
            <div className="form-row-input">
              <div
                style={{
                  border: "2px dashed var(--color-border)",
                  borderRadius: "var(--radius-md)",
                  padding: "var(--spacing-6)",
                  textAlign: "center",
                  cursor: "pointer",
                }}
              >
                <div style={{ color: "var(--color-text-secondary)", fontSize: "14px" }}>
                  Click to upload or drag and drop
                </div>
                <div style={{ color: "var(--color-text-muted)", fontSize: "12px", marginTop: "var(--spacing-1)" }}>
                  SVG, PNG up to 10MB
                </div>
              </div>
            </div>
          </div>

          {/* Primary Color */}
          <div className="form-row">
            <div className="form-row-label">
              <div className="input-label">Primary colour</div>
              <div className="input-hint">Used for buttons, highlights, and active states.</div>
            </div>
            <div className="form-row-input" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-border)",
                  background: formData.primary_color || "#FFFFFF",
                  flexShrink: 0,
                }}
              />
              <input
                type="text"
                className="input"
                placeholder="#C8102E"
                value={formData.primary_color}
                onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
              />
            </div>
          </div>

          {/* Secondary Color */}
          <div className="form-row">
            <div className="form-row-label">
              <div className="input-label">Secondary colour</div>
              <div className="input-hint">Used for accents and supporting elements.</div>
            </div>
            <div className="form-row-input" style={{ display: "flex", alignItems: "center", gap: "var(--spacing-2)" }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--color-border)",
                  background: formData.secondary_color || "#FFFFFF",
                  flexShrink: 0,
                }}
              />
              <input
                type="text"
                className="input"
                placeholder="#1E3A5F"
                value={formData.secondary_color}
                onChange={(e) => setFormData({ ...formData, secondary_color: e.target.value })}
              />
            </div>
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
