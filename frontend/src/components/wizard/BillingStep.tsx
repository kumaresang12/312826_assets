import { useState } from "react";
import { updateTenantBilling } from "../../api-client";
import type { Tenant, TenantBillingUpdate } from "../../types";

interface BillingStepProps {
  tenant: Tenant;
  onUpdate: (tenant: Tenant) => void;
  onNext: () => void;
}

const PAYMENT_METHODS = [
  "Invoice",
  "Credit Card",
  "Bank Transfer",
  "Purchase Order",
];

export default function BillingStep({ tenant, onUpdate, onNext }: BillingStepProps) {
  const [formData, setFormData] = useState<TenantBillingUpdate>({
    payment_method: tenant.billing.payment_method || "",
    invoicing_email: tenant.billing.invoicing_email || "",
    billing_address: tenant.billing.billing_address || "",
  });
  const [paymentMethodOpen, setPaymentMethodOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTenantBilling(tenant.id, formData);
      onUpdate(updated);
      onNext();
    } catch (error) {
      console.error("Failed to save billing:", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="wizard-content-header">
        <h2 className="wizard-content-title">Billing</h2>
        <p className="wizard-content-subtitle">
          Configure payment method and invoicing details for this tenant.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-6)" }}>
        {/* Payment Method */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Payment method</div>
            <div className="input-hint">Select the preferred payment method for this tenant.</div>
          </div>
          <div className="form-row-input">
            <div className="dropdown">
              <button
                type="button"
                className="dropdown-trigger"
                onClick={() => setPaymentMethodOpen(!paymentMethodOpen)}
              >
                <span>{formData.payment_method || "Select payment method"}</span>
                <svg className="dropdown-arrow" viewBox="0 0 20 20" fill="none">
                  <path d="M5 8L10 13L15 8" stroke="#667085" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              {paymentMethodOpen && (
                <div className="dropdown-menu">
                  {PAYMENT_METHODS.map((method) => (
                    <div
                      key={method}
                      className={`dropdown-item ${formData.payment_method === method ? "selected" : ""}`}
                      onClick={() => {
                        setFormData({ ...formData, payment_method: method });
                        setPaymentMethodOpen(false);
                      }}
                    >
                      <span>{method}</span>
                      {formData.payment_method === method && (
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

        {/* Invoicing Email */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Invoicing email</div>
            <div className="input-hint">Email address for sending invoices and billing notifications.</div>
          </div>
          <div className="form-row-input">
            <input
              type="email"
              className="input"
              placeholder="billing@company.com"
              value={formData.invoicing_email}
              onChange={(e) => setFormData({ ...formData, invoicing_email: e.target.value })}
            />
          </div>
        </div>

        {/* Billing Address */}
        <div className="form-row">
          <div className="form-row-label">
            <div className="input-label">Billing address</div>
            <div className="input-hint">Address for invoicing purposes.</div>
          </div>
          <div className="form-row-input">
            <textarea
              className="textarea"
              placeholder="Enter billing address..."
              value={formData.billing_address}
              onChange={(e) => setFormData({ ...formData, billing_address: e.target.value })}
              style={{ minHeight: "100px" }}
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
