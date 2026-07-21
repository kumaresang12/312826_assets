import { useState, useEffect } from "react";
import { updateTenantAuthorisations, listIdentityProviders, listAvailableOwners } from "../../api-client";
import type { Tenant, IdentityProvider, AvailableOwner, OwnerStatus } from "../../types";

interface AuthorisationsStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

function OwnerStatusBadge({ status }: { status: OwnerStatus }) {
  const getStatusClass = () => {
    switch (status) {
      case "Active":
        return "active";
      case "Pending":
        return "provisioning";
      case "Inactive":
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

export default function AuthorisationsStep({ tenant, onUpdate, onNext }: AuthorisationsStepProps) {
  const [identityProviders, setIdentityProviders] = useState<IdentityProvider[]>([]);
  const [availableOwners, setAvailableOwners] = useState<AvailableOwner[]>([]);
  const [selectedIdp, setSelectedIdp] = useState(tenant.authorisation.identity_provider_id || "");
  const [selectedOwnerIds, setSelectedOwnerIds] = useState<string[]>(
    tenant.authorisation.owners.map((o) => o.user_id)
  );
  const [idpOpen, setIdpOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [idps, owners] = await Promise.all([
        listIdentityProviders(),
        listAvailableOwners(),
      ]);
      setIdentityProviders(idps);
      setAvailableOwners(owners);
    } catch (error) {
      console.error("Failed to load data:", error);
    }
  };

  const handleAddOwner = (ownerId: string) => {
    if (!selectedOwnerIds.includes(ownerId)) {
      setSelectedOwnerIds([...selectedOwnerIds, ownerId]);
    }
    setOwnerOpen(false);
  };

  const handleRemoveOwner = (ownerId: string) => {
    setSelectedOwnerIds(selectedOwnerIds.filter((id) => id !== ownerId));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantAuthorisations(tenant.id, {
        identity_provider_id: selectedIdp || undefined,
        owner_ids: selectedOwnerIds,
      });
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save authorisations:", error);
    } finally {
      setSaving(false);
    }
  };

  const selectedIdpName = identityProviders.find((idp) => idp.id === selectedIdp)?.name || "";
  const existingOwners = tenant.authorisation.owners;

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Authorisations</h2>
        <p className="wizard-content-subtitle">
          Assign tenant owners and configure the identity provider.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-6)" }}>
        {/* Identity Provider */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Identity provider</div>
            <div className="input-hint">Select the Keycloak realm that will handle authentication for this tenant.</div>
          </div>
          <div className="form-row-input">
            <div className="dropdown">
              <button
                type="button"
                className="dropdown-trigger"
                onClick={() => setIdpOpen(!idpOpen)}
              >
                <span>{selectedIdpName || "Select identity provider"}</span>
                <svg className="dropdown-arrow" viewBox="0 0 20 20" fill="none">
                  <path d="M5 8L10 13L15 8" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {idpOpen && (
                <div className="dropdown-menu">
                  {identityProviders.map((idp) => (
                    <div
                      key={idp.id}
                      className={`dropdown-item ${selectedIdp === idp.id ? "selected" : ""}`}
                      onClick={() => {
                        setSelectedIdp(idp.id);
                        setIdpOpen(false);
                      }}
                    >
                      <span>{idp.name}</span>
                      {selectedIdp === idp.id && (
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

        {/* Tenant Owners */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Tenant owners</div>
            <div className="input-hint">Assign owners who can administer this tenant environment.</div>
          </div>
          <div className="form-row-input">
            <div className="dropdown">
              <button
                type="button"
                className="dropdown-trigger"
                onClick={() => setOwnerOpen(!ownerOpen)}
              >
                <span>Search owner</span>
                <svg className="dropdown-arrow" viewBox="0 0 20 20" fill="none">
                  <path d="M5 8L10 13L15 8" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {ownerOpen && (
                <div className="dropdown-menu">
                  {availableOwners
                    .filter((o) => !selectedOwnerIds.includes(o.id))
                    .map((owner) => (
                      <div
                        key={owner.id}
                        className="dropdown-item"
                        onClick={() => handleAddOwner(owner.id)}
                      >
                        <div>
                          <div>{owner.name}</div>
                          <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>
                            {owner.email}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Owners List */}
        {(selectedOwnerIds.length > 0 || existingOwners.length > 0) && (
          <div style={{ marginTop: "var(--spacing-4)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "var(--spacing-2)" }}>
              <div className="input-label">Name</div>
              <div className="input-label">Status</div>
            </div>
            {existingOwners.map((owner) => (
              <div key={owner.id} className="owner-row">
                <div className="owner-info">
                  <div className="owner-avatar" />
                  <div>
                    <div className="owner-name">{owner.name}</div>
                    <div className="owner-email">{owner.email}</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
                  <OwnerStatusBadge status={owner.status} />
                  <button
                    className="delete-btn"
                    onClick={() => handleRemoveOwner(owner.user_id)}
                  >
                    <svg className="delete-btn-icon" viewBox="0 0 16 16" fill="none">
                      <path d="M4 4L12 12M4 12L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
              </div>
            ))}
            {selectedOwnerIds
              .filter((id) => !existingOwners.some((o) => o.user_id === id))
              .map((ownerId) => {
                const owner = availableOwners.find((o) => o.id === ownerId);
                if (!owner) return null;
                return (
                  <div key={ownerId} className="owner-row">
                    <div className="owner-info">
                      <div className="owner-avatar" />
                      <div>
                        <div className="owner-name">{owner.name}</div>
                        <div className="owner-email">{owner.email}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-3)" }}>
                      <OwnerStatusBadge status="Pending" />
                      <button
                        className="delete-btn"
                        onClick={() => handleRemoveOwner(ownerId)}
                      >
                        <svg className="delete-btn-icon" viewBox="0 0 16 16" fill="none">
                          <path d="M4 4L12 12M4 12L12 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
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
