/**
 * Loan Application Form for creating new applications
 */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, AlertCircle } from "lucide-react";
import Header from "./Header";
import {
  createApplication,
  getCustomers,
  getLoanProducts,
  calculateEMI,
} from "../api-client";
import type {
  LoanApplicationCreate,
  LoanProduct,
  Customer,
  LoanType,
  EmploymentType,
  PropertyDetails,
  VehicleDetails,
  BusinessDetails,
  CoApplicant,
  EMICalculationResult,
} from "../types";

const LOAN_TYPES: LoanType[] = ["PERSONAL", "HOME", "AUTO", "SME"];
const EMPLOYMENT_TYPES: EmploymentType[] = [
  "SALARIED",
  "SELF_EMPLOYED",
  "BUSINESS_OWNER",
  "RETIRED",
  "UNEMPLOYED",
];

interface FormState {
  customer_id: string;
  loan_type: LoanType;
  requested_amount: number;
  tenure_months: number;
  purpose: string;
  employment_type: EmploymentType | "";
  monthly_income: number;
  // Property details for Home loans
  property_type: string;
  property_value: number;
  property_city: string;
  property_state: string;
  // Vehicle details for Auto loans
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  ex_showroom_price: number;
  on_road_price: number;
  // Business details for SME loans
  business_name: string;
  business_type: string;
  registration_number: string;
  years_in_operation: number;
  annual_turnover: number;
  // Co-applicant
  has_co_applicant: boolean;
  co_applicant_name: string;
  co_applicant_relationship: string;
  co_applicant_dob: string;
  co_applicant_pan: string;
  co_applicant_income: number;
  co_applicant_employment: EmploymentType | "";
}

const initialFormState: FormState = {
  customer_id: "",
  loan_type: "PERSONAL",
  requested_amount: 500000,
  tenure_months: 36,
  purpose: "",
  employment_type: "",
  monthly_income: 0,
  property_type: "",
  property_value: 0,
  property_city: "",
  property_state: "",
  vehicle_make: "",
  vehicle_model: "",
  vehicle_year: new Date().getFullYear(),
  ex_showroom_price: 0,
  on_road_price: 0,
  business_name: "",
  business_type: "",
  registration_number: "",
  years_in_operation: 0,
  annual_turnover: 0,
  has_co_applicant: false,
  co_applicant_name: "",
  co_applicant_relationship: "",
  co_applicant_dob: "",
  co_applicant_pan: "",
  co_applicant_income: 0,
  co_applicant_employment: "",
};

function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function ApplicationForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(initialFormState);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<LoanProduct[]>([]);
  const [emiResult, setEmiResult] = useState<EMICalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    async function fetchData() {
      try {
        const [customersData, productsData] = await Promise.all([
          getCustomers({ page_size: 100 }),
          getLoanProducts(),
        ]);
        setCustomers(customersData.items);
        setProducts(productsData);
        if (customersData.items.length > 0) {
          setForm((prev) => ({ ...prev, customer_id: customersData.items[0].id }));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      }
    }
    fetchData();
  }, []);

  // Calculate EMI when amount, tenure, or loan type changes
  useEffect(() => {
    const product = products.find((p) => p.loan_type === form.loan_type);
    if (product && form.requested_amount > 0 && form.tenure_months > 0) {
      const rate = (product.min_interest_rate + product.max_interest_rate) / 2;
      calculateEMI(form.requested_amount, rate, form.tenure_months)
        .then(setEmiResult)
        .catch(() => setEmiResult(null));
    }
  }, [form.requested_amount, form.tenure_months, form.loan_type, products]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "number" ? parseFloat(value) || 0 : value,
    }));

    // Clear validation error for this field
    if (validationErrors[name]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};

    if (!form.customer_id) errors.customer_id = "Please select a customer";
    if (form.requested_amount <= 0) errors.requested_amount = "Amount must be greater than 0";
    if (form.tenure_months <= 0) errors.tenure_months = "Tenure must be greater than 0";

    const product = products.find((p) => p.loan_type === form.loan_type);
    if (product) {
      if (form.requested_amount < product.min_amount) {
        errors.requested_amount = `Minimum amount is ${formatCurrency(product.min_amount)}`;
      }
      if (form.requested_amount > product.max_amount) {
        errors.requested_amount = `Maximum amount is ${formatCurrency(product.max_amount)}`;
      }
      if (form.tenure_months < product.min_tenure_months) {
        errors.tenure_months = `Minimum tenure is ${product.min_tenure_months} months`;
      }
      if (form.tenure_months > product.max_tenure_months) {
        errors.tenure_months = `Maximum tenure is ${product.max_tenure_months} months`;
      }
    }

    // Loan type specific validation
    if (form.loan_type === "HOME") {
      if (!form.property_type) errors.property_type = "Property type is required";
      if (form.property_value <= 0) errors.property_value = "Property value is required";
    }

    if (form.loan_type === "AUTO") {
      if (!form.vehicle_make) errors.vehicle_make = "Vehicle make is required";
      if (!form.vehicle_model) errors.vehicle_model = "Vehicle model is required";
      if (form.on_road_price <= 0) errors.on_road_price = "On-road price is required";
    }

    if (form.loan_type === "SME") {
      if (!form.business_name) errors.business_name = "Business name is required";
      if (!form.business_type) errors.business_type = "Business type is required";
      if (form.annual_turnover <= 0) errors.annual_turnover = "Annual turnover is required";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError(null);

    try {
      let property_details: PropertyDetails | null = null;
      let vehicle_details: VehicleDetails | null = null;
      let business_details: BusinessDetails | null = null;
      let co_applicant: CoApplicant | null = null;

      if (form.loan_type === "HOME") {
        property_details = {
          property_type: form.property_type,
          property_address: {
            line1: "",
            city: form.property_city,
            state: form.property_state,
            postal_code: "",
            country: "India",
          },
          property_value: form.property_value,
        };
      }

      if (form.loan_type === "AUTO") {
        vehicle_details = {
          vehicle_type: "Car",
          make: form.vehicle_make,
          model: form.vehicle_model,
          year: form.vehicle_year,
          ex_showroom_price: form.ex_showroom_price,
          on_road_price: form.on_road_price,
        };
      }

      if (form.loan_type === "SME") {
        business_details = {
          business_name: form.business_name,
          business_type: form.business_type,
          registration_number: form.registration_number,
          years_in_operation: form.years_in_operation,
          annual_turnover: form.annual_turnover,
        };
      }

      if (form.has_co_applicant && form.co_applicant_name) {
        co_applicant = {
          full_name: form.co_applicant_name,
          relationship: form.co_applicant_relationship,
          date_of_birth: form.co_applicant_dob,
          pan_number: form.co_applicant_pan,
          monthly_income: form.co_applicant_income,
          employment_type: form.co_applicant_employment as EmploymentType,
        };
      }

      const data: LoanApplicationCreate = {
        customer_id: form.customer_id,
        loan_type: form.loan_type,
        requested_amount: form.requested_amount,
        tenure_months: form.tenure_months,
        purpose: form.purpose || null,
        employment_type: form.employment_type as EmploymentType || null,
        monthly_income: form.monthly_income || null,
        property_details,
        vehicle_details,
        business_details,
        co_applicant,
      };

      const application = await createApplication(data);
      navigate(`/applications/${application.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create application");
    } finally {
      setLoading(false);
    }
  }

  const selectedProduct = products.find((p) => p.loan_type === form.loan_type);

  return (
    <>
      <Header
        title="New Loan Application"
        actions={
          <button
            className="btn btn-secondary"
            onClick={() => navigate("/applications")}
          >
            <ArrowLeft size={16} />
            Back to List
          </button>
        }
      />
      <div className="page-content">
        {error && (
          <div className="alert alert-error mb-6">
            <AlertCircle className="alert-icon" />
            <div className="alert-content">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-6">
            {/* Main Form */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Loan Details</h3>
              </div>
              <div className="card-body">
                {/* Customer Selection */}
                <div className="form-group">
                  <label className="form-label">Customer *</label>
                  <select
                    name="customer_id"
                    className={`form-select ${validationErrors.customer_id ? "error" : ""}`}
                    value={form.customer_id}
                    onChange={handleChange}
                  >
                    <option value="">Select a customer</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        #{c.id.slice(0, 8)} - {c.employment_type || "N/A"} (KYC: {c.kyc_status})
                      </option>
                    ))}
                  </select>
                  {validationErrors.customer_id && (
                    <div className="form-error">{validationErrors.customer_id}</div>
                  )}
                </div>

                {/* Loan Type */}
                <div className="form-group">
                  <label className="form-label">Loan Type *</label>
                  <select
                    name="loan_type"
                    className="form-select"
                    value={form.loan_type}
                    onChange={handleChange}
                  >
                    {LOAN_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-row">
                  {/* Amount */}
                  <div className="form-group">
                    <label className="form-label">
                      Requested Amount *
                      {selectedProduct && (
                        <span className="form-hint" style={{ display: "inline", marginLeft: "8px" }}>
                          ({formatCurrency(selectedProduct.min_amount)} - {formatCurrency(selectedProduct.max_amount)})
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      name="requested_amount"
                      className={`form-input ${validationErrors.requested_amount ? "error" : ""}`}
                      value={form.requested_amount}
                      onChange={handleChange}
                      min={selectedProduct?.min_amount || 0}
                      max={selectedProduct?.max_amount || 999999999}
                    />
                    {validationErrors.requested_amount && (
                      <div className="form-error">{validationErrors.requested_amount}</div>
                    )}
                  </div>

                  {/* Tenure */}
                  <div className="form-group">
                    <label className="form-label">
                      Tenure (months) *
                      {selectedProduct && (
                        <span className="form-hint" style={{ display: "inline", marginLeft: "8px" }}>
                          ({selectedProduct.min_tenure_months} - {selectedProduct.max_tenure_months})
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      name="tenure_months"
                      className={`form-input ${validationErrors.tenure_months ? "error" : ""}`}
                      value={form.tenure_months}
                      onChange={handleChange}
                      min={selectedProduct?.min_tenure_months || 1}
                      max={selectedProduct?.max_tenure_months || 360}
                    />
                    {validationErrors.tenure_months && (
                      <div className="form-error">{validationErrors.tenure_months}</div>
                    )}
                  </div>
                </div>

                {/* Purpose */}
                <div className="form-group">
                  <label className="form-label">Purpose</label>
                  <textarea
                    name="purpose"
                    className="form-textarea"
                    value={form.purpose}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Describe the purpose of this loan..."
                  />
                </div>

                <div className="form-row">
                  {/* Employment Type */}
                  <div className="form-group">
                    <label className="form-label">Employment Type</label>
                    <select
                      name="employment_type"
                      className="form-select"
                      value={form.employment_type}
                      onChange={handleChange}
                    >
                      <option value="">Select employment type</option>
                      {EMPLOYMENT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Monthly Income */}
                  <div className="form-group">
                    <label className="form-label">Monthly Income</label>
                    <input
                      type="number"
                      name="monthly_income"
                      className="form-input"
                      value={form.monthly_income}
                      onChange={handleChange}
                      min={0}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* EMI Preview */}
            <div>
              <div className="card mb-6">
                <div className="card-header">
                  <h3 className="card-title">EMI Preview</h3>
                </div>
                <div className="card-body">
                  {emiResult ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="detail-item">
                        <div className="detail-label">Monthly EMI</div>
                        <div className="detail-value text-2xl text-primary">
                          {formatCurrency(Math.round(emiResult.emi))}
                        </div>
                      </div>
                      <div className="detail-item">
                        <div className="detail-label">Interest Rate (approx)</div>
                        <div className="detail-value">
                          {emiResult.annual_rate.toFixed(2)}% p.a.
                        </div>
                      </div>
                      <div className="detail-item">
                        <div className="detail-label">Total Interest</div>
                        <div className="detail-value">
                          {formatCurrency(Math.round(emiResult.total_interest))}
                        </div>
                      </div>
                      <div className="detail-item">
                        <div className="detail-label">Total Payable</div>
                        <div className="detail-value">
                          {formatCurrency(Math.round(emiResult.total_amount))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-gray-500 p-4">
                      Enter loan details to see EMI preview
                    </div>
                  )}
                </div>
              </div>

              {/* Product Info */}
              {selectedProduct && (
                <div className="card">
                  <div className="card-header">
                    <h3 className="card-title">{selectedProduct.name}</h3>
                  </div>
                  <div className="card-body">
                    <div className="detail-grid">
                      <div className="detail-item">
                        <div className="detail-label">Interest Rate</div>
                        <div className="detail-value">
                          {selectedProduct.min_interest_rate}% - {selectedProduct.max_interest_rate}%
                        </div>
                      </div>
                      <div className="detail-item">
                        <div className="detail-label">Processing Fee</div>
                        <div className="detail-value">
                          {selectedProduct.processing_fee_percent}%
                        </div>
                      </div>
                      <div className="detail-item">
                        <div className="detail-label">Collateral Required</div>
                        <div className="detail-value">
                          {selectedProduct.requires_collateral ? "Yes" : "No"}
                        </div>
                      </div>
                    </div>
                    {selectedProduct.description && (
                      <p className="text-sm text-gray-600 mt-4">
                        {selectedProduct.description}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Loan Type Specific Fields */}
          {form.loan_type === "HOME" && (
            <div className="card mt-6">
              <div className="card-header">
                <h3 className="card-title">Property Details</h3>
              </div>
              <div className="card-body">
                <div className="form-row form-row-3">
                  <div className="form-group">
                    <label className="form-label">Property Type *</label>
                    <select
                      name="property_type"
                      className={`form-select ${validationErrors.property_type ? "error" : ""}`}
                      value={form.property_type}
                      onChange={handleChange}
                    >
                      <option value="">Select type</option>
                      <option value="Apartment">Apartment</option>
                      <option value="Villa">Villa</option>
                      <option value="Plot">Plot</option>
                      <option value="Commercial">Commercial</option>
                    </select>
                    {validationErrors.property_type && (
                      <div className="form-error">{validationErrors.property_type}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Property Value *</label>
                    <input
                      type="number"
                      name="property_value"
                      className={`form-input ${validationErrors.property_value ? "error" : ""}`}
                      value={form.property_value}
                      onChange={handleChange}
                    />
                    {validationErrors.property_value && (
                      <div className="form-error">{validationErrors.property_value}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      name="property_city"
                      className="form-input"
                      value={form.property_city}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {form.loan_type === "AUTO" && (
            <div className="card mt-6">
              <div className="card-header">
                <h3 className="card-title">Vehicle Details</h3>
              </div>
              <div className="card-body">
                <div className="form-row form-row-3">
                  <div className="form-group">
                    <label className="form-label">Make *</label>
                    <input
                      type="text"
                      name="vehicle_make"
                      className={`form-input ${validationErrors.vehicle_make ? "error" : ""}`}
                      value={form.vehicle_make}
                      onChange={handleChange}
                      placeholder="e.g., Maruti, Honda"
                    />
                    {validationErrors.vehicle_make && (
                      <div className="form-error">{validationErrors.vehicle_make}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Model *</label>
                    <input
                      type="text"
                      name="vehicle_model"
                      className={`form-input ${validationErrors.vehicle_model ? "error" : ""}`}
                      value={form.vehicle_model}
                      onChange={handleChange}
                      placeholder="e.g., Swift, City"
                    />
                    {validationErrors.vehicle_model && (
                      <div className="form-error">{validationErrors.vehicle_model}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Year</label>
                    <input
                      type="number"
                      name="vehicle_year"
                      className="form-input"
                      value={form.vehicle_year}
                      onChange={handleChange}
                      min={2000}
                      max={new Date().getFullYear() + 1}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Ex-showroom Price</label>
                    <input
                      type="number"
                      name="ex_showroom_price"
                      className="form-input"
                      value={form.ex_showroom_price}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">On-road Price *</label>
                    <input
                      type="number"
                      name="on_road_price"
                      className={`form-input ${validationErrors.on_road_price ? "error" : ""}`}
                      value={form.on_road_price}
                      onChange={handleChange}
                    />
                    {validationErrors.on_road_price && (
                      <div className="form-error">{validationErrors.on_road_price}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {form.loan_type === "SME" && (
            <div className="card mt-6">
              <div className="card-header">
                <h3 className="card-title">Business Details</h3>
              </div>
              <div className="card-body">
                <div className="form-row form-row-3">
                  <div className="form-group">
                    <label className="form-label">Business Name *</label>
                    <input
                      type="text"
                      name="business_name"
                      className={`form-input ${validationErrors.business_name ? "error" : ""}`}
                      value={form.business_name}
                      onChange={handleChange}
                    />
                    {validationErrors.business_name && (
                      <div className="form-error">{validationErrors.business_name}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Business Type *</label>
                    <select
                      name="business_type"
                      className={`form-select ${validationErrors.business_type ? "error" : ""}`}
                      value={form.business_type}
                      onChange={handleChange}
                    >
                      <option value="">Select type</option>
                      <option value="Manufacturing">Manufacturing</option>
                      <option value="Trading">Trading</option>
                      <option value="Services">Services</option>
                      <option value="Retail">Retail</option>
                    </select>
                    {validationErrors.business_type && (
                      <div className="form-error">{validationErrors.business_type}</div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Registration Number</label>
                    <input
                      type="text"
                      name="registration_number"
                      className="form-input"
                      value={form.registration_number}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Years in Operation</label>
                    <input
                      type="number"
                      name="years_in_operation"
                      className="form-input"
                      value={form.years_in_operation}
                      onChange={handleChange}
                      min={0}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Annual Turnover *</label>
                    <input
                      type="number"
                      name="annual_turnover"
                      className={`form-input ${validationErrors.annual_turnover ? "error" : ""}`}
                      value={form.annual_turnover}
                      onChange={handleChange}
                    />
                    {validationErrors.annual_turnover && (
                      <div className="form-error">{validationErrors.annual_turnover}</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Co-Applicant Section */}
          <div className="card mt-6">
            <div className="card-header">
              <h3 className="card-title">Co-Applicant (Optional)</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="has_co_applicant"
                    checked={form.has_co_applicant}
                    onChange={handleChange}
                  />
                  <span>Add a co-applicant</span>
                </label>
              </div>

              {form.has_co_applicant && (
                <>
                  <div className="form-row form-row-3">
                    <div className="form-group">
                      <label className="form-label">Full Name</label>
                      <input
                        type="text"
                        name="co_applicant_name"
                        className="form-input"
                        value={form.co_applicant_name}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Relationship</label>
                      <select
                        name="co_applicant_relationship"
                        className="form-select"
                        value={form.co_applicant_relationship}
                        onChange={handleChange}
                      >
                        <option value="">Select relationship</option>
                        <option value="Spouse">Spouse</option>
                        <option value="Parent">Parent</option>
                        <option value="Sibling">Sibling</option>
                        <option value="Child">Child</option>
                        <option value="Business Partner">Business Partner</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Date of Birth</label>
                      <input
                        type="date"
                        name="co_applicant_dob"
                        className="form-input"
                        value={form.co_applicant_dob}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                  <div className="form-row form-row-3">
                    <div className="form-group">
                      <label className="form-label">PAN Number</label>
                      <input
                        type="text"
                        name="co_applicant_pan"
                        className="form-input"
                        value={form.co_applicant_pan}
                        onChange={handleChange}
                        placeholder="ABCDE1234F"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Monthly Income</label>
                      <input
                        type="number"
                        name="co_applicant_income"
                        className="form-input"
                        value={form.co_applicant_income}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Employment Type</label>
                      <select
                        name="co_applicant_employment"
                        className="form-select"
                        value={form.co_applicant_employment}
                        onChange={handleChange}
                      >
                        <option value="">Select type</option>
                        {EMPLOYMENT_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type.replace(/_/g, " ")}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end gap-4 mt-6">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/applications")}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <span className="loading-spinner" />
                  Creating...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Create Application
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
